'use strict';
/**
 * GET /api/export?key=<EXPORT_KEY> : tải toàn bộ đơn về dạng file CSV (mở được bằng Excel / Google Sheets).
 * Cũng nhận khóa qua header "Authorization: Bearer <EXPORT_KEY>".
 * EXPORT_KEY đặt trong Vercel > Settings > Environment Variables (chuỗi ngẫu nhiên dài, giữ bí mật).
 */
const crypto = require('crypto');
const { listOrders, toCsv } = require('./_lib/store');

function sha(s) { return crypto.createHash('sha256').update(String(s)).digest(); }

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const expected = process.env.EXPORT_KEY || '';
  if (expected.length < 16) {
    return res.status(503).json({ ok: false, error: 'Chưa đặt EXPORT_KEY (tối thiểu 16 ký tự) trong Vercel' });
  }

  const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const given = bearer || (req.query && typeof req.query.key === 'string' ? req.query.key : '');
  if (!crypto.timingSafeEqual(sha(given), sha(expected))) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  try {
    const rows = await listOrders();

    const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="orders-' + day + '.csv"');
    return res.status(200).send(toCsv(rows));
  } catch (err) {
    console.error('[export] đọc đơn thất bại:', err && err.message);
    return res.status(500).json({ ok: false, error: 'Storage error' });
  }
};
