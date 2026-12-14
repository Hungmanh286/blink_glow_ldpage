'use strict';
/**
 * POST /api/order : nhận đơn từ form, kiểm tra lại dữ liệu rồi lưu vào bảng `orders` trên Supabase.
 * Body JSON: name, phone, address, note, items [{sku, size, quantity}], page, website (ô bẫy spam).
 * Đơn cũ chỉ có sku/color/size/quantity (không có items) vẫn nhận, coi như 1 dòng.
 * Tên màu, tổng số lượng và tổng tiền do server tự tính, không tin số liệu trình duyệt gửi lên.
 * Trả {"ok":true} khi lưu xong, {"ok":false,"error":"..."} khi lỗi.
 */
const { insertOrder, countOrdersByIp } = require('./_lib/store');
const { notifyOrder } = require('./_lib/notify');

const MAX_BODY = 8192; // ký tự
const RATE_LIMIT = 20; // số đơn tối đa / IP / giờ
const MAX_LINES = 10;  // số dòng mẫu tối đa / đơn
const MAX_TOTAL = 20;  // số chiếc tối đa / đơn (khớp CHECK trong supabase/orders.sql)

const PRODUCTS = {
  P01: 'Đen, viền đỏ và trắng',
  P02: 'Xanh navy, viền trắng và xanh xám',
  P03: 'Trắng, viền đỏ đô và xanh nhạt',
  P04: 'Đen, cổ caro vàng và trắng',
  P05: 'Xanh navy, cổ caro xanh lá và đỏ',
  P06: 'Trắng, cổ caro xanh lá và đỏ',
  P07: 'Đen, viền trắng',
  P08: 'Trắng, viền đen',
  P09: 'Trắng, cổ caro xanh lá, logo đỏ đô',
  P10: 'Trắng, cổ caro đen trắng',
  P11: 'Đen, cổ caro đen trắng',
};
const SIZES = ['M', 'L', 'XL', '2XL'];
// Giá theo gói, khớp data-price trên các thẻ .tier trong index.html
const TIER_PRICES = { 3: 1298000, 2: 899000, 1: 499000 };

/** Ghép combo 3 trước, phần dư combo 2 / lẻ: giống cách trang tính cho khách. */
function priceFor(n) {
  let sum = 0;
  [3, 2, 1].forEach(function (k) {
    while (n >= k) { sum += TIER_PRICES[k]; n -= k; }
  });
  return sum;
}

/** Chuẩn hoá danh sách mẫu; trả null nếu có dòng sai. Dòng trùng sku + size được gộp lại. */
function parseItems(body) {
  const raw = Array.isArray(body.items) && body.items.length
    ? body.items
    : [{ sku: body.sku, size: body.size, quantity: body.quantity }];
  if (raw.length > MAX_LINES) return null;
  const merged = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') return null;
    const sku = clean(r.sku, 10).toUpperCase();
    const size = clean(r.size, 10).toUpperCase();
    const quantity = parseInt(r.quantity, 10);
    if (!PRODUCTS[sku] || SIZES.indexOf(size) === -1) return null;
    if (!(quantity >= 1 && quantity <= MAX_TOTAL)) return null;
    const same = merged.find(function (m) { return m.sku === sku && m.size === size; });
    if (same) same.quantity += quantity;
    else merged.push({ sku: sku, color: PRODUCTS[sku], size: size, quantity: quantity });
  }
  return merged;
}

/** Bỏ ký tự điều khiển, gộp xuống dòng + khoảng trắng, cắt độ dài. */
function clean(value, max) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  const s = String(value).replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, max).join('');
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  // Chỉ nhận từ chính trang này (chặn web khác POST thẳng vào)
  const origin = req.headers.origin;
  if (origin) {
    let originHost = '';
    try { originHost = new URL(origin).host; } catch (e) { /* để trống -> bị từ chối */ }
    if (originHost.toLowerCase() !== String(req.headers.host || '').toLowerCase()) {
      return res.status(403).json({ ok: false, error: 'Forbidden' });
    }
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ ok: false, error: 'Invalid body' });
  }
  if (JSON.stringify(body).length > MAX_BODY) {
    return res.status(413).json({ ok: false, error: 'Payload too large' });
  }

  // Ô bẫy spam bị điền: coi như xong, không lưu
  if (clean(body.website, 50) !== '') return res.status(200).json({ ok: true });

  const items = parseItems(body);
  const quantity = items ? items.reduce(function (s, it) { return s + it.quantity; }, 0) : 0;

  // sku/color/size của dòng đầu giữ lại ở các cột cũ để CSV/bảng cũ vẫn đọc được
  const first = (items && items[0]) || {};
  const order = {
    name: clean(body.name, 100),
    phone: clean(body.phone, 20).replace(/[\s.\-]/g, ''),
    address: clean(body.address, 300),
    sku: first.sku || '',
    color: first.color || '',
    size: first.size || '',
    quantity: quantity,
    items: items || [],
    total_price: priceFor(quantity),
    note: clean(body.note, 500),
    page: clean(body.page, 300),
  };
  if (order.phone.indexOf('+84') === 0) order.phone = '0' + order.phone.slice(3);

  const fields = [];
  if (!order.name) fields.push('name');
  if (!/^0\d{9}$/.test(order.phone)) fields.push('phone');
  if (!order.address) fields.push('address');
  if (!items) fields.push('items');
  else if (!(quantity >= 1 && quantity <= MAX_TOTAL)) fields.push('quantity');
  if (fields.length) return res.status(400).json({ ok: false, error: 'Invalid fields', fields: fields });

  // Giới hạn số đơn theo IP để không bị bơm rác vào bảng
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  try {
    const recent = await countOrdersByIp(ip, new Date(Date.now() - 3600 * 1000).toISOString());
    if (recent >= RATE_LIMIT) return res.status(429).json({ ok: false, error: 'Too many requests' });
  } catch (err) {
    // Supabase lỗi: vẫn nhận đơn (bên dưới) để không mất khách, chỉ bỏ qua bước đếm
    console.error('[order] không đếm được đơn theo IP:', err && err.message);
  }

  order.ip = ip;
  let stored = false;
  try {
    await insertOrder(order);
    stored = true;
  } catch (err) {
    console.error('[order] lưu đơn thất bại:', err && err.message);
  }

  // Báo Telegram + thêm dòng Google Sheet. Supabase lỗi mà một kênh vẫn nhận được thì coi như đã nhận đơn.
  const notified = await notifyOrder(order, stored);
  if (stored || notified > 0) return res.status(200).json({ ok: true });
  return res.status(500).json({ ok: false, error: 'Storage error' });
};
