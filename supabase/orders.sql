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

-- Cột msp (mã sản phẩm): các mã có trong đơn, ví dụ "P08, P11". Trigger tự điền từ items khi thêm/sửa đơn,
-- nên code server không cần gửi cột này.
alter table public.orders add column if not exists msp text;

create or replace function public.orders_set_msp() returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.msp := coalesce(
    (select string_agg(distinct x->>'sku', ', ' order by x->>'sku')
       from jsonb_array_elements(coalesce(new.items, '[]'::jsonb)) as x
      where coalesce(x->>'sku', '') <> ''),
    nullif(new.sku, '')
  );
  return new;
end;
$$;

drop trigger if exists orders_set_msp on public.orders;
create trigger orders_set_msp
  before insert or update of items, sku on public.orders
  for each row execute function public.orders_set_msp();

-- Điền msp cho các đơn đã có
update public.orders o
   set msp = coalesce(
     (select string_agg(distinct x->>'sku', ', ' order by x->>'sku')
        from jsonb_array_elements(coalesce(o.items, '[]'::jsonb)) as x
       where coalesce(x->>'sku', '') <> ''),
     nullif(o.sku, ''))
 where o.msp is null;
