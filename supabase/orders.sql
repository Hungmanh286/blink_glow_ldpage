-- Chạy 1 lần trong Supabase > SQL Editor > New query > Run.
-- Bảng lưu đơn hàng từ form (api/order.js ghi vào đây bằng secret / service_role key).

create table if not exists public.orders (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name       text    not null,
  phone      text    not null,
  address    text    not null,
  sku        text,
  color      text,
  size       text    not null,
  quantity   integer not null check (quantity between 1 and 20),
  note       text,
  page       text,
  ip         text    -- chỉ để giới hạn spam theo IP, không xuất ra CSV
);

create index if not exists orders_ip_created_idx on public.orders (ip, created_at);

-- Bật RLS và KHÔNG tạo policy nào: khóa public (anon) không đọc/ghi được gì.
-- Chỉ server (secret / service_role key) mới truy cập được bảng này.
alter table public.orders enable row level security;
