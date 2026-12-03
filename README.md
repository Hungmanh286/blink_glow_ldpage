# Blink Glow – Landing page áo polo viền kẻ

Landing page tĩnh (HTML/CSS/JS thuần, không build, không framework), dựng theo thiết kế
"Landing page áo polo viền kẻ" và tối ưu SEO + Core Web Vitals.

## Chạy thử

```bash
npx serve .            # hoặc: python -m http.server 8080
```

## Cấu trúc

```
index.html              toàn bộ nội dung + meta + JSON-LD
assets/css/styles.css   CSS (đã gồm @font-face)
assets/js/main.js       tương tác: màu/size/số lượng, đếm ngược, form
assets/fonts/           Montserrat + Be Vietnam Pro (tự host, subset latin + vietnamese)
assets/img/             WebP responsive + og-image.jpg
robots.txt, sitemap.xml, site.webmanifest, favicon-*.png, icon-*.png, apple-touch-icon.png (tạo từ logo.jpg)
_headers                cache + security headers (Netlify / Cloudflare Pages)
.htaccess               nén + cache + security headers (Apache / cPanel)
logo.jpg               file logo gốc (không dùng trực tiếp trên trang, có thể chuyển ra ngoài thư mục web)
scripts/set-domain.mjs  đổi domain giữ chỗ trong index.html, robots.txt, sitemap.xml
```

## Thứ tự các phần trên trang (cảm xúc trước, giá sau)

1. Hero: dải Flash Sale + tiêu đề + ảnh lớn + chấm chọn màu (không có giá)
2. Dải tin cậy: 4 lý do mua
3. Hai dòng áo (viền kẻ / cổ caro), mỗi dòng 3 màu: tổng quan 6 mẫu bằng ảnh người mẫu
4. Sản phẩm: giá xuất hiện lần đầu ở đây
5. Cận cảnh + chất liệu, rồi video/ảnh thực tế/feedback
6. Combo ưu đãi, rồi chính sách, rồi form đặt hàng

## Quy ước ảnh (để các mẫu luôn đồng nhất)

Mỗi mẫu có đúng 4 ảnh thư viện theo thứ tự: mặt trước, mặt sau, gấp gọn, người mẫu (ảnh người mẫu cũng là ảnh hero khi chọn mẫu đó), Phần "Cận cảnh" dùng chính ảnh mặt trước + mặt sau để xoay 3D và soi bằng kính lúp; kính lúp dùng ảnh riêng `polo-<mau>-<mat>-zoom.webp` (1620px, đã khử khối nén và làm nét; thay ảnh gốc thì tạo lại các file này); vị trí các chi tiết khai báo trong `DETAILS` (`assets/js/main.js`, toạ độ 0-1 trên ảnh 4:5). Tên file: `polo-<mau>-<bo-phan>-<rong>.webp` (ví dụ `polo-navy-caro-nguoi-mau-720.webp`). Muốn thêm mẫu mới: thêm ảnh theo quy ước này, thêm dòng vào `VARIANTS`/`HERO` trong `assets/js/main.js`, và thêm nút chọn + thẻ ở `index.html`.

Trên điện thoại có thanh "Đặt hàng" dính đáy (giá gốc, giá bán, đếm ngược, nút đặt), luôn hiện và chỉ ẩn khi form đặt hàng trong màn hình. Dòng "đã mua" lấy tên khách thật từ `data-buyers` (cách nhau bằng `|`) và `data-buyers-others` trên thẻ `<main>`; để trống thì hiện "99 người đã mua".

## Việc BẮT BUỘC làm trước khi chạy quảng cáo / lên host

1. **Đổi domain.** Hiện đang là `https://YOUR-DOMAIN.vn`:
   `node scripts/set-domain.mjs https://ten-mien-cua-ban.vn`
2. **Gắn nơi nhận đơn.** Form chưa có `action` nên **đơn không được gửi đi đâu cả**
   (chỉ hiện thông báo thành công để xem giao diện). Thêm `action="https://..."` vào
   `<form id="order-form">`; JS sẽ POST JSON gồm `name, phone, address, color, size, quantity, note, page, submittedAt`.
   Có thể dùng Google Apps Script, n8n/Make webhook, Formspree hoặc API riêng
   (endpoint cần cho phép CORS).
3. **Điền các chỗ `[...]`.** Tìm trong `index.html` các dấu `[`:
   `[X]`, `[QUÀ TẶNG]`, `[MÃ SP]`, giá combo 2 và combo 3, thông số vải, chính sách, hotline, địa chỉ, fanpage.
   Các khối video / ảnh thực tế / feedback có thuộc tính `data-placeholder` (tìm bằng `data-placeholder`).
4. **Thay ảnh sản phẩm.** Ảnh hiện tại có watermark "PINK – The Authentic Luxury" và ảnh navy lộ nhãn
   "FRED PERRY". Nên thay bằng ảnh của chính Blink Glow trước khi đăng.

## Khi đổi giá / thời gian sale

| Cần đổi | Sửa ở |
|---|---|
| Giá bán, giá gốc, %, số người đã mua | `index.html` (chữ hiển thị), `data-price` / `data-old` trên `.tier`, và `price` trong JSON-LD |
| Ngày bắt đầu và số ngày sale | `data-sale-start`, `data-sale-days` trên `<main>`; `priceValidUntil` trong JSON-LD; chữ `31/12/2026` mặc định |

Giá combo: điền `data-price` trên `.tier` tương ứng **và** chữ hiển thị. Huy hiệu % của gói đó sẽ tự tính.

## Những gì đã làm cho SEO

- Nội dung nằm hết trong HTML (không phụ thuộc JS để Google đọc).
- Một `h1`, thứ tự heading đúng, landmark (`header`, `nav`, `main`, `section`, `footer`), skip link.
- `title` ≤ 60 ký tự, `meta description` ≤ 160, canonical, hreflang `vi`, `robots` cho phép ảnh/snippet lớn.
- Open Graph + Twitter Card (ảnh 1200×630 dùng được cho Zalo/Facebook).
- JSON-LD: Organization, WebSite, WebPage, Product + Offer (VND, còn hàng, `priceValidUntil`).
  **Cố ý không có `aggregateRating` / `review`** vì chưa có đánh giá thật; thêm đánh giá bịa vi phạm chính sách của Google.
- `sitemap.xml` có image sitemap, `robots.txt` trỏ tới sitemap.
- Ảnh WebP, `srcset`/`sizes`, có `width`/`height` (không nhảy layout), `alt` mô tả, lazy-load phần dưới màn hình.
- Font tự host, `font-display: swap`, chỉ preload 4 file nằm trên đường LCP.
- Tổng tải ban đầu khoảng 75 KB; không thư viện JS nào.

## Sau khi lên host

1. Kiểm tra: Rich Results Test (Product), PageSpeed Insights, https://search.google.com/test/mobile-friendly.
2. Thêm site vào Google Search Console, gửi `sitemap.xml`, yêu cầu lập chỉ mục trang chủ.
3. Nếu chạy Meta/TikTok Pixel hoặc GA4, thêm sau (nhớ `defer`/`async`) và theo dõi LCP/INP vì script bên thứ ba là nguyên nhân chậm phổ biến nhất.
4. Dùng HTTPS và chỉ một biến thể domain (có/không `www`), bật phần chuyển hướng 301 trong `.htaccess` nếu dùng Apache.
