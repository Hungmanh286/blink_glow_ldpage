'use strict';
/**
 * Kho lưu đơn: bảng `orders` trên Supabase, gọi qua REST (PostgREST) bằng fetch, không cần cài thư viện.
 * Chỉ chạy trên server (Vercel function) với khóa bí mật; tuyệt đối không đưa khóa này ra trình duyệt.
 * Thư mục bắt đầu bằng "_" không bị Vercel coi là một API.
 */

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';

const { mspText } = require('./products');

// msp để cuối: thêm cột mới không làm lệch các dòng cũ trong Google Sheet
const COLUMNS = ['received_at', 'name', 'phone', 'address', 'items_text', 'quantity', 'total_price', 'note', 'page', 'msp'];
const DB_COLUMNS = 'created_at,name,phone,address,sku,color,size,quantity,items,total_price,note,page';
// Bảng tạo từ bản cũ (chưa chạy lại supabase/orders.sql) không có cột items, total_price
const LEGACY_COLUMNS = 'created_at,name,phone,address,sku,color,size,quantity,note,page';
const PAGE = 1000; // PostgREST mặc định trả tối đa 1000 dòng / lần
const TIMEOUT_MS = 8000; // quá lâu thì bỏ, để đơn còn kịp chuyển sang Telegram / Google Sheet
// Các lỗi xảy ra TRƯỚC khi nối được tới Supabase: chắc chắn chưa ghi gì nên thử lại không tạo đơn trùng.
// Timeout hay đứt giữa chừng thì không nằm ở đây, vì đơn có thể đã được ghi.
const NOT_CONNECTED = ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH'];
const RETRY_DELAY_MS = 300;

/**
 * fetch chỉ báo chung chung "fetch failed", lý do thật nằm trong err.cause. Ghép mã lỗi + tên host vào
 * thông báo để đọc log là biết: ENOTFOUND = sai SUPABASE_URL hoặc project bị tạm dừng / xoá.
 */
function networkError(err) {
  const code = (err && err.cause && err.cause.code) || (err && err.name) || 'UNKNOWN';
  let host = 'SUPABASE_URL không hợp lệ';
  try { host = new URL(SUPABASE_URL).host; } catch (e) { /* giữ câu báo ở trên */ }
  const out = new Error('Không gọi được Supabase: ' + code + ' (' + host + ')');
  out.code = code;
  return out;
}

async function fetchWithRetry(url, init) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url, Object.assign({}, init, { signal: AbortSignal.timeout(TIMEOUT_MS) }));
    } catch (e) {
      const err = networkError(e);
      if (attempt > 1 || NOT_CONNECTED.indexOf(err.code) === -1) throw err;
      console.warn('[supabase] ' + err.message + ', thử lại 1 lần');
      await new Promise(function (resolve) { setTimeout(resolve, RETRY_DELAY_MS); });
    }
  }
}

function request(path, init) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error('Chưa kết nối Supabase (thiếu SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)');
  }
  const headers = Object.assign({ apikey: SUPABASE_KEY }, (init && init.headers) || {});
  // Khóa kiểu cũ (service_role) là JWT nên cần thêm Authorization; khóa sb_secret_... chỉ cần apikey.
  if (SUPABASE_KEY.indexOf('eyJ') === 0) headers.Authorization = 'Bearer ' + SUPABASE_KEY;
  return fetchWithRetry(SUPABASE_URL + '/rest/v1/' + path, Object.assign({}, init, { headers: headers }));
}

async function failIfBad(res) {
  if (res.ok) return;
  const text = await res.text().catch(function () { return ''; });
  throw new Error('Supabase HTTP ' + res.status + ' ' + text.slice(0, 200));
}

/** "Đen, viền đỏ và trắng / L x2; Trắng, ... / M x1" */
function itemsText(items) {
  return (items || []).map(function (it) { return it.color + ' / ' + it.size + ' x' + it.quantity; }).join('; ');
}

function postOrder(order) {
  return request('orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(order),
  });
}

/** Thêm 1 đơn. */
async function insertOrder(order) {
  let res = await postOrder(order);
  // PGRST204: bảng chưa có cột items/total_price (chưa chạy supabase/orders.sql bản mới).
  // Vẫn lưu đơn, chi tiết mẫu ghi vào note để không mất đơn nào.
  if (res.status === 400) {
    const text = await res.clone().text().catch(function () { return ''; });
    if (text.indexOf('PGRST204') !== -1) {
      console.warn('[order] thiếu cột items/total_price, hãy chạy lại supabase/orders.sql');
      const legacy = Object.assign({}, order);
      delete legacy.items;
      delete legacy.total_price;
      legacy.note = ('[' + itemsText(order.items) + ' | ' + order.total_price + 'đ] ' + (order.note || '')).trim();
      res = await postOrder(legacy);
    }
  }
  // Trigger orders_before_write chặn quá 20 đơn / IP / giờ (supabase/orders.sql)
  if (res.status === 429) {
    const err = new Error('Too many orders from this IP');
    err.code = 'RATE_LIMIT';
    throw err;
  }
  await failIfBad(res);
}

/** Giờ Việt Nam dạng "2026-12-14 19:20:05" (giống cột received_at của CSV). */
function vnTime(date) {
  return new Date(date).toLocaleString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
}

/** 1 đơn vừa nhận → object đủ các cột của CSV (dùng cho Google Sheet / Telegram). */
function orderRow(order, date) {
  return {
    received_at: vnTime(date || new Date()),
    name: order.name,
    phone: order.phone,
    address: order.address,
    items_text: itemsText(order.items),
    quantity: order.quantity,
    total_price: order.total_price,
    note: order.note || '',
    page: order.page || '',
    msp: mspText(order.items),
  };
}

/** Toàn bộ đơn, cũ → mới, đã đổi tên cột + giờ Việt Nam để xuất CSV. */
function fetchPage(columns, from) {
  return request('orders?select=' + columns + '&order=id.asc', {
    headers: { Range: from + '-' + (from + PAGE - 1), 'Range-Unit': 'items' },
  });
}

async function listOrders() {
  const rows = [];
  let columns = DB_COLUMNS;
  for (let from = 0; ; from += PAGE) {
    let res = await fetchPage(columns, from);
    if (res.status === 400 && columns === DB_COLUMNS) {
      const text = await res.clone().text().catch(function () { return ''; });
      if (text.indexOf('42703') !== -1) { // cột không tồn tại → đọc theo cấu trúc cũ
        console.warn('[orders] thiếu cột items/total_price, hãy chạy lại supabase/orders.sql');
        columns = LEGACY_COLUMNS;
        res = await fetchPage(columns, from);
      }
    }
    await failIfBad(res);
    const batch = await res.json();
    batch.forEach(function (r) {
      r.received_at = vnTime(r.created_at);
      // Đơn cũ (trước khi có items) chỉ có 1 dòng sku/color/size/quantity
      const items = Array.isArray(r.items) && r.items.length
        ? r.items
        : [{ color: r.color || r.sku || '', size: r.size || '', quantity: r.quantity }];
      r.items_text = itemsText(items);
      // Lấy theo sku của từng dòng: đơn cũ (trước khi có msp) cũng ra đúng mã
      r.msp = mspText(items.map(function (it) { return { sku: it.sku || r.sku, msp: it.msp }; }));
      rows.push(r);
    });
    if (batch.length < PAGE) break;
  }
  return rows;
}

/** 1 ô CSV: luôn đặt trong ngoặc kép; chặn CSV injection (ô bắt đầu bằng = + - @ bị Excel hiểu là công thức). */
function csvCell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

/** Có BOM để Excel đọc đúng tiếng Việt. */
function toCsv(rows) {
  const lines = [COLUMNS.map(csvCell).join(',')];
  rows.forEach(function (row) {
    lines.push(COLUMNS.map(function (c) { return csvCell(row[c]); }).join(','));
  });
  return '﻿' + lines.join('\r\n') + '\r\n';
}

module.exports = { insertOrder, listOrders, toCsv, orderRow, COLUMNS };
