'use strict';
/**
 * POST /api/order : nhận đơn từ form, kiểm tra lại dữ liệu rồi lưu vào bảng `orders` trên Supabase.
 * Body JSON: name, phone, address, note, sku, color, size, quantity, page, website (ô bẫy spam).
 * Trả {"ok":true} khi lưu xong, {"ok":false,"error":"..."} khi lỗi.
 */
const { insertOrder, countOrdersByIp } = require('./_lib/store');

const MAX_BODY = 8192; // ký tự
const RATE_LIMIT = 20; // số đơn tối đa / IP / giờ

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

  const order = {
    name: clean(body.name, 100),
    phone: clean(body.phone, 20).replace(/[\s.\-]/g, ''),
    address: clean(body.address, 300),
    sku: clean(body.sku, 20),
    color: clean(body.color, 60),
    size: clean(body.size, 10).toUpperCase(),
    quantity: parseInt(body.quantity, 10),
    note: clean(body.note, 500),
    page: clean(body.page, 300),
  };
  if (order.phone.indexOf('+84') === 0) order.phone = '0' + order.phone.slice(3);

  const fields = [];
  if (!order.name) fields.push('name');
  if (!/^0\d{9}$/.test(order.phone)) fields.push('phone');
  if (!order.address) fields.push('address');
  if (!order.size) fields.push('size');
  if (!(order.quantity >= 1 && order.quantity <= 20)) fields.push('quantity');
  if (fields.length) return res.status(400).json({ ok: false, error: 'Invalid fields', fields: fields });

  try {
    // Giới hạn số đơn theo IP để không bị bơm rác vào bảng
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const recent = await countOrdersByIp(ip, new Date(Date.now() - 3600 * 1000).toISOString());
    if (recent >= RATE_LIMIT) return res.status(429).json({ ok: false, error: 'Too many requests' });

    order.ip = ip;
    await insertOrder(order);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[order] lưu đơn thất bại:', err && err.message);
    return res.status(500).json({ ok: false, error: 'Storage error' });
  }
};
