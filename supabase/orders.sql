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

-- Cột msp (mã sản phẩm của shop, ví dụ "POLO-05, POLO-09"). Trigger tự điền khi thêm/sửa đơn:
-- lấy msp trong từng dòng items (server ghi sẵn), đơn cũ không có thì đổi từ sku qua hàm polo_msp.
-- Bảng mã khớp api/_lib/products.js.
alter table public.orders add column if not exists msp text;

create or replace function public.polo_msp(p_sku text) returns text
language sql immutable
set search_path = public
as $$
  select case upper(coalesce(p_sku, ''))
    when 'P01' then 'POLO-01'  -- Đen, viền đỏ và trắng
    when 'P07' then 'POLO-02'  -- Đen, viền trắng
    when 'P03' then 'POLO-03'  -- Trắng, viền đỏ đô và xanh nhạt
    when 'P02' then 'POLO-04'  -- Xanh navy, viền trắng và xanh xám
    when 'P08' then 'POLO-05'  -- Trắng, viền đen
    when 'P04' then 'POLO-06'  -- Đen, cổ caro vàng và trắng
    when 'P05' then 'POLO-07'  -- Xanh navy, cổ caro xanh lá và đỏ
    when 'P09' then 'POLO-08'  -- Trắng, cổ caro xanh lá, logo đỏ đô
    when 'P11' then 'POLO-09'  -- Đen, cổ caro đen trắng
    when 'P10' then 'POLO-10'  -- Trắng, cổ caro đen trắng
    else null                  -- P06 Trắng cổ caro logo đen: chưa có mã
  end
$$;

create or replace function public.orders_msp_of(p_items jsonb, p_sku text) returns text
language sql immutable
set search_path = public
as $$
  select coalesce(
    (select string_agg(m, ', ' order by m)
       from (select distinct coalesce(nullif(x->>'msp', ''), public.polo_msp(x->>'sku')) as m
               from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) as x) t
      where m is not null),
    public.polo_msp(p_sku)
  )
$$;

create or replace function public.orders_set_msp() returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.msp := public.orders_msp_of(new.items, new.sku);
  return new;
end;
$$;

drop trigger if exists orders_set_msp on public.orders;
create trigger orders_set_msp
  before insert or update of items, sku on public.orders
  for each row execute function public.orders_set_msp();

-- Tính lại msp cho mọi đơn đã có
update public.orders set msp = public.orders_msp_of(items, sku);
