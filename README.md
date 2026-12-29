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
vercel.json             cache + security headers trên Vercel (ảnh/video/font cache 1 năm: thay ảnh thì ĐẶT TÊN FILE MỚI)
llms.txt                tóm tắt cho công cụ AI; sửa giá/chính sách/hỏi đáp thì sửa cả đây, mục #hoi-dap và FAQPage trong index.html
_headers                cache + security headers (Netlify / Cloudflare Pages)
.htaccess               nén + cache + security headers (Apache / cPanel)
logo.jpg               file logo gốc (không dùng trực tiếp trên trang, có thể chuyển ra ngoài thư mục web)
scripts/set-domain.mjs  đổi domain giữ chỗ trong index.html, robots.txt, sitemap.xml
```

## Thứ tự các phần trên trang (cảm xúc trước, giá sau)

1. Hero: dải Flash Sale + tiêu đề + ảnh lớn + chấm chọn màu (không có giá)
2. Dải tin cậy: 4 lý do mua
3. Tổng quan 5 mẫu viền kẻ bằng ảnh người mẫu (6 mẫu cổ caro P04–P06, P09–P11 đã ngừng bán 29-12-2026: gỡ khỏi trang, giữ mã trong `api/_lib/products.js` để đọc đơn cũ)
4. Sản phẩm: giá xuất hiện lần đầu ở đây
5. Cận cảnh + chất liệu, rồi video/ảnh thực tế/feedback
6. Combo ưu đãi, rồi chính sách, rồi form đặt hàng

## Quy ước ảnh (để các mẫu luôn đồng nhất)

Mỗi mẫu có 4 ảnh thư viện theo thứ tự: mặt trước, mặt sau, gấp gọn, người mẫu (ảnh người mẫu cũng là ảnh hero khi chọn mẫu đó; bộ ảnh 29-12-2026 của P01, P02, P03, P07 gồm 3 ảnh: ma-nơ-canh, người mẫu, cận cảnh; hero mặc định là ảnh "Ưu đãi Tết" áo navy nên `DEFAULT_COLOR` là `navy`; các mẫu P01–P03, P07–P11 chưa có ảnh mặt sau nên khai báo `flat: true` trong `VARIANTS`: phần "Cận cảnh" ẩn nút xoay/lật và chỉ soi mặt trước), Phần "Cận cảnh" dùng chính ảnh mặt trước + mặt sau để xoay 3D và soi bằng kính lúp; kính lúp dùng ảnh riêng `polo-<mau>-<mat>-zoom.webp` (1620px, đã khử khối nén và làm nét; thay ảnh gốc thì tạo lại các file này); vị trí các chi tiết khai báo trong `DETAILS` (`assets/js/main.js`, toạ độ 0-1 trên ảnh 4:5). Tên file: `polo-<mau>-<bo-phan>-<rong>.webp` (ví dụ `polo-navy-caro-nguoi-mau-720.webp`). Muốn thêm mẫu mới: thêm ảnh theo quy ước này, thêm dòng vào `VARIANTS`/`HERO` trong `assets/js/main.js`, và thêm nút chọn + thẻ ở `index.html`.

Trên điện thoại có thanh "Đặt hàng" dính đáy (giá gốc, giá bán, đếm ngược, nút đặt), luôn hiện và chỉ ẩn khi form đặt hàng trong màn hình. Dòng "đã mua" lấy tên khách thật từ `data-buyers` (cách nhau bằng `|`) và `data-buyers-others` trên thẻ `<main>`; để trống thì hiện "99 người đã mua".

## Việc BẮT BUỘC làm trước khi chạy quảng cáo / lên host

1. **Đổi domain.** Hiện đang là `https://YOUR-DOMAIN.vn`:
   `node scripts/set-domain.mjs https://ten-mien-cua-ban.vn`
2. **Nhận đơn (Vercel + Supabase).** Vercel không ghi được file lên ổ đĩa, nên đơn lưu trong bảng `orders` trên Supabase:
   - `api/order.js`: form POST JSON tới `/api/order`, server kiểm tra lại rồi ghi vào Supabase (giới hạn 20 đơn/IP/giờ).
     Một đơn có thể gồm nhiều mẫu (màu/size/số lượng khác nhau, tối đa 20 chiếc), lưu ở cột `items` (jsonb);
     tổng số chiếc ở `quantity`, tổng tiền server tự tính theo bảng giá combo ở `total_price`.
   - `api/export.js`: `GET /api/export?key=<EXPORT_KEY>` trả về file `orders-<ngày>.csv`
     (cột: `received_at, name, phone, address, items_text, quantity, total_price, note, page`; mở bằng Excel đọc đúng tiếng Việt).
     Hoặc vào Supabase > Table Editor > `orders` > Export > CSV.
   - `api/admin.js` (đường dẫn `/admin/users/products`, khai báo trong `vercel.json`): trang quản trị xem danh sách
     khách đã đặt (tên, SĐT bấm gọi / Zalo, địa chỉ, mẫu, tổng tiền, ghi chú), tìm kiếm, tải CSV.
     Phải đăng nhập bằng `ADMIN_USER` / `ADMIN_PASSWORD`; phiên là cookie HttpOnly ký HMAC, hết hạn sau 8 giờ.
     Dữ liệu được server ghép thẳng vào trang sau khi đăng nhập, không có API JSON riêng nào để dò hay gọi lại.
   - `api/_lib/store.js`: gọi Supabase REST + dựng CSV (thư mục `_lib` không phải là API).
   - `supabase/orders.sql`: lệnh tạo bảng (đã bật RLS, không có policy nên khóa public không đọc/ghi được).

   Cài đặt một lần:
   1. Supabase > **SQL Editor** > dán nội dung `supabase/orders.sql` > Run.
      Bảng đã tạo từ bản cũ thì chạy lại file này một lần để thêm cột `items`, `total_price`
      (chưa chạy thì đơn vẫn lưu được, chi tiết mẫu tạm ghi vào cột `note`).
   2. Vercel > Settings > **Environment Variables**, thêm:
      - `SUPABASE_URL` = Project URL (Supabase > Project Settings > API).
      - `SUPABASE_SECRET_KEY` (hoặc `SUPABASE_SERVICE_ROLE_KEY` nếu dùng khóa kiểu cũ) = khóa **secret** `sb_secret_...` (KHÔNG dùng khóa publishable/anon; không đưa khóa này vào code hay trình duyệt).
        Cài integration Supabase từ Vercel Marketplace thì hai biến này được thêm tự động.
      - `EXPORT_KEY` = chuỗi ngẫu nhiên dài (>= 16 ký tự, giữ bí mật).
      - `ADMIN_USER`, `ADMIN_PASSWORD` (>= 8 ký tự) = tài khoản vào `/admin/users/products`.
        Không ghi mật khẩu vào code/README. Đổi mật khẩu rồi Redeploy là mọi phiên đăng nhập cũ bị đăng xuất.
        (Tuỳ chọn) `ADMIN_SESSION_SECRET` = chuỗi ngẫu nhiên để ký cookie; bỏ trống thì dùng khóa Supabase.
   3. **Redeploy**, đặt thử một đơn, rồi mở `https://ten-mien/api/export?key=<EXPORT_KEY>` để tải CSV.

   Chạy thử cục bộ: `vercel env pull .env.local` rồi `vercel dev` (server tĩnh như `npx serve` không chạy được `/api`).
3. **Điền các chỗ `[...]`.** Tìm trong `index.html` các dấu `[`:
   `[X]`, `[QUÀ TẶNG]`, `[MÃ SP]`, giá combo 2 và combo 3, thông số vải, chính sách.
   Các khối video / ảnh thực tế / feedback có thuộc tính `data-placeholder` (tìm bằng `data-placeholder`).
4. **Thay ảnh sản phẩm.** Ảnh hiện tại có watermark "PINK – The Authentic Luxury" và ảnh navy lộ nhãn
   "FRED PERRY". Nên thay bằng ảnh của chính Blink Glow trước khi đăng.

## Báo đơn mới qua Telegram + Google Sheet

Mỗi đơn chỉ cần **1 lần gọi Supabase**: trigger `orders_before_write` trong `supabase/orders.sql` vừa chặn quá 20 đơn / IP / giờ
(trả HTTP 429) vừa điền cột `msp`, nên phải chạy lại file SQL này mỗi khi nó đổi. Lưu xong là trả kết quả cho khách ngay;
`api/_lib/notify.js` gửi thêm hai nơi **chạy nền** (`waitUntil` của gói `@vercel/functions`, mỗi nơi tự chịu lỗi, tối đa 8 giây):
- **Telegram**: bot `@vietloom_support_bot` nhắn tên, SĐT, địa chỉ, từng mẫu/size/số lượng, tổng tiền, ghi chú, link trang.
- **Google Sheet**: thêm 1 dòng, cùng các cột với file CSV ở trang quản trị
  (`received_at, name, phone, address, items_text, quantity, total_price, note, page, msp`).
  `msp` = mã sản phẩm của shop (POLO-01…POLO-10), map từ mã mẫu trên trang trong `api/_lib/products.js`.

Nếu Supabase lỗi mà Telegram hoặc Sheet vẫn nhận được thì khách vẫn thấy "đặt hàng thành công" (tin Telegram có ghi chú
"chưa lưu được vào Supabase"), để không mất đơn. Thiếu biến môi trường của kênh nào thì bỏ qua kênh đó.

**Telegram** (biến `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`):
1. Lấy token của bot ở @BotFather (`/mybots` > chọn bot > API Token). Token là bí mật: chỉ dán vào Vercel.
2. Người/nhóm nhận thông báo: nhắn `/start` cho bot (nhóm: thêm bot vào nhóm rồi gửi 1 tin bất kỳ).
3. Mở `https://api.telegram.org/bot<TOKEN>/getUpdates`, tìm `"chat":{"id": ...}` → đó là `TELEGRAM_CHAT_ID`
   (nhóm có số âm, ví dụ `-100...`). Nhiều nơi nhận: ngăn cách bằng dấu phẩy.

**Google Sheet** (biến `GOOGLE_SHEET_WEBHOOK_URL`, `GOOGLE_SHEET_SECRET`): làm theo hướng dẫn ở đầu file
`integrations/google-sheet-apps-script.gs` (dán code vào Apps Script của Sheet, đặt `SECRET`, triển khai Ứng dụng web,
lấy URL `/exec`). Đơn ghi vào trang tính "Đơn hàng" (tự tạo, có dòng tiêu đề). Thư mục `integrations/` không đưa lên web
(`.vercelignore`).

Đặt xong biến trên Vercel thì **Redeploy** để có hiệu lực.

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
