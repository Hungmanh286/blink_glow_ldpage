-- Chạy trong Supabase > SQL Editor > New query > Run. Chạy lại nhiều lần vẫn an toàn.
-- Bảng lưu đơn hàng từ form (api/order.js ghi vào đây bằng secret / service_role key).
--
-- Mỗi đơn chỉ cần 1 lần gọi Supabase: trigger trước khi thêm dòng vừa chặn spam theo IP
-- vừa tự điền mã sản phẩm (msp), server không phải hỏi đếm đơn riêng nữa.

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
  items       jsonb   not null default '[]'::jsonb, -- [{sku, msp, color, size, quantity}, ...]
  total_price integer,          -- tổng tiền (đ) server tự tính theo bảng giá combo
  msp         text,             -- mã sản phẩm của shop, ví dụ "POLO-05, POLO-09" (trigger tự điền)
  note        text,
  page        text,
  ip          text    -- chỉ để giới hạn spam theo IP, không xuất ra CSV
);

-- Bảng tạo từ bản cũ: thêm các cột mới
alter table public.orders add column if not exists items jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists total_price integer;
alter table public.orders add column if not exists msp text;

-- Đếm đơn theo IP trong 1 giờ gần nhất: chỉ đọc chỉ mục, không quét bảng
create index if not exists orders_ip_created_idx on public.orders (ip, created_at);

-- Bật RLS và KHÔNG tạo policy nào: khóa public (anon) không đọc/ghi được gì.
-- Chỉ server (secret / service_role key) mới truy cập được bảng này.
alter table public.orders enable row level security;

-- ---------------------------------------------------------------------------
-- Mã sản phẩm của shop (khớp api/_lib/products.js).
create or replace function public.polo_msp(p_sku text) returns text
language sql immutable parallel safe
set search_path = public
as $$
  select case upper(coalesce(p_sku, ''))
    when 'P01' then 'POLO-01'  -- Đen, viền đỏ và trắng
    when 'P03' then 'POLO-02'  -- Trắng, viền đỏ đô và xanh nhạt
    when 'P07' then 'POLO-03'  -- Đen, viền trắng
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

-- Các msp của 1 đơn, không trùng: đổi từ sku theo bảng mã hiện tại (đổi mã là chạy lại file này,
-- đơn cũ tự cập nhật), sku lạ thì dùng msp server đã ghi trong items
create or replace function public.orders_msp_of(p_items jsonb, p_sku text) returns text
language sql immutable parallel safe
set search_path = public
as $$
  select coalesce(
    (select string_agg(m, ', ' order by m)
       from (select distinct coalesce(public.polo_msp(x->>'sku'), nullif(x->>'msp', '')) as m
               from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) as x) t
      where m is not null),
    public.polo_msp(p_sku)
  )
$$;

-- ---------------------------------------------------------------------------
-- Trigger duy nhất trước khi ghi:
--   thêm đơn: chặn quá 20 đơn / IP / giờ (trả HTTP 429 qua PostgREST), rồi điền msp
--   sửa items / sku: tính lại msp
create or replace function public.orders_before_write() returns trigger
language plpgsql
set search_path = public
as $$
declare
  recent integer;
begin
  if tg_op = 'INSERT' and coalesce(new.ip, '') not in ('', 'unknown') then
    -- đếm tối đa 20 dòng là đủ biết vượt giới hạn hay chưa
    select count(*) into recent
      from (select 1 from public.orders
             where ip = new.ip and created_at > now() - interval '1 hour'
             limit 20) t;
    if recent >= 20 then
      raise exception 'Too many orders from this IP' using errcode = 'PT429';
    end if;
  end if;
  new.msp := public.orders_msp_of(new.items, new.sku);
  return new;
end;
$$;

-- Bỏ trigger / hàm của bản trước (chỉ điền msp)
drop trigger if exists orders_set_msp on public.orders;
drop function if exists public.orders_set_msp();

drop trigger if exists orders_before_write on public.orders;
create trigger orders_before_write
  before insert or update of items, sku on public.orders
  for each row execute function public.orders_before_write();

-- Điền / sửa msp cho các đơn đã có (chỉ ghi những dòng đang sai)
update public.orders
   set msp = public.orders_msp_of(items, sku)
 where msp is distinct from public.orders_msp_of(items, sku);
