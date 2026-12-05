-- Chạy trong Supabase > SQL Editor > New query > Run. Chạy lại nhiều lần vẫn an toàn.
-- Bảng lưu đơn hàng từ form (api/order.js ghi vào đây bằng secret / service_role key).

create table if not exists public.orders (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text    not null,
  phone       text    not null,
  address     text    not null,
  sku         text,             -- mẫu của dòng đầu tiên (giữ cho bảng/CSV cũ)
  color       text,
  size        text    not null,
  quantity    integer not null check (quantity between 1 and 20), -- tổng số chiếc của cả đơn
  items       jsonb   not null default '[]'::jsonb, -- [{sku, color, size, quantity}, ...]
  total_price integer,          -- tổng tiền (đ) server tự tính theo bảng giá combo
  note        text,
  page        text,
  ip          text    -- chỉ để giới hạn spam theo IP, không xuất ra CSV
);

-- Bảng tạo từ bản cũ (chưa có nhiều mẫu / đơn): thêm cột mới
alter table public.orders add column if not exists items jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists total_price integer;

create index if not exists orders_ip_created_idx on public.orders (ip, created_at);

-- Bật RLS và KHÔNG tạo policy nào: khóa public (anon) không đọc/ghi được gì.
-- Chỉ server (secret / service_role key) mới truy cập được bảng này.
alter table public.orders enable row level security;
