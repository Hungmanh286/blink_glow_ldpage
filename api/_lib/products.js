'use strict';
/**
 * Danh mục mẫu: mã trên trang (sku P01…P11, khớp VARIANTS trong assets/js/main.js) → tên màu + mã sản phẩm của shop (msp).
 * msp lấy theo bảng mã của shop (data_blink/VIETLOOM - ADS NGỌC [15-12-2026 20_39].zip). Mẫu chưa có mã thì để ''.
 * Đổi mã ở đây thì nhớ sửa hàm public.polo_msp trong supabase/orders.sql cho khớp (dùng cho đơn cũ).
 */
const PRODUCTS = {
  P01: { label: 'Đen, viền đỏ và trắng', msp: 'POLO-01' },
  P02: { label: 'Xanh navy, viền trắng và xanh xám', msp: 'POLO-04' },
  P03: { label: 'Trắng, viền đỏ đô và xanh nhạt', msp: 'POLO-02' },
  P04: { label: 'Đen, cổ caro vàng và trắng', msp: 'POLO-06' },
  P05: { label: 'Xanh navy, cổ caro xanh lá và đỏ', msp: 'POLO-07' },
  P06: { label: 'Trắng, cổ caro xanh lá và đỏ', msp: '' }, // logo đen: chưa có trong bảng mã
  P07: { label: 'Đen, viền trắng', msp: 'POLO-03' },
  P08: { label: 'Trắng, viền đen', msp: 'POLO-05' },
  P09: { label: 'Trắng, cổ caro xanh lá, logo đỏ đô', msp: 'POLO-08' },
  P10: { label: 'Trắng, cổ caro đen trắng', msp: 'POLO-10' },
  P11: { label: 'Đen, cổ caro đen trắng', msp: 'POLO-09' },
};

function mspOf(sku) {
  const p = PRODUCTS[String(sku || '').toUpperCase()];
  return p ? p.msp : '';
}

/** Các msp có trong đơn, không trùng, giữ thứ tự: "POLO-05, POLO-09". */
function mspText(items) {
  const seen = [];
  (items || []).forEach(function (it) {
    // Ưu tiên bảng mã hiện tại theo sku (đổi mã là đơn cũ cũng theo); sku lạ thì dùng msp đã lưu
    const m = (it && (mspOf(it.sku) || it.msp)) || '';
    if (m && seen.indexOf(m) === -1) seen.push(m);
  });
  return seen.join(', ');
}

module.exports = { PRODUCTS, mspOf, mspText };
