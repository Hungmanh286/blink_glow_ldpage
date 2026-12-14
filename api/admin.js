'use strict';
/**
 * Trang quản trị: /admin/users/products (vercel.json chuyển đường dẫn này vào hàm này).
 * Xem danh sách khách đã điền form đặt hàng + thông tin liên hệ, lấy từ bảng `orders` trên Supabase.
 *
 * Bảo mật:
 * - Tên đăng nhập / mật khẩu nằm trong biến môi trường Vercel (ADMIN_USER, ADMIN_PASSWORD), kiểm tra trên server,
 *   không có trong code hay trong trình duyệt.
 * - Đăng nhập xong server cấp cookie phiên HttpOnly + Secure + SameSite=Strict, ký HMAC, hết hạn sau 8 giờ.
 *   JavaScript trên trình duyệt không đọc được cookie này.
 * - Dữ liệu được ghép thẳng vào HTML trên server: không có API JSON riêng nào để dò trong DevTools hay gọi lại.
 *   Chưa đăng nhập thì chỉ nhận về form đăng nhập, không có dữ liệu.
 * - Trang landing không nhắc tới đường dẫn này; robots.txt cũng không (tránh lộ đường dẫn), thay bằng X-Robots-Tag.
 */
const crypto = require('crypto');
const { listOrders, toCsv } = require('./_lib/store');

const PATH = '/admin/users/products';
const COOKIE = '__Host-bg_admin';
const SESSION_SECONDS = 8 * 60 * 60;

function sha(s) { return crypto.createHash('sha256').update(String(s)).digest(); }
function same(a, b) { return crypto.timingSafeEqual(sha(a), sha(b)); }

function config() {
  const user = process.env.ADMIN_USER || '';
  const pass = process.env.ADMIN_PASSWORD || '';
  const base = process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!user || pass.length < 8 || !base) return null;
  // Khóa ký phiên gắn với tài khoản: đổi mật khẩu là mọi phiên cũ hết hiệu lực.
  const key = crypto.createHmac('sha256', base).update('bg-admin|' + user + '|' + pass).digest();
  return { user: user, pass: pass, key: key };
}

function sign(key, exp) {
  return crypto.createHmac('sha256', key).update('session|' + exp).digest('base64url');
}

function makeToken(key) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  return exp + '.' + sign(key, exp);
}

function validToken(key, token) {
  const m = /^(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(token || '');
  if (!m || Number(m[1]) < Date.now() / 1000) return false;
  return same(m[2], sign(key, m[1]));
}

function readCookie(req, name) {
  const parts = String(req.headers.cookie || '').split(/;\s*/);
  for (let i = 0; i < parts.length; i++) {
    const eq = parts[i].indexOf('=');
    if (eq > 0 && parts[i].slice(0, eq) === name) return parts[i].slice(eq + 1);
  }
  return '';
}

function setSession(res, value, maxAge) {
  res.setHeader('Set-Cookie', COOKIE + '=' + value + '; Path=/; Max-Age=' + maxAge +
    '; HttpOnly; Secure; SameSite=Strict');
}

async function readForm(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = typeof req.body === 'string' || Buffer.isBuffer(req.body) ? String(req.body) : '';
  if (!raw && typeof req.on === 'function') {
    raw = await new Promise(function (resolve) {
      let data = '';
      req.on('data', function (c) { data += c; if (data.length > 1e4) data = data.slice(0, 1e4); });
      req.on('end', function () { resolve(data); });
      req.on('error', function () { resolve(''); });
    });
  }
  return Object.fromEntries(new URLSearchParams(raw));
}

function esc(v) {
  return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function money(n) {
  return n === null || n === undefined || n === '' ? '' : Number(n).toLocaleString('vi-VN') + 'đ';
}

function send(res, status, html, nonce) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; " +
    "script-src 'nonce-" + nonce + "'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  res.end(html);
}

function redirect(res) {
  res.statusCode = 303;
  res.setHeader('Location', PATH);
  res.end();
}

const CSS = `
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;background:#F5F4F2;color:#111}
a{color:#B3112B}button,input{font:inherit}
.login{min-height:100vh;display:grid;place-items:center;padding:24px}
.card{background:#fff;border:1px solid #DAD7D2;border-radius:10px;padding:28px;width:min(360px,100%);display:flex;flex-direction:column;gap:14px}
.card h1{margin:0 0 4px;font-size:20px}
label{display:flex;flex-direction:column;gap:6px;font-weight:600;font-size:14px}
input{padding:11px 12px;border:1px solid #8A857D;border-radius:6px;background:#fff}
input:focus-visible,button:focus-visible{outline:2px solid #B3112B;outline-offset:2px}
.btn{padding:12px 16px;border:0;border-radius:6px;background:#111;color:#fff;font-weight:700;cursor:pointer}
.btn--ghost{background:#fff;color:#111;border:1px solid #8A857D}
.err{margin:0;color:#B3112B;font-weight:600}
.top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 24px;background:#111;color:#fff}
.top h1{margin:0;font-size:18px}.top form{margin:0}.top .btn--ghost{padding:8px 14px}
main{padding:20px 24px 48px;max-width:1400px;margin:0 auto}
.bar{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;margin-bottom:16px}
.stat strong{font-size:20px;display:block}.stat span{font-size:13px;color:#55524D}
.bar input{flex:1 1 260px;max-width:420px}
.wrap{overflow-x:auto;background:#fff;border:1px solid #DAD7D2;border-radius:10px}
table{border-collapse:collapse;width:100%;min-width:980px}
th,td{padding:10px 12px;text-align:left;vertical-align:top;border-bottom:1px solid #E9E7E3}
th{position:sticky;top:0;background:#F5F4F2;font-size:13px;white-space:nowrap}
td.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.time{white-space:nowrap;color:#55524D;font-size:13px}
.phone{white-space:nowrap;font-weight:700}.phone a{margin-right:8px}
.zalo{font-size:12px;font-weight:600}
.empty{padding:32px;text-align:center;color:#55524D}
@media (max-width:700px){main{padding:16px 12px 40px}.top{padding:14px 16px}table{min-width:0}thead{display:none}tr{display:block;padding:12px 14px;border-bottom:1px solid #E9E7E3}td{display:flex;gap:10px;padding:3px 0;border:0;text-align:left!important;white-space:normal!important}td::before{content:attr(data-l);flex:0 0 84px;color:#55524D;font-size:13px;font-weight:400}td.empty{display:block}td.empty::before{content:none}}
`;

function page(title, body, nonce, script) {
  return '<!doctype html><html lang="vi"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">' +
    '<title>' + esc(title) + '</title><style>' + CSS + '</style></head><body>' + body +
    (script ? '<script nonce="' + nonce + '">' + script + '</script>' : '') + '</body></html>';
}

function loginPage(nonce, error) {
  return page('Đăng nhập quản trị', '<div class="login"><form class="card" method="post" action="' + PATH + '">' +
    '<h1>Quản trị Blink Glow</h1>' +
    (error ? '<p class="err" role="alert">' + esc(error) + '</p>' : '') +
    '<input type="hidden" name="action" value="login">' +
    '<label>Tên đăng nhập<input name="username" autocomplete="username" required autofocus></label>' +
    '<label>Mật khẩu<input name="password" type="password" autocomplete="current-password" required></label>' +
    '<button class="btn" type="submit">Đăng nhập</button></form></div>', nonce);
}

// Lọc bảng ngay trên trình duyệt (không gọi thêm request nào).
const FILTER_JS = `
var q=document.getElementById('q'),rows=[].slice.call(document.querySelectorAll('tbody tr[data-row]')),out=document.getElementById('shown');
function norm(s){return s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'d').toLowerCase();}
rows.forEach(function(r){r._t=norm(r.textContent);});
q.addEventListener('input',function(){var v=norm(q.value.trim()),n=0;rows.forEach(function(r){var ok=!v||r._t.indexOf(v)!==-1;r.hidden=!ok;if(ok)n++;});out.textContent=n;});
`;

function listPage(nonce, rows) {
  rows = rows.slice().reverse(); // mới nhất lên đầu
  const revenue = rows.reduce(function (s, r) { return s + (Number(r.total_price) || 0); }, 0);
  const pieces = rows.reduce(function (s, r) { return s + (Number(r.quantity) || 0); }, 0);
  const body = rows.map(function (r, i) {
    const digits = String(r.phone || '').replace(/\D/g, '');
    return '<tr data-row><td class="n" data-l="#">' + (rows.length - i) + '</td>' +
      '<td class="time" data-l="Thời gian">' + esc(r.received_at) + '</td>' +
      '<td data-l="Khách"><strong>' + esc(r.name) + '</strong></td>' +
      '<td class="phone" data-l="SĐT"><a href="tel:' + esc(digits) + '">' + esc(r.phone) + '</a>' +
      '<a class="zalo" href="https://zalo.me/' + esc(digits) + '" target="_blank" rel="noopener noreferrer">Zalo</a></td>' +
      '<td data-l="Địa chỉ">' + esc(r.address) + '</td>' +
      '<td data-l="Mẫu">' + (r.msp ? '<b>' + esc(r.msp) + '</b><br>' : '') + esc(r.items_text).replace(/; /g, '<br>') + '</td>' +
      '<td class="n" data-l="Số lượng">' + esc(r.quantity) + '</td>' +
      '<td class="n" data-l="Tổng tiền">' + esc(money(r.total_price)) + '</td>' +
      '<td data-l="Ghi chú">' + esc(r.note) + '</td></tr>';
  }).join('');
  return page('Khách đặt hàng · Blink Glow',
    '<header class="top"><h1>Khách đã đặt hàng</h1><form method="post" action="' + PATH + '">' +
    '<input type="hidden" name="action" value="logout"><button class="btn btn--ghost" type="submit">Đăng xuất</button></form></header>' +
    '<main><div class="bar">' +
    '<div class="stat"><strong>' + rows.length + '</strong><span>đơn</span></div>' +
    '<div class="stat"><strong>' + pieces + '</strong><span>chiếc áo</span></div>' +
    '<div class="stat"><strong>' + esc(money(revenue)) + '</strong><span>tổng tiền</span></div>' +
    '<input id="q" type="search" placeholder="Tìm theo tên, số điện thoại, địa chỉ, mẫu…" aria-label="Tìm đơn">' +
    '<span class="stat"><span>Đang hiện <b id="shown">' + rows.length + '</b> đơn · <a href="' + PATH + '?format=csv">Tải CSV</a></span></span>' +
    '</div><div class="wrap"><table><thead><tr><th>#</th><th>Thời gian</th><th>Khách</th><th>Số điện thoại</th>' +
    '<th>Địa chỉ</th><th>Mã SP · mẫu / size / số lượng</th><th>SL</th><th>Tổng tiền</th><th>Ghi chú</th></tr></thead><tbody>' +
    (body || '<tr><td class="empty" colspan="9">Chưa có đơn nào.</td></tr>') +
    '</tbody></table></div></main>', nonce, FILTER_JS);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const nonce = crypto.randomBytes(16).toString('base64');

  const cfg = config();
  if (!cfg) {
    return send(res, 503, page('Chưa cấu hình', '<div class="login"><div class="card"><h1>Chưa cấu hình</h1>' +
      '<p>Đặt ADMIN_USER và ADMIN_PASSWORD (tối thiểu 8 ký tự) trong Vercel &gt; Settings &gt; Environment Variables rồi Redeploy.</p>' +
      '</div></div>', nonce), nonce);
  }

  if (req.method === 'POST') {
    const form = await readForm(req);
    if (form.action === 'logout') {
      setSession(res, '', 0);
      return redirect(res);
    }
    const okUser = same(form.username || '', cfg.user);
    const okPass = same(form.password || '', cfg.pass);
    if (okUser && okPass) {
      setSession(res, makeToken(cfg.key), SESSION_SECONDS);
      return redirect(res);
    }
    await new Promise(function (r) { setTimeout(r, 800); }); // làm chậm dò mật khẩu
    return send(res, 401, loginPage(nonce, 'Sai tên đăng nhập hoặc mật khẩu.'), nonce);
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, POST');
    res.statusCode = 405;
    return res.end();
  }

  if (!validToken(cfg.key, readCookie(req, COOKIE))) {
    return send(res, 200, loginPage(nonce), nonce);
  }

  let rows;
  try {
    rows = await listOrders();
  } catch (err) {
    console.error('[admin] đọc đơn thất bại:', err && err.message);
    // Chỉ người đã đăng nhập mới thấy lý do lỗi (để biết sửa chỗ nào); không lộ khóa vì message không chứa khóa.
    const msg = String((err && err.message) || err || '').slice(0, 300);
    return send(res, 500, page('Lỗi', '<div class="login"><div class="card"><h1>Không đọc được dữ liệu</h1>' +
      '<p class="err">' + esc(msg) + '</p>' +
      '<p>Thường do: (1) thiếu <b>SUPABASE_URL</b> / <b>SUPABASE_SECRET_KEY</b> trong Vercel cho đúng môi trường ' +
      '(Production/Preview) rồi chưa Redeploy; (2) khóa sai hoặc là khóa publishable thay vì secret (lỗi 401/403); ' +
      '(3) chưa tạo bảng <b>orders</b> (chạy supabase/orders.sql).</p>' +
      '<form method="post" action="' + PATH + '"><input type="hidden" name="action" value="logout">' +
      '<button class="btn btn--ghost" type="submit">Đăng xuất</button></form></div></div>', nonce), nonce);
  }

  const url = new URL(req.url || PATH, 'http://x');
  if (url.searchParams.get('format') === 'csv') {
    const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="orders-' + day + '.csv"');
    return res.end(toCsv(rows));
  }

  return send(res, 200, listPage(nonce, rows), nonce);
};
