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

function request(path, init) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error('Chưa kết nối Supabase (thiếu SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)');
  }
  const headers = Object.assign({ apikey: SUPABASE_KEY }, (init && init.headers) || {});
  // Khóa kiểu cũ (service_role) là JWT nên cần thêm Authorization; khóa sb_secret_... chỉ cần apikey.
  if (SUPABASE_KEY.indexOf('eyJ') === 0) headers.Authorization = 'Bearer ' + SUPABASE_KEY;
  return fetch(SUPABASE_URL + '/rest/v1/' + path, Object.assign({}, init, { headers: headers }));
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
  await failIfBad(res);
}

/** Số đơn của 1 IP từ thời điểm `sinceIso` (để giới hạn spam). */
async function countOrdersByIp(ip, sinceIso) {
  const qs = 'select=id&limit=1&ip=eq.' + encodeURIComponent(ip) + '&created_at=gte.' + encodeURIComponent(sinceIso);
  const res = await request('orders?' + qs, { headers: { Prefer: 'count=exact' } });
  await failIfBad(res);
  const total = (res.headers.get('content-range') || '').split('/')[1]; // "0-0/5" hoặc "*/0"
  return Number(total) || 0;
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

module.exports = { insertOrder, countOrdersByIp, listOrders, toCsv, orderRow, COLUMNS };
