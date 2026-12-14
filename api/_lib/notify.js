'use strict';
/**
 * Báo đơn mới ra ngoài, sau khi khách gửi form:
 * - Telegram: bot gửi tin nhắn vào chat / nhóm (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID).
 * - Google Sheet: thêm 1 dòng qua Apps Script web app (GOOGLE_SHEET_WEBHOOK_URL, GOOGLE_SHEET_SECRET),
 *   cùng các cột với file CSV tải ở trang quản trị. Mã Apps Script: integrations/google-sheet-apps-script.gs
 *
 * Mỗi kênh tự chịu lỗi (không ném lỗi ra ngoài) và có giới hạn thời gian, để khách không phải chờ lâu.
 * Thiếu biến môi trường của kênh nào thì bỏ qua kênh đó.
 */
const { orderRow, COLUMNS } = require('./store');

const TIMEOUT_MS = 8000; // chạy nền sau khi đã trả kết quả cho khách nên cho Apps Script đủ thời gian khởi động

function withTimeout(url, init) {
  const ctrl = new AbortController();
  const t = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);
  return fetch(url, Object.assign({}, init, { signal: ctrl.signal })).finally(function () { clearTimeout(t); });
}

function esc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function money(n) {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
}

/** Nội dung tin Telegram (HTML). `stored` = đơn đã vào Supabase hay chưa. */
function telegramText(order, row, stored) {
  const lines = [
    '<b>🛒 Đơn hàng mới</b>' + (stored ? '' : ' ⚠️ <i>chưa lưu được vào Supabase</i>'),
    '🕒 ' + esc(row.received_at),
    '',
    '👤 <b>' + esc(order.name) + '</b>',
    '📞 ' + esc(order.phone),
    '🏠 ' + esc(order.address),
    '',
    '<b>Sản phẩm</b>',
  ];
  (order.items || []).forEach(function (it) {
    const code = it.msp || it.sku;
    lines.push('• <b>' + esc(code) + '</b> ' + esc(it.color) + ' · size ' + esc(it.size) + ' × ' + esc(it.quantity));
  });
  lines.push('', 'Tổng: <b>' + esc(order.quantity) + ' chiếc · ' + esc(money(order.total_price)) + '</b>');
  if (order.note) lines.push('📝 ' + esc(order.note));
  if (order.page) lines.push('🔗 ' + esc(order.page));
  return lines.join('\n');
}

async function sendTelegram(order, row, stored) {
  const token = process.env.TELEGRAM_BOT_TOKEN || '';
  const chats = String(process.env.TELEGRAM_CHAT_ID || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  if (!token || !chats.length) return null; // chưa cấu hình
  const text = telegramText(order, row, stored);
  const results = await Promise.all(chats.map(async function (chatId) {
    const res = await withTimeout('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    if (!res.ok) {
      const body = await res.text().catch(function () { return ''; });
      // không in token ra log
      throw new Error('Telegram HTTP ' + res.status + ' chat ' + chatId + ' ' + body.slice(0, 200));
    }
    return true;
  }));
  return results.every(Boolean);
}

async function appendSheet(row) {
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL || '';
  const secret = process.env.GOOGLE_SHEET_SECRET || '';
  if (!url || !secret) return null; // chưa cấu hình
  // Apps Script chạy doPost ở yêu cầu đầu, rồi chuyển hướng (302) sang trang kết quả: fetch tự đi theo.
  const res = await withTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret: secret, headers: COLUMNS, row: COLUMNS.map(function (k) { return row[k]; }) }),
    redirect: 'follow',
  });
  const text = await res.text().catch(function () { return ''; });
  if (!res.ok || text.indexOf('"ok":true') === -1) {
    throw new Error('Google Sheet HTTP ' + res.status + ' ' + text.slice(0, 200));
  }
  return true;
}

/**
 * Gửi cả hai kênh song song. Trả về số kênh gửi thành công (0 nếu không kênh nào chạy / thành công).
 * @param {object} order  đơn đã chuẩn hoá trong api/order.js
 * @param {boolean} stored  đơn đã lưu vào Supabase chưa
 */
async function notifyOrder(order, stored) {
  const row = orderRow(order, new Date());
  const jobs = [
    ['telegram', sendTelegram(order, row, stored)],
    ['sheet', appendSheet(row)],
  ];
  let okCount = 0;
  const settled = await Promise.allSettled(jobs.map(function (j) { return j[1]; }));
  settled.forEach(function (r, i) {
    if (r.status === 'fulfilled') { if (r.value) okCount++; }
    else console.error('[notify] ' + jobs[i][0] + ' lỗi:', r.reason && r.reason.message);
  });
  return okCount;
}

module.exports = { notifyOrder, telegramText };
