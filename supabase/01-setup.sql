-- =====================================================================
-- SWK-hub ending: SATU file untuk menyiapkan seluruh database.
-- Cara pakai: Supabase > SQL Editor > New query > tempel SEMUA isi file ini > Run.
-- Untuk project Supabase yang BARU/KOSONG. Jika tabel sudah pernah dibuat, jalankan 00-reset.sql dulu (menghapus data aplikasi).
-- Isi: schema + kategori + migrasi tahap 2, 3, 4, 5 + perbaikan login.
-- =====================================================================
do $$ begin
  if exists (select 1 from information_schema.tables where table_schema='public' and table_name='users') then
    raise exception 'Tabel SWK-hub sudah ada. Jalankan 00-reset.sql dulu (menghapus data aplikasi), baru file ini.';
  end if;
end $$;

-- >>>>>> schema.sql
-- SWK-hub schema (PostgreSQL / Supabase). Jalankan di Supabase SQL Editor.
create extension if not exists pgcrypto;

create type user_role as enum ('customer','seller','driver','admin');
create type order_status as enum ('order_received','preparing','finding_driver','driver_assigned','driver_picking_up','on_the_way','arriving_soon','delivered','cancelled','rejected');
create type payment_method as enum ('qris','bank_transfer','ewallet','cod');
create type payment_status as enum ('pending','paid','failed','expired','refunded');
create type verify_status as enum ('pending','verified','rejected');

-- 1. users (profil dasar, terhubung ke Supabase Auth)
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'customer',
  full_name text not null check (char_length(full_name) between 2 and 100),
  phone text check (phone ~ '^[0-9+]{8,16}$'),
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.customer_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  birth_date date
);
create table public.seller_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  nik text, verification verify_status not null default 'pending'
);
create table public.driver_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  vehicle_type text not null default 'motor',
  plate_number text, license_number text,
  is_online boolean not null default false,
  verification verify_status not null default 'pending'
);

-- helper RLS
create or replace function public.current_role_name() returns user_role
language sql stable security definer set search_path = public as
$$ select role from public.users where id = auth.uid() $$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.current_role_name() = 'admin', false) $$;

-- 5. stores
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  name text not null, market_name text, address text,
  lat double precision, lng double precision,
  logo_url text, rating_avg numeric(2,1) not null default 0,
  is_open boolean not null default true,
  verification verify_status not null default 'pending',
  created_at timestamptz not null default now()
);
create index on public.stores(owner_id);

-- 6. categories
create table public.categories (
  id serial primary key,
  name text not null unique, slug text not null unique, sort_order int not null default 0
);

-- 7-8. products & images
create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  category_id int not null references public.categories(id),
  name text not null, description text,
  price integer not null check (price >= 0),          -- Rupiah, tanpa desimal
  unit text not null check (unit in ('kg','gram','ikat','pcs','liter','pack')),
  stock integer not null default 0 check (stock >= 0),
  discount_percent smallint not null default 0 check (discount_percent between 0 and 90),
  sold_count integer not null default 0,
  rating_avg numeric(2,1) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.products(store_id);
create index on public.products(category_id);
create index on public.products(sold_count desc);
create index on public.products using gin (to_tsvector('simple', name));

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null, is_primary boolean not null default false
);
create index on public.product_images(product_id);

-- 9-10. cart
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references public.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  note text,
  unique (cart_id, product_id)
);

-- 14. addresses
create table public.delivery_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.users(id) on delete cascade,
  label text not null, recipient text not null, phone text not null,
  full_address text not null, lat double precision, lng double precision,
  is_default boolean not null default false
);
create index on public.delivery_addresses(customer_id);

-- 17. vouchers
create table public.vouchers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent','fixed','free_shipping')),
  discount_value integer not null check (discount_value >= 0),
  min_order integer not null default 0,
  quota integer, valid_until timestamptz, is_active boolean not null default true
);

-- 11-12. orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.users(id),
  store_id uuid not null references public.stores(id),
  driver_id uuid references public.users(id),
  address_id uuid references public.delivery_addresses(id),
  voucher_id uuid references public.vouchers(id),
  status order_status not null default 'order_received',
  subtotal integer not null check (subtotal >= 0),
  shipping_fee integer not null default 0 check (shipping_fee >= 0),
  discount integer not null default 0 check (discount >= 0),
  total integer not null check (total >= 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.orders(customer_id);
create index on public.orders(store_id);
create index on public.orders(driver_id);
create index on public.orders(status);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  product_name text not null, unit_price integer not null, unit text not null,
  quantity integer not null check (quantity > 0), note text
);
create index on public.order_items(order_id);

-- 13. payments
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method payment_method not null,
  provider text, provider_ref text,
  amount integer not null check (amount >= 0),
  status payment_status not null default 'pending',
  paid_at timestamptz, created_at timestamptz not null default now()
);
create index on public.payments(order_id);

-- 15. driver locations (hanya dari GPS asli perangkat driver)
create table public.drivers_locations (
  driver_id uuid primary key references public.users(id) on delete cascade,
  lat double precision not null, lng double precision not null,
  accuracy_m real, heading real, recorded_at timestamptz not null default now()
);

-- 16. delivery tracking (riwayat status)
create table public.delivery_tracking (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status order_status not null, note text,
  lat double precision, lng double precision,
  created_at timestamptz not null default now()
);
create index on public.delivery_tracking(order_id, created_at);

-- 18. reviews
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_id uuid not null references public.users(id),
  product_id uuid references public.products(id),
  store_id uuid references public.stores(id),
  rating smallint not null check (rating between 1 and 5),
  comment text, created_at timestamptz not null default now()
);

-- 19. notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null, body text, is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.notifications(user_id, is_read);

-- 20. transactions (buku besar)
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  order_id uuid references public.orders(id),
  type text not null check (type in ('sale','payout','refund','fee','driver_earning')),
  amount integer not null, created_at timestamptz not null default now()
);
create index on public.transactions(user_id);

-- Buat baris users otomatis saat daftar (role selalu 'customer'; admin diubah manual)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users(id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name','Pengguna'), null);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ================= ROW LEVEL SECURITY =================
do $$ declare t text; begin
  for t in select unnest(array['users','customer_profiles','seller_profiles','driver_profiles','stores','categories','products','product_images','carts','cart_items','delivery_addresses','vouchers','orders','order_items','payments','drivers_locations','delivery_tracking','reviews','notifications','transactions'])
  loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

-- Publik (katalog)
create policy "categories read" on public.categories for select using (true);
create policy "stores read" on public.stores for select using (verification = 'verified' or owner_id = auth.uid() or public.is_admin());
create policy "products read" on public.products for select using (is_active or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()) or public.is_admin());
create policy "images read" on public.product_images for select using (true);

-- Users: lihat/ubah diri sendiri (role tidak boleh diubah sendiri)
create policy "users self read" on public.users for select using (id = auth.uid() or public.is_admin());
create policy "users self update" on public.users for update using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_role_name());
create policy "users admin all" on public.users for all using (public.is_admin());

create policy "cust profile own" on public.customer_profiles for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "seller profile own" on public.seller_profiles for select using (user_id = auth.uid() or public.is_admin());
create policy "driver profile own" on public.driver_profiles for select using (user_id = auth.uid() or public.is_admin());
create policy "admin verify seller" on public.seller_profiles for update using (public.is_admin());
create policy "admin verify driver" on public.driver_profiles for update using (public.is_admin());

-- Penjual kelola toko & produk sendiri
create policy "stores owner write" on public.stores for all using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
create policy "products owner write" on public.products for all
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()) or public.is_admin())
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()) or public.is_admin());
create policy "images owner write" on public.product_images for all
  using (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = auth.uid()) or public.is_admin());

-- Customer: keranjang, alamat, notifikasi sendiri
create policy "cart own" on public.carts for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy "cart items own" on public.cart_items for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.customer_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.customer_id = auth.uid()));
create policy "address own" on public.delivery_addresses for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy "notif own" on public.notifications for all using (user_id = auth.uid());

-- Voucher aktif boleh dibaca semua user login
create policy "vouchers read" on public.vouchers for select using (auth.uid() is not null and is_active);
create policy "vouchers admin" on public.vouchers for all using (public.is_admin());

-- Pesanan: customer, toko, driver terkait, admin
create policy "orders read" on public.orders for select using (
  customer_id = auth.uid() or driver_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
create policy "orders customer insert" on public.orders for insert with check (customer_id = auth.uid());
create policy "orders seller/driver update" on public.orders for update using (
  driver_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
create policy "order items read" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id));  -- ikut RLS orders
create policy "order items insert" on public.order_items for insert with check (
  exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()));

-- Pembayaran: hanya dibaca pemilik pesanan; ditulis server (service role / webhook)
create policy "payments read" on public.payments for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_admin())));

-- Lokasi driver: driver menulis lokasinya sendiri; customer hanya lihat driver pesanannya yang aktif
create policy "driver loc write" on public.drivers_locations for all using (driver_id = auth.uid()) with check (driver_id = auth.uid());
create policy "driver loc customer read" on public.drivers_locations for select using (
  public.is_admin() or exists (select 1 from public.orders o where o.driver_id = drivers_locations.driver_id and o.customer_id = auth.uid()
    and o.status in ('driver_assigned','driver_picking_up','on_the_way','arriving_soon')));

create policy "tracking read" on public.delivery_tracking for select using (
  exists (select 1 from public.orders o where o.id = order_id));
create policy "tracking write" on public.delivery_tracking for insert with check (
  exists (select 1 from public.orders o where o.id = order_id and (o.driver_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.stores s where s.id = o.store_id and s.owner_id = auth.uid()))));

create policy "reviews read" on public.reviews for select using (true);
create policy "reviews insert" on public.reviews for insert with check (customer_id = auth.uid());
create policy "transactions read" on public.transactions for select using (user_id = auth.uid() or public.is_admin());

-- Realtime untuk tracking
alter publication supabase_realtime add table public.drivers_locations, public.delivery_tracking, public.orders;

-- >>>>>> seed.sql
insert into public.categories(name, slug, sort_order) values
('Sayuran Segar','sayuran',1),('Cabai & Bumbu Dapur','cabai-bumbu',2),('Buah-buahan','buah',3),
('Ayam & Unggas','ayam',4),('Daging Sapi','daging-sapi',5),('Ikan & Seafood','ikan-seafood',6),
('Telur & Susu','telur-susu',7),('Beras & Sembako','beras-sembako',8),
('Makanan Tradisional','makanan-tradisional',9),('Kebutuhan Rumah Tangga','rumah-tangga',10)
on conflict (slug) do nothing;

-- >>>>>> migration_tahap2.sql
-- SWK-hub Tahap 2. Jalankan SETELAH schema.sql & seed.sql (aman dijalankan ulang).

-- 1) Pencarian cepat untuk ilike '%kata%'
create extension if not exists pg_trgm;
create index if not exists products_name_trgm on public.products using gin (name gin_trgm_ops);

-- 2) Produk hanya tampil publik bila tokonya sudah terverifikasi
drop policy if exists "products read" on public.products;
create policy "products read" on public.products for select using (
  (is_active and exists (select 1 from public.stores s where s.id = store_id and s.verification = 'verified'))
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
  or public.is_admin());

-- 3) Simpan nomor HP saat registrasi (divalidasi, bukan dipercaya mentah)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_phone text := new.raw_user_meta_data->>'phone';
begin
  if v_phone is null or v_phone !~ '^[0-9+]{8,16}$' then v_phone := null; end if;
  insert into public.users(id, full_name, phone)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Pengguna'), 100), v_phone);
  return new;
end $$;

-- 4) Tambah ke keranjang secara atomik (stok dibatasi di server, mengikuti RLS pemanggil)
create or replace function public.add_to_cart(p_product_id uuid, p_qty int default 1)
returns void language plpgsql security invoker set search_path = public as $$
declare v_cart uuid; v_stock int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if p_qty < 1 or p_qty > 100 then raise exception 'invalid_quantity'; end if;
  select stock into v_stock from public.products where id = p_product_id and is_active;
  if v_stock is null then raise exception 'product_unavailable'; end if;
  if v_stock < 1 then raise exception 'out_of_stock'; end if;
  insert into public.carts(customer_id) values (auth.uid())
    on conflict (customer_id) do update set updated_at = now() returning id into v_cart;
  insert into public.cart_items(cart_id, product_id, quantity) values (v_cart, p_product_id, least(p_qty, v_stock))
    on conflict (cart_id, product_id) do update set quantity = least(public.cart_items.quantity + p_qty, v_stock);
end $$;
revoke all on function public.add_to_cart(uuid, int) from public, anon;
grant execute on function public.add_to_cart(uuid, int) to authenticated;

-- 5) Batasi panjang catatan keranjang
alter table public.cart_items drop constraint if exists cart_items_note_len;
alter table public.cart_items add constraint cart_items_note_len check (note is null or char_length(note) <= 200);

-- >>>>>> migration_tahap3.sql
-- SWK-hub Tahap 3: checkout, pembayaran (Midtrans), dashboard seller.
-- Jalankan di Supabase SQL Editor SETELAH schema.sql, seed.sql, migration_tahap2.sql. Aman dijalankan ulang.

-- =====================================================================
-- 0) KOLOM & TABEL TAMBAHAN
-- =====================================================================
alter table public.payments add column if not exists redirect_url text;
alter table public.payments add column if not exists expires_at timestamptz;

alter table public.orders add column if not exists cancel_reason text;
alter table public.orders add column if not exists recipient_name text;
alter table public.orders add column if not exists recipient_phone text;
alter table public.orders add column if not exists delivery_address text;
alter table public.orders add column if not exists delivery_lat double precision;
alter table public.orders add column if not exists delivery_lng double precision;
alter table public.orders drop constraint if exists orders_note_len;
alter table public.orders add constraint orders_note_len check (note is null or char_length(note) <= 300);

-- Toko boleh menolak COD
alter table public.stores add column if not exists cod_enabled boolean not null default true;

-- Satu voucher hanya boleh dipakai satu kali per pengguna
create table if not exists public.voucher_usages (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.vouchers(id) on delete cascade,
  customer_id uuid not null references public.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (voucher_id, customer_id)
);
alter table public.voucher_usages enable row level security;
drop policy if exists "voucher usages own" on public.voucher_usages;
create policy "voucher usages own" on public.voucher_usages for select using (customer_id = auth.uid() or public.is_admin());

-- =====================================================================
-- 1) PERKETAT KEAMANAN (celah dari Tahap 1)
--    Sebelumnya customer bisa insert order dengan total sembarang, seller bisa
--    mengubah total/status sembarang, dan pemilik toko bisa memverifikasi tokonya sendiri.
-- =====================================================================
drop policy if exists "orders customer insert" on public.orders;
drop policy if exists "orders seller/driver update" on public.orders;
drop policy if exists "order items insert" on public.order_items;
drop policy if exists "tracking write" on public.delivery_tracking;
-- Pesanan hanya dibuat/diubah lewat fungsi server di bawah (place_order, cancel_order, seller_order_action).
drop policy if exists "orders admin update" on public.orders;
create policy "orders admin update" on public.orders for update using (public.is_admin());

-- Seller boleh melihat pembayaran pesanan tokonya
drop policy if exists "payments seller read" on public.payments;
create policy "payments seller read" on public.payments for select using (
  exists (select 1 from public.orders o join public.stores s on s.id = o.store_id
          where o.id = order_id and s.owner_id = auth.uid()));

-- Toko: dibuat hanya lewat register_store(); pemilik boleh ubah profil, bukan verifikasi/rating
drop policy if exists "stores owner write" on public.stores;
drop policy if exists "stores owner update" on public.stores;
drop policy if exists "stores admin all" on public.stores;
create policy "stores owner update" on public.stores for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "stores admin all" on public.stores for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.guard_store_cols() returns trigger
language plpgsql as $$
begin
  -- current_user = 'authenticated' berarti perubahan langsung dari klien (bukan fungsi server)
  if current_user = 'authenticated' and not public.is_admin() then
    new.verification := old.verification;
    new.rating_avg := old.rating_avg;
    new.owner_id := old.owner_id;
  end if;
  return new;
end $$;
drop trigger if exists stores_guard on public.stores;
create trigger stores_guard before update on public.stores for each row execute function public.guard_store_cols();

create or replace function public.guard_product_cols() returns trigger
language plpgsql as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
    if tg_op = 'INSERT' then new.sold_count := 0; new.rating_avg := 0;
    else new.sold_count := old.sold_count; new.rating_avg := old.rating_avg; end if;
  end if;
  return new;
end $$;
drop trigger if exists products_guard on public.products;
create trigger products_guard before insert or update on public.products for each row execute function public.guard_product_cols();

-- =====================================================================
-- 2) STORAGE: foto produk & logo toko (bucket publik, tulis hanya ke folder toko sendiri)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "products bucket insert" on storage.objects;
drop policy if exists "products bucket update" on storage.objects;
drop policy if exists "products bucket delete" on storage.objects;
create policy "products bucket insert" on storage.objects for insert to authenticated with check (
  bucket_id = 'products' and (storage.foldername(name))[1] in (select id::text from public.stores where owner_id = auth.uid()));
create policy "products bucket update" on storage.objects for update to authenticated using (
  bucket_id = 'products' and (storage.foldername(name))[1] in (select id::text from public.stores where owner_id = auth.uid()));
create policy "products bucket delete" on storage.objects for delete to authenticated using (
  bucket_id = 'products' and (storage.foldername(name))[1] in (select id::text from public.stores where owner_id = auth.uid()));

-- =====================================================================
-- 3) REGISTRASI TOKO (mengubah role -> seller, toko berstatus 'pending' sampai diverifikasi admin)
-- =====================================================================
create or replace function public.register_store(p_name text, p_market text, p_address text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_role user_role; v_store uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select role into v_role from public.users where id = auth.uid();
  if v_role is null or v_role not in ('customer','seller') then raise exception 'role_not_allowed'; end if;
  if exists (select 1 from public.stores where owner_id = auth.uid()) then raise exception 'store_exists'; end if;
  p_name := trim(coalesce(p_name,'')); p_market := nullif(trim(coalesce(p_market,'')),''); p_address := nullif(trim(coalesce(p_address,'')),'');
  if char_length(p_name) < 3 or char_length(p_name) > 80 then raise exception 'invalid_name'; end if;
  if p_address is null or char_length(p_address) < 8 then raise exception 'invalid_address'; end if;
  insert into public.seller_profiles(user_id) values (auth.uid()) on conflict (user_id) do nothing;
  update public.users set role = 'seller' where id = auth.uid() and role = 'customer';
  insert into public.stores(owner_id, name, market_name, address, verification)
  values (auth.uid(), p_name, left(p_market,80), left(p_address,250), 'pending') returning id into v_store;
  return v_store;
end $$;
revoke all on function public.register_store(text,text,text) from public, anon;
grant execute on function public.register_store(text,text,text) to authenticated;

-- =====================================================================
-- 4) PERHITUNGAN CHECKOUT (semua angka dihitung server, klien tidak dipercaya)
-- =====================================================================
-- Ongkir sementara: jika koordinat toko & alamat ada -> Rp5.000 + Rp2.000/km di atas 2 km (maks Rp30.000);
-- jika tidak ada -> tarif datar Rp8.000. Tahap 4 (peta) mengisi koordinat sehingga tarif jarak aktif.
create or replace function public.calc_shipping_fee(s_lat double precision, s_lng double precision, a_lat double precision, a_lng double precision)
returns integer language plpgsql immutable as $$
declare km double precision;
begin
  if s_lat is null or s_lng is null or a_lat is null or a_lng is null then return 8000; end if;
  km := 6371 * 2 * asin(sqrt(power(sin(radians(a_lat - s_lat) / 2), 2)
        + cos(radians(s_lat)) * cos(radians(a_lat)) * power(sin(radians(a_lng - s_lng) / 2), 2)));
  return least(30000, 5000 + (greatest(0, ceil(km - 2)))::int * 2000);
end $$;

-- Hasil berupa jsonb; fungsi internal (tidak bisa dipanggil klien langsung).
create or replace function public._checkout_calc(p_uid uuid, p_store uuid, p_address uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  st record; ad record; v record; it record;
  items jsonb := '[]'::jsonb; sub integer := 0; ship integer; disc integer := 0; vid uuid; verr text := null; unit_price integer;
begin
  select * into st from public.stores where id = p_store and verification = 'verified';
  if not found then raise exception 'store_unavailable'; end if;
  if not st.is_open then raise exception 'store_closed'; end if;

  for it in
    select ci.id as cart_item_id, ci.quantity, ci.note, p.id as product_id, p.name, p.price, p.unit, p.stock, p.discount_percent, p.is_active
    from public.cart_items ci
    join public.carts c on c.id = ci.cart_id and c.customer_id = p_uid
    join public.products p on p.id = ci.product_id and p.store_id = p_store
    order by p.name
  loop
    if not it.is_active then raise exception 'product_unavailable: %', it.name; end if;
    if it.quantity > it.stock then raise exception 'out_of_stock: %', it.name; end if;
    unit_price := round(it.price * (100 - it.discount_percent) / 100.0);
    sub := sub + unit_price * it.quantity;
    items := items || jsonb_build_object('product_id', it.product_id, 'name', it.name, 'unit', it.unit,
              'unit_price', unit_price, 'quantity', it.quantity, 'note', it.note);
  end loop;
  if jsonb_array_length(items) = 0 then raise exception 'cart_empty'; end if;

  if p_address is not null then
    select * into ad from public.delivery_addresses where id = p_address and customer_id = p_uid;
    if not found then raise exception 'address_invalid'; end if;
    ship := public.calc_shipping_fee(st.lat, st.lng, ad.lat, ad.lng);
  else
    ship := 8000;
  end if;

  if p_code is not null and trim(p_code) <> '' then
    select * into v from public.vouchers where lower(code) = lower(trim(p_code)) and is_active;
    if not found then verr := 'voucher_invalid';
    elsif v.valid_until is not null and v.valid_until < now() then verr := 'voucher_expired';
    elsif sub < v.min_order then verr := 'voucher_min_order';
    elsif v.quota is not null and v.quota <= 0 then verr := 'voucher_quota';
    elsif exists (select 1 from public.voucher_usages u where u.voucher_id = v.id and u.customer_id = p_uid) then verr := 'voucher_used';
    else
      vid := v.id;
      -- percent: % dari subtotal | fixed: potongan rupiah | free_shipping: tanggung ongkir (0 = penuh, >0 = maksimal rupiah)
      if v.discount_type = 'percent' then disc := floor(sub * least(v.discount_value, 100) / 100.0);
      elsif v.discount_type = 'fixed' then disc := least(v.discount_value, sub);
      else disc := case when v.discount_value = 0 then ship else least(v.discount_value, ship) end;
      end if;
    end if;
  end if;

  return jsonb_build_object('store_id', st.id, 'store_name', st.name, 'cod_enabled', st.cod_enabled,
    'items', items, 'subtotal', sub, 'shipping_fee', ship, 'discount', disc,
    'total', greatest(0, sub + ship - disc), 'voucher_id', vid, 'voucher_error', verr);
end $$;
revoke all on function public._checkout_calc(uuid,uuid,uuid,text) from public, anon, authenticated;

create or replace function public.checkout_quote(p_store uuid, p_address uuid default null, p_code text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  return public._checkout_calc(auth.uid(), p_store, p_address, p_code);
end $$;
revoke all on function public.checkout_quote(uuid,uuid,text) from public, anon;
grant execute on function public.checkout_quote(uuid,uuid,text) to authenticated;

-- Kembalikan stok & kuota voucher, lalu tandai pesanan batal/ditolak. Internal.
create or replace function public._release_order(p_order uuid, p_status order_status, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare o record;
begin
  select * into o from public.orders where id = p_order for update;
  if not found or o.status in ('cancelled','rejected') then return; end if;
  update public.products p set stock = p.stock + oi.quantity
    from public.order_items oi where oi.order_id = p_order and p.id = oi.product_id;
  if o.voucher_id is not null then
    delete from public.voucher_usages where order_id = p_order;
    update public.vouchers set quota = quota + 1 where id = o.voucher_id and quota is not null;
  end if;
  update public.orders set status = p_status, cancel_reason = left(p_reason, 200), updated_at = now() where id = p_order;
  insert into public.delivery_tracking(order_id, status, note) values (p_order, p_status, left(p_reason, 200));
end $$;
revoke all on function public._release_order(uuid, order_status, text) from public, anon, authenticated;

-- Buat pesanan atomik: kunci stok, hitung ulang harga di server, kurangi stok, buat payment, kosongkan item keranjang toko ini.
create or replace function public.place_order(p_store uuid, p_address uuid, p_method payment_method, p_code text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  calc jsonb; ad record; st record; v_order uuid; v_pay uuid; it jsonb; v_uid uuid := auth.uid(); v_online boolean := p_method <> 'cod';
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_address is null then raise exception 'address_required'; end if;
  select * into ad from public.delivery_addresses where id = p_address and customer_id = v_uid;
  if not found then raise exception 'address_invalid'; end if;

  -- kunci baris produk agar dua pembeli tidak membeli stok yang sama
  perform 1 from public.products where id in (
    select ci.product_id from public.cart_items ci join public.carts c on c.id = ci.cart_id
    where c.customer_id = v_uid) and store_id = p_store order by id for update;

  calc := public._checkout_calc(v_uid, p_store, p_address, p_code);
  if p_code is not null and trim(p_code) <> '' and calc->>'voucher_error' is not null then raise exception '%', calc->>'voucher_error'; end if;
  select * into st from public.stores where id = p_store;
  if p_method = 'cod' and not st.cod_enabled then raise exception 'cod_unavailable'; end if;

  insert into public.orders(customer_id, store_id, address_id, voucher_id, status, subtotal, shipping_fee, discount, total, note,
                            recipient_name, recipient_phone, delivery_address, delivery_lat, delivery_lng)
  values (v_uid, p_store, p_address, nullif(calc->>'voucher_id','')::uuid, 'order_received',
          (calc->>'subtotal')::int, (calc->>'shipping_fee')::int, (calc->>'discount')::int, (calc->>'total')::int,
          nullif(left(trim(coalesce(p_note,'')),300),''), ad.recipient, ad.phone, ad.full_address, ad.lat, ad.lng)
  returning id into v_order;

  for it in select * from jsonb_array_elements(calc->'items') loop
    insert into public.order_items(order_id, product_id, product_name, unit_price, unit, quantity, note)
    values (v_order, (it->>'product_id')::uuid, it->>'name', (it->>'unit_price')::int, it->>'unit', (it->>'quantity')::int, it->>'note');
    update public.products set stock = stock - (it->>'quantity')::int where id = (it->>'product_id')::uuid and stock >= (it->>'quantity')::int;
    if not found then raise exception 'out_of_stock: %', it->>'name'; end if;
  end loop;

  if calc->>'voucher_id' is not null then
    insert into public.voucher_usages(voucher_id, customer_id, order_id) values ((calc->>'voucher_id')::uuid, v_uid, v_order);
    update public.vouchers set quota = quota - 1 where id = (calc->>'voucher_id')::uuid and quota is not null;
  end if;

  insert into public.payments(order_id, method, provider, amount, status, expires_at)
  values (v_order, p_method, case when v_online then 'midtrans' else 'cod' end, (calc->>'total')::int, 'pending',
          case when v_online then now() + interval '60 minutes' end)
  returning id into v_pay;

  insert into public.delivery_tracking(order_id, status, note) values (v_order, 'order_received', 'Pesanan dibuat');
  delete from public.cart_items where id in (
    select ci.id from public.cart_items ci join public.carts c on c.id = ci.cart_id
    join public.products p on p.id = ci.product_id where c.customer_id = v_uid and p.store_id = p_store);
  insert into public.notifications(user_id, title, body)
    values (st.owner_id, 'Pesanan baru', 'Ada pesanan baru senilai Rp' || (calc->>'total') || case when v_online then ' (menunggu pembayaran)' else ' (COD)' end);

  return jsonb_build_object('order_id', v_order, 'payment_id', v_pay, 'total', (calc->>'total')::int, 'method', p_method);
end $$;
revoke all on function public.place_order(uuid,uuid,payment_method,text,text) from public, anon;
grant execute on function public.place_order(uuid,uuid,payment_method,text,text) to authenticated;

-- =====================================================================
-- 5) PEMBATALAN (customer) & AKSI PENJUAL
-- =====================================================================
-- Customer hanya bisa membatalkan pesanan yang BELUM dibayar dan belum diterima penjual.
-- Pesanan yang sudah dibayar harus lewat penjual/admin (butuh proses refund, dibuat di Tahap 5).
create or replace function public.cancel_order(p_order uuid, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o record; pay record;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into o from public.orders where id = p_order and customer_id = auth.uid() for update;
  if not found then raise exception 'order_not_found'; end if;
  if o.status <> 'order_received' then raise exception 'cannot_cancel'; end if;
  select * into pay from public.payments where order_id = p_order order by created_at desc limit 1;
  if pay.status = 'paid' then raise exception 'already_paid'; end if;
  perform public._release_order(p_order, 'cancelled', coalesce(nullif(trim(p_reason),''), 'Dibatalkan pelanggan'));
  update public.payments set status = 'failed' where order_id = p_order and status = 'pending';
  return jsonb_build_object('payment_id', pay.id, 'provider', pay.provider);
end $$;
revoke all on function public.cancel_order(uuid,text) from public, anon;
grant execute on function public.cancel_order(uuid,text) to authenticated;

create or replace function public.seller_order_action(p_order uuid, p_action text, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare o record; pay record; v_owner uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select o2.* into o from public.orders o2 join public.stores s on s.id = o2.store_id
    where o2.id = p_order and s.owner_id = auth.uid() for update of o2;
  if not found then raise exception 'order_not_found'; end if;
  select * into pay from public.payments where order_id = p_order order by created_at desc limit 1;

  if p_action = 'accept' then
    if o.status <> 'order_received' then raise exception 'invalid_transition'; end if;
    if pay.method <> 'cod' and pay.status <> 'paid' then raise exception 'payment_pending'; end if;
    update public.orders set status = 'preparing', updated_at = now() where id = p_order;
    insert into public.delivery_tracking(order_id, status, note) values (p_order, 'preparing', 'Penjual menyiapkan pesanan');
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan diterima toko', 'Pesanan Anda sedang disiapkan.');
  elsif p_action = 'ready' then
    if o.status <> 'preparing' then raise exception 'invalid_transition'; end if;
    update public.orders set status = 'finding_driver', updated_at = now() where id = p_order;
    insert into public.delivery_tracking(order_id, status, note) values (p_order, 'finding_driver', 'Pesanan siap, mencari driver');
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan siap', 'Pesanan Anda sudah siap dan menunggu driver.');
  elsif p_action = 'reject' then
    if o.status not in ('order_received','preparing') then raise exception 'invalid_transition'; end if;
    perform public._release_order(p_order, 'rejected', coalesce(nullif(trim(p_reason),''), 'Ditolak penjual'));
    update public.payments set status = 'failed' where order_id = p_order and status = 'pending';
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan ditolak toko',
      case when pay.status = 'paid' then 'Pesanan ditolak. Dana akan dikembalikan melalui admin SWK-hub.' else 'Pesanan ditolak oleh toko.' end);
  else
    raise exception 'invalid_action';
  end if;
end $$;
revoke all on function public.seller_order_action(uuid,text,text) from public, anon;
grant execute on function public.seller_order_action(uuid,text,text) to authenticated;

-- =====================================================================
-- 6) HASIL PEMBAYARAN (HANYA dipanggil server dengan service role dari webhook Midtrans)
-- =====================================================================
create or replace function public.settle_payment(p_payment uuid, p_status payment_status, p_ref text default null)
returns void language plpgsql security definer set search_path = public as $$
declare pay record; o record; v_owner uuid;
begin
  select * into pay from public.payments where id = p_payment for update;
  if not found then return; end if;
  if pay.status = 'paid' and p_status not in ('paid','refunded') then return; end if;   -- idempoten, tidak menurunkan status
  if pay.status = p_status then return; end if;
  select * into o from public.orders where id = pay.order_id for update;

  update public.payments set status = p_status, provider_ref = coalesce(p_ref, provider_ref),
    paid_at = case when p_status = 'paid' then now() else paid_at end where id = p_payment;

  if p_status = 'paid' then
    select owner_id into v_owner from public.stores where id = o.store_id;
    insert into public.transactions(user_id, order_id, type, amount) values (v_owner, o.id, 'sale', o.subtotal);
    if o.status in ('cancelled','rejected') then
      -- pembayaran masuk setelah pesanan batal: butuh pengembalian dana manual oleh admin
      insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pembayaran perlu dikembalikan',
        'Pembayaran diterima setelah pesanan dibatalkan. Hubungi bantuan SWK-hub untuk pengembalian dana.');
    else
      insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pembayaran berhasil', 'Pembayaran diterima. Menunggu penjual menerima pesanan.');
      insert into public.notifications(user_id, title, body) values (v_owner, 'Pesanan sudah dibayar', 'Pesanan dibayar lunas, silakan diterima dan disiapkan.');
    end if;
  elsif p_status in ('failed','expired') then
    if o.status = 'order_received' then
      perform public._release_order(o.id, 'cancelled', case when p_status = 'expired' then 'Pembayaran kedaluwarsa' else 'Pembayaran gagal' end);
      insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan dibatalkan',
        case when p_status = 'expired' then 'Batas waktu pembayaran habis.' else 'Pembayaran gagal.' end);
    end if;
  end if;
end $$;
revoke all on function public.settle_payment(uuid, payment_status, text) from public, anon, authenticated;
grant execute on function public.settle_payment(uuid, payment_status, text) to service_role;

-- =====================================================================
-- 7) STATISTIK SELLER (mengikuti RLS + cek kepemilikan toko), zona waktu Surabaya (WIB)
-- =====================================================================
create or replace function public.seller_stats(p_store uuid, p_days int default 7)
returns table(day date, orders bigint, revenue bigint)
language plpgsql stable security invoker set search_path = public as $$
#variable_conflict use_column
begin
  if not exists (select 1 from public.stores where id = p_store and owner_id = auth.uid()) then raise exception 'forbidden'; end if;
  p_days := greatest(1, least(coalesce(p_days, 7), 366));
  return query
    with d as (select generate_series((now() at time zone 'Asia/Jakarta')::date - (p_days - 1), (now() at time zone 'Asia/Jakarta')::date, interval '1 day')::date as day)
    select d.day, count(o.id), coalesce(sum(o.subtotal), 0)::bigint
    from d left join public.orders o on o.store_id = p_store and o.status not in ('cancelled','rejected')
      and (o.created_at at time zone 'Asia/Jakarta')::date = d.day
    group by d.day order by d.day;
end $$;
revoke all on function public.seller_stats(uuid,int) from public, anon;
grant execute on function public.seller_stats(uuid,int) to authenticated;

-- >>>>>> migration_tahap4.sql
-- SWK-hub Tahap 4: peta, driver, live tracking, chat.
-- Jalankan di Supabase SQL Editor SETELAH migration_tahap3.sql. Aman dijalankan ulang.

-- =====================================================================
-- 0) KOORDINAT: validasi + fungsi jarak
-- =====================================================================
alter table public.delivery_addresses drop constraint if exists addr_coords_valid;
alter table public.delivery_addresses add constraint addr_coords_valid check (
  (lat is null) = (lng is null) and (lat is null or (lat between -90 and 90 and lng between -180 and 180)));
alter table public.stores drop constraint if exists store_coords_valid;
alter table public.stores add constraint store_coords_valid check (
  (lat is null) = (lng is null) and (lat is null or (lat between -90 and 90 and lng between -180 and 180)));
alter table public.orders drop constraint if exists order_coords_valid;
alter table public.orders add constraint order_coords_valid check (
  (delivery_lat is null) = (delivery_lng is null) and (delivery_lat is null or (delivery_lat between -90 and 90 and delivery_lng between -180 and 180)));
alter table public.drivers_locations drop constraint if exists driver_loc_valid;
alter table public.drivers_locations add constraint driver_loc_valid check (lat between -90 and 90 and lng between -180 and 180);

-- Jarak garis lurus (km), rumus haversine.
create or replace function public.geo_km(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision)
returns double precision language sql immutable as $$
  select 6371 * 2 * asin(least(1, sqrt(power(sin(radians(b_lat - a_lat) / 2), 2)
    + cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2))))
$$;

-- =====================================================================
-- 1) TABEL BARU
-- =====================================================================
-- Pesanan yang ditolak driver (agar tidak muncul lagi di daftar driver itu)
create table if not exists public.driver_declines (
  driver_id uuid not null references public.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (driver_id, order_id)
);
alter table public.driver_declines enable row level security;
drop policy if exists "declines own" on public.driver_declines;
create policy "declines own" on public.driver_declines for select using (driver_id = auth.uid());

-- Kode serah-terima 4 digit: hanya pelanggan yang bisa membacanya; driver harus memasukkannya saat menyerahkan pesanan.
create table if not exists public.delivery_codes (
  order_id uuid primary key references public.orders(id) on delete cascade,
  code text not null check (code ~ '^[0-9]{4}$'),
  attempts int not null default 0,
  verified_at timestamptz
);
alter table public.delivery_codes enable row level security;
drop policy if exists "codes customer read" on public.delivery_codes;
create policy "codes customer read" on public.delivery_codes for select using (
  public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()));

create or replace function public.create_delivery_code() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.delivery_codes(order_id, code) values (new.id, lpad((floor(random() * 10000))::int::text, 4, '0'))
  on conflict (order_id) do nothing;
  return new;
end $$;
drop trigger if exists orders_delivery_code on public.orders;
create trigger orders_delivery_code after insert on public.orders for each row execute function public.create_delivery_code();

-- Chat per pesanan. channel 'driver' = pelanggan <-> driver, 'seller' = pelanggan <-> toko.
create table if not exists public.order_messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  channel text not null check (channel in ('driver','seller')),
  sender_id uuid not null references public.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists order_messages_thread on public.order_messages(order_id, channel, created_at);
alter table public.order_messages enable row level security;

create or replace function public.chat_can_access(p_order uuid, p_channel text, p_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.orders o join public.stores s on s.id = o.store_id
    where o.id = p_order and (
      (p_channel = 'driver' and o.driver_id is not null and (o.customer_id = p_uid or o.driver_id = p_uid))
      or (p_channel = 'seller' and (o.customer_id = p_uid or s.owner_id = p_uid))))
$$;
revoke all on function public.chat_can_access(uuid, text, uuid) from public, anon;
grant execute on function public.chat_can_access(uuid, text, uuid) to authenticated;

drop policy if exists "messages read" on public.order_messages;
create policy "messages read" on public.order_messages for select using (
  public.is_admin() or public.chat_can_access(order_id, channel, auth.uid()));
-- Tidak ada policy insert/update: pesan hanya lewat send_message() dan mark_messages_read().

-- Realtime untuk chat (tidak error jika sudah terdaftar)
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'order_messages') then
    alter publication supabase_realtime add table public.order_messages;
  end if;
end $$;

-- =====================================================================
-- 2) KEAMANAN & PRIVASI LOKASI
-- =====================================================================
-- Driver tidak boleh menulis lokasi langsung ke tabel (harus lewat driver_ping yang memvalidasi).
drop policy if exists "driver loc write" on public.drivers_locations;
drop policy if exists "driver loc own read" on public.drivers_locations;
create policy "driver loc own read" on public.drivers_locations for select using (driver_id = auth.uid());
drop policy if exists "driver loc seller read" on public.drivers_locations;
create policy "driver loc seller read" on public.drivers_locations for select using (
  exists (select 1 from public.orders o join public.stores s on s.id = o.store_id
          where o.driver_id = drivers_locations.driver_id and s.owner_id = auth.uid()
            and o.status in ('driver_assigned','driver_picking_up','on_the_way','arriving_soon')));

-- Driver hanya melihat data pelanggan (alamat, HP) selama pengantaran aktif + 2 jam setelah selesai.
drop policy if exists "orders read" on public.orders;
create policy "orders read" on public.orders for select using (
  customer_id = auth.uid()
  or (driver_id = auth.uid() and (status <> 'delivered' or updated_at > now() - interval '2 hours'))
  or public.is_admin()
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));

-- Driver boleh tahu metode & status bayar pesanan aktifnya (untuk menagih COD).
drop policy if exists "payments driver read" on public.payments;
create policy "payments driver read" on public.payments for select using (
  exists (select 1 from public.orders o where o.id = order_id and o.driver_id = auth.uid()
          and o.status in ('driver_assigned','driver_picking_up','on_the_way','arriving_soon')));

-- =====================================================================
-- 3) CHECKOUT: lokasi toko & titik alamat wajib untuk pengantaran
-- =====================================================================
create or replace function public._checkout_calc(p_uid uuid, p_store uuid, p_address uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  st record; ad record; v record; it record;
  items jsonb := '[]'::jsonb; sub integer := 0; ship integer; disc integer := 0; vid uuid; verr text := null; unit_price integer;
  km double precision := null; pinned boolean := false;
begin
  select * into st from public.stores where id = p_store and verification = 'verified';
  if not found then raise exception 'store_unavailable'; end if;
  if not st.is_open then raise exception 'store_closed'; end if;

  for it in
    select ci.id as cart_item_id, ci.quantity, ci.note, p.id as product_id, p.name, p.price, p.unit, p.stock, p.discount_percent, p.is_active
    from public.cart_items ci
    join public.carts c on c.id = ci.cart_id and c.customer_id = p_uid
    join public.products p on p.id = ci.product_id and p.store_id = p_store
    order by p.name
  loop
    if not it.is_active then raise exception 'product_unavailable: %', it.name; end if;
    if it.quantity > it.stock then raise exception 'out_of_stock: %', it.name; end if;
    unit_price := round(it.price * (100 - it.discount_percent) / 100.0);
    sub := sub + unit_price * it.quantity;
    items := items || jsonb_build_object('product_id', it.product_id, 'name', it.name, 'unit', it.unit,
              'unit_price', unit_price, 'quantity', it.quantity, 'note', it.note);
  end loop;
  if jsonb_array_length(items) = 0 then raise exception 'cart_empty'; end if;

  if p_address is not null then
    select * into ad from public.delivery_addresses where id = p_address and customer_id = p_uid;
    if not found then raise exception 'address_invalid'; end if;
    ship := public.calc_shipping_fee(st.lat, st.lng, ad.lat, ad.lng);
    pinned := ad.lat is not null;
    if st.lat is not null and ad.lat is not null then km := public.geo_km(st.lat, st.lng, ad.lat, ad.lng); end if;
  else
    ship := 8000;
  end if;

  if p_code is not null and trim(p_code) <> '' then
    select * into v from public.vouchers where lower(code) = lower(trim(p_code)) and is_active;
    if not found then verr := 'voucher_invalid';
    elsif v.valid_until is not null and v.valid_until < now() then verr := 'voucher_expired';
    elsif sub < v.min_order then verr := 'voucher_min_order';
    elsif v.quota is not null and v.quota <= 0 then verr := 'voucher_quota';
    elsif exists (select 1 from public.voucher_usages u where u.voucher_id = v.id and u.customer_id = p_uid) then verr := 'voucher_used';
    else
      vid := v.id;
      if v.discount_type = 'percent' then disc := floor(sub * least(v.discount_value, 100) / 100.0);
      elsif v.discount_type = 'fixed' then disc := least(v.discount_value, sub);
      else disc := case when v.discount_value = 0 then ship else least(v.discount_value, ship) end;
      end if;
    end if;
  end if;

  return jsonb_build_object('store_id', st.id, 'store_name', st.name, 'cod_enabled', st.cod_enabled,
    'items', items, 'subtotal', sub, 'shipping_fee', ship, 'discount', disc,
    'total', greatest(0, sub + ship - disc), 'voucher_id', vid, 'voucher_error', verr,
    'distance_km', case when km is null then null else round(km::numeric, 1) end,
    'store_located', st.lat is not null, 'address_pinned', pinned,
    'out_of_area', coalesce(km > 25, false));
end $$;
revoke all on function public._checkout_calc(uuid,uuid,uuid,text) from public, anon, authenticated;

create or replace function public.place_order(p_store uuid, p_address uuid, p_method payment_method, p_code text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  calc jsonb; ad record; st record; v_order uuid; v_pay uuid; it jsonb; v_uid uuid := auth.uid(); v_online boolean := p_method <> 'cod';
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_address is null then raise exception 'address_required'; end if;
  select * into ad from public.delivery_addresses where id = p_address and customer_id = v_uid;
  if not found then raise exception 'address_invalid'; end if;
  if ad.lat is null or ad.lng is null then raise exception 'address_no_pin'; end if;

  perform 1 from public.products where id in (
    select ci.product_id from public.cart_items ci join public.carts c on c.id = ci.cart_id
    where c.customer_id = v_uid) and store_id = p_store order by id for update;

  calc := public._checkout_calc(v_uid, p_store, p_address, p_code);
  if p_code is not null and trim(p_code) <> '' and calc->>'voucher_error' is not null then raise exception '%', calc->>'voucher_error'; end if;
  select * into st from public.stores where id = p_store;
  if st.lat is null or st.lng is null then raise exception 'store_no_location'; end if;
  if public.geo_km(st.lat, st.lng, ad.lat, ad.lng) > 25 then raise exception 'out_of_service_area'; end if;
  if p_method = 'cod' and not st.cod_enabled then raise exception 'cod_unavailable'; end if;

  insert into public.orders(customer_id, store_id, address_id, voucher_id, status, subtotal, shipping_fee, discount, total, note,
                            recipient_name, recipient_phone, delivery_address, delivery_lat, delivery_lng)
  values (v_uid, p_store, p_address, nullif(calc->>'voucher_id','')::uuid, 'order_received',
          (calc->>'subtotal')::int, (calc->>'shipping_fee')::int, (calc->>'discount')::int, (calc->>'total')::int,
          nullif(left(trim(coalesce(p_note,'')),300),''), ad.recipient, ad.phone, ad.full_address, ad.lat, ad.lng)
  returning id into v_order;

  for it in select * from jsonb_array_elements(calc->'items') loop
    insert into public.order_items(order_id, product_id, product_name, unit_price, unit, quantity, note)
    values (v_order, (it->>'product_id')::uuid, it->>'name', (it->>'unit_price')::int, it->>'unit', (it->>'quantity')::int, it->>'note');
    update public.products set stock = stock - (it->>'quantity')::int where id = (it->>'product_id')::uuid and stock >= (it->>'quantity')::int;
    if not found then raise exception 'out_of_stock: %', it->>'name'; end if;
  end loop;

  if calc->>'voucher_id' is not null then
    insert into public.voucher_usages(voucher_id, customer_id, order_id) values ((calc->>'voucher_id')::uuid, v_uid, v_order);
    update public.vouchers set quota = quota - 1 where id = (calc->>'voucher_id')::uuid and quota is not null;
  end if;

  insert into public.payments(order_id, method, provider, amount, status, expires_at)
  values (v_order, p_method, case when v_online then 'midtrans' else 'cod' end, (calc->>'total')::int, 'pending',
          case when v_online then now() + interval '60 minutes' end)
  returning id into v_pay;

  insert into public.delivery_tracking(order_id, status, note) values (v_order, 'order_received', 'Pesanan dibuat');
  delete from public.cart_items where id in (
    select ci.id from public.cart_items ci join public.carts c on c.id = ci.cart_id
    join public.products p on p.id = ci.product_id where c.customer_id = v_uid and p.store_id = p_store);
  insert into public.notifications(user_id, title, body)
    values (st.owner_id, 'Pesanan baru', 'Ada pesanan baru senilai Rp' || (calc->>'total') || case when v_online then ' (menunggu pembayaran)' else ' (COD)' end);

  return jsonb_build_object('order_id', v_order, 'payment_id', v_pay, 'total', (calc->>'total')::int, 'method', p_method);
end $$;
revoke all on function public.place_order(uuid,uuid,payment_method,text,text) from public, anon;
grant execute on function public.place_order(uuid,uuid,payment_method,text,text) to authenticated;

-- =====================================================================
-- 4) DRIVER: pendaftaran, online/offline, GPS
-- =====================================================================
create or replace function public.register_driver(p_vehicle text, p_plate text, p_license text)
returns void language plpgsql security definer set search_path = public as $$
declare v_role user_role; v_veh text := lower(trim(coalesce(p_vehicle, '')));
        v_plate text := upper(regexp_replace(trim(coalesce(p_plate, '')), '\s+', ' ', 'g'));
        v_lic text := nullif(regexp_replace(coalesce(p_license, ''), '\s', '', 'g'), '');
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select role into v_role from public.users where id = auth.uid();
  if v_role is null or v_role not in ('customer','driver') then raise exception 'role_not_allowed'; end if;
  if exists (select 1 from public.driver_profiles where user_id = auth.uid()) then raise exception 'driver_exists'; end if;
  if v_veh not in ('motor','mobil','sepeda') then raise exception 'invalid_vehicle'; end if;
  if v_veh <> 'sepeda' then
    if v_plate !~ '^[A-Z]{1,2} ?[0-9]{1,4} ?[A-Z]{0,3}$' then raise exception 'invalid_plate'; end if;
    if v_lic is null or v_lic !~ '^[0-9]{8,16}$' then raise exception 'invalid_license'; end if;
  else
    v_plate := null; v_lic := null;
  end if;
  insert into public.driver_profiles(user_id, vehicle_type, plate_number, license_number, verification)
  values (auth.uid(), v_veh, v_plate, v_lic, 'pending');
  update public.users set role = 'driver' where id = auth.uid() and role = 'customer';
end $$;
revoke all on function public.register_driver(text,text,text) from public, anon;
grant execute on function public.register_driver(text,text,text) to authenticated;

create or replace function public._require_driver(p_online boolean default false)
returns public.driver_profiles language plpgsql security definer set search_path = public as $$
declare dp public.driver_profiles;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into dp from public.driver_profiles where user_id = auth.uid();
  if not found then raise exception 'driver_not_registered'; end if;
  if dp.verification <> 'verified' then raise exception 'driver_not_verified'; end if;
  if p_online and not dp.is_online then raise exception 'driver_offline'; end if;
  return dp;
end $$;
revoke all on function public._require_driver(boolean) from public, anon, authenticated;

create or replace function public.driver_set_online(p_online boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._require_driver(false);
  if not p_online and exists (select 1 from public.orders where driver_id = auth.uid()
      and status in ('driver_assigned','driver_picking_up','on_the_way','arriving_soon')) then
    raise exception 'driver_busy';
  end if;
  update public.driver_profiles set is_online = p_online where user_id = auth.uid();
  if not p_online then delete from public.drivers_locations where driver_id = auth.uid(); end if;
end $$;
revoke all on function public.driver_set_online(boolean) from public, anon;
grant execute on function public.driver_set_online(boolean) to authenticated;

-- Hanya diisi dari GPS perangkat driver. Server tidak pernah mengarang posisi.
create or replace function public.driver_ping(p_lat double precision, p_lng double precision, p_accuracy real default null, p_heading real default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._require_driver(true);
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180
     or (p_lat = 0 and p_lng = 0) then raise exception 'invalid_location'; end if;
  if p_accuracy is not null and (p_accuracy < 0 or p_accuracy > 100000) then p_accuracy := null; end if;
  if p_heading is not null and (p_heading < 0 or p_heading > 360) then p_heading := null; end if;
  insert into public.drivers_locations(driver_id, lat, lng, accuracy_m, heading, recorded_at)
  values (auth.uid(), p_lat, p_lng, p_accuracy, p_heading, now())
  on conflict (driver_id) do update
    set lat = excluded.lat, lng = excluded.lng, accuracy_m = excluded.accuracy_m, heading = excluded.heading, recorded_at = now()
    where public.drivers_locations.recorded_at < now() - interval '1500 milliseconds';
end $$;
revoke all on function public.driver_ping(double precision,double precision,real,real) from public, anon;
grant execute on function public.driver_ping(double precision,double precision,real,real) to authenticated;

-- =====================================================================
-- 5) DRIVER: dispatch pesanan
-- =====================================================================
-- Daftar pesanan yang menunggu driver, dalam radius 10 km dari posisi GPS terakhir driver.
-- Alamat pelanggan TIDAK dibuka sebelum pesanan diterima; titik tujuan dibulatkan (~1 km).
create or replace function public.driver_available_orders()
returns jsonb language plpgsql security definer set search_path = public as $$
declare dl record;
begin
  perform public._require_driver(true);
  select * into dl from public.drivers_locations where driver_id = auth.uid() and recorded_at > now() - interval '3 minutes';
  if not found then raise exception 'gps_stale'; end if;
  return coalesce((
    select jsonb_agg(x order by (x->>'pickup_km')::float, x->>'created_at') from (
      select jsonb_build_object(
        'order_id', o.id, 'store_name', s.name, 'store_address', s.address, 'store_lat', s.lat, 'store_lng', s.lng,
        'drop_lat', round(o.delivery_lat::numeric, 2), 'drop_lng', round(o.delivery_lng::numeric, 2),
        'trip_km', round(public.geo_km(s.lat, s.lng, o.delivery_lat, o.delivery_lng)::numeric, 1),
        'pickup_km', round(public.geo_km(dl.lat, dl.lng, s.lat, s.lng)::numeric, 1),
        'earning', o.shipping_fee, 'total', o.total,
        'items', (select coalesce(sum(oi.quantity), 0) from public.order_items oi where oi.order_id = o.id),
        'method', (select p.method from public.payments p where p.order_id = o.id order by p.created_at desc limit 1),
        'created_at', o.created_at) as x
      from public.orders o join public.stores s on s.id = o.store_id
      where o.status = 'finding_driver' and o.driver_id is null
        and s.lat is not null and o.delivery_lat is not null
        and public.geo_km(dl.lat, dl.lng, s.lat, s.lng) <= 10
        and not exists (select 1 from public.driver_declines d where d.order_id = o.id and d.driver_id = auth.uid())
    ) q), '[]'::jsonb);
end $$;
revoke all on function public.driver_available_orders() from public, anon;
grant execute on function public.driver_available_orders() to authenticated;

create or replace function public.driver_decline_order(p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._require_driver(false);
  if exists (select 1 from public.orders where id = p_order and status = 'finding_driver') then
    insert into public.driver_declines(driver_id, order_id) values (auth.uid(), p_order) on conflict do nothing;
  end if;
end $$;
revoke all on function public.driver_decline_order(uuid) from public, anon;
grant execute on function public.driver_decline_order(uuid) to authenticated;

-- Terima pesanan: atomik. Dua driver menekan bersamaan -> hanya satu yang berhasil.
create or replace function public.driver_accept_order(p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
declare dl record; o record; st record; v_owner uuid;
begin
  perform public._require_driver(true);
  perform 1 from public.driver_profiles where user_id = auth.uid() for update;   -- cegah dua terima sekaligus oleh driver yang sama
  if exists (select 1 from public.orders where driver_id = auth.uid()
      and status in ('driver_assigned','driver_picking_up','on_the_way','arriving_soon')) then raise exception 'driver_busy'; end if;
  select * into dl from public.drivers_locations where driver_id = auth.uid() and recorded_at > now() - interval '3 minutes';
  if not found then raise exception 'gps_stale'; end if;

  select * into o from public.orders where id = p_order for update;
  if not found or o.status <> 'finding_driver' or o.driver_id is not null then raise exception 'order_taken'; end if;
  if exists (select 1 from public.driver_declines where driver_id = auth.uid() and order_id = p_order) then raise exception 'order_taken'; end if;
  select * into st from public.stores where id = o.store_id;
  if st.lat is null or public.geo_km(dl.lat, dl.lng, st.lat, st.lng) > 10 then raise exception 'too_far_pickup'; end if;   -- aturan radius sama dengan daftar pesanan

  update public.orders set driver_id = auth.uid(), status = 'driver_assigned', updated_at = now() where id = p_order;
  insert into public.delivery_tracking(order_id, status, note, lat, lng) values (p_order, 'driver_assigned', 'Driver menerima pesanan', dl.lat, dl.lng);
  select owner_id into v_owner from public.stores where id = o.store_id;
  insert into public.notifications(user_id, title, body) values (o.customer_id, 'Driver ditemukan', 'Driver menuju toko untuk mengambil pesanan Anda.');
  insert into public.notifications(user_id, title, body) values (v_owner, 'Driver menuju toko', 'Driver sedang menuju toko untuk mengambil pesanan.');
end $$;
revoke all on function public.driver_accept_order(uuid) from public, anon;
grant execute on function public.driver_accept_order(uuid) to authenticated;

-- Driver membatalkan SEBELUM barang diambil: pesanan kembali dicarikan driver lain.
create or replace function public.driver_release_order(p_order uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare o record;
begin
  perform public._require_driver(false);
  select * into o from public.orders where id = p_order and driver_id = auth.uid() for update;
  if not found then raise exception 'order_not_found'; end if;
  if o.status not in ('driver_assigned','driver_picking_up') then raise exception 'cannot_release'; end if;
  update public.orders set driver_id = null, status = 'finding_driver', updated_at = now() where id = p_order;
  insert into public.driver_declines(driver_id, order_id) values (auth.uid(), p_order) on conflict do nothing;
  delete from public.order_messages where order_id = p_order and channel = 'driver';   -- driver baru tidak melihat chat driver lama
  insert into public.delivery_tracking(order_id, status, note)
    values (p_order, 'finding_driver', 'Driver membatalkan' || coalesce(': ' || left(nullif(trim(p_reason), ''), 120), '') || '. Mencari driver baru');
  insert into public.notifications(user_id, title, body) values (o.customer_id, 'Mencari driver baru', 'Driver sebelumnya membatalkan. Kami carikan driver lain.');
end $$;
revoke all on function public.driver_release_order(uuid,text) from public, anon;
grant execute on function public.driver_release_order(uuid,text) to authenticated;

-- Verifikasi kode serah-terima. Salah 5 kali -> terkunci (hubungi bantuan).
-- Mengembalikan false (bukan raise) agar hitungan percobaan tersimpan.
create or replace function public.driver_verify_code(p_order uuid, p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare o record; c record;
begin
  perform public._require_driver(false);
  select * into o from public.orders where id = p_order and driver_id = auth.uid();
  if not found then raise exception 'order_not_found'; end if;
  select * into c from public.delivery_codes where order_id = p_order for update;
  if not found then return true; end if;                         -- pesanan lama tanpa kode
  if c.verified_at is not null then return true; end if;
  if c.attempts >= 5 then raise exception 'code_locked'; end if;
  if trim(coalesce(p_code, '')) = c.code then
    update public.delivery_codes set verified_at = now() where order_id = p_order;
    return true;
  end if;
  update public.delivery_codes set attempts = attempts + 1 where order_id = p_order;
  return false;
end $$;
revoke all on function public.driver_verify_code(uuid,text) from public, anon;
grant execute on function public.driver_verify_code(uuid,text) to authenticated;

-- Ubah status pengantaran. Urutan dipaksa server; posisi GPS terbaru dipakai untuk cek kedekatan.
-- Batas kedekatan toko/pelanggan: 1 km (ubah angka 1.0 di bawah jika perlu).
create or replace function public.driver_advance(p_order uuid, p_status order_status)
returns void language plpgsql security definer set search_path = public as $$
declare o record; st record; dl record; pay record; c record; v_owner uuid; v_note text;
begin
  perform public._require_driver(false);
  select * into o from public.orders where id = p_order and driver_id = auth.uid() for update;
  if not found then raise exception 'order_not_found'; end if;
  if not ((o.status = 'driver_assigned' and p_status = 'driver_picking_up')
       or (o.status = 'driver_picking_up' and p_status = 'on_the_way')
       or (o.status = 'on_the_way' and p_status = 'arriving_soon')
       or (o.status in ('on_the_way','arriving_soon') and p_status = 'delivered')) then
    raise exception 'invalid_transition';
  end if;
  select * into st from public.stores where id = o.store_id;
  select * into dl from public.drivers_locations where driver_id = auth.uid() and recorded_at > now() - interval '3 minutes';

  if p_status = 'driver_picking_up' and st.lat is not null then
    if dl.driver_id is null then raise exception 'gps_stale'; end if;
    if public.geo_km(dl.lat, dl.lng, st.lat, st.lng) > 1.0 then raise exception 'too_far_store'; end if;
  end if;
  if p_status = 'delivered' then
    if o.delivery_lat is not null then
      if dl.driver_id is null then raise exception 'gps_stale'; end if;
      if public.geo_km(dl.lat, dl.lng, o.delivery_lat, o.delivery_lng) > 1.0 then raise exception 'too_far_customer'; end if;
    end if;
    select * into c from public.delivery_codes where order_id = p_order;
    if found and c.verified_at is null then raise exception 'code_required'; end if;
  end if;

  update public.orders set status = p_status, updated_at = now() where id = p_order;
  v_note := case p_status
    when 'driver_picking_up' then 'Driver tiba di toko'
    when 'on_the_way' then 'Pesanan diambil, menuju alamat Anda'
    when 'arriving_soon' then 'Driver hampir tiba'
    else 'Pesanan diterima pelanggan' end;
  insert into public.delivery_tracking(order_id, status, note, lat, lng) values (p_order, p_status, v_note, dl.lat, dl.lng);
  select owner_id into v_owner from public.stores where id = o.store_id;

  if p_status = 'on_the_way' then
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan dalam perjalanan', 'Driver sedang menuju alamat Anda.');
  elsif p_status = 'arriving_soon' then
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Driver hampir tiba', 'Siapkan kode serah-terima Anda.');
  elsif p_status = 'delivered' then
    select * into pay from public.payments where order_id = p_order order by created_at desc limit 1;
    if pay.id is not null and pay.method = 'cod' and pay.status = 'pending' then
      update public.payments set status = 'paid', paid_at = now() where id = pay.id;      -- tunai diterima driver
    end if;
    if not exists (select 1 from public.transactions where order_id = p_order and type = 'sale') then
      insert into public.transactions(user_id, order_id, type, amount) values (v_owner, p_order, 'sale', o.subtotal);
    end if;
    if not exists (select 1 from public.transactions where order_id = p_order and type = 'driver_earning') then
      insert into public.transactions(user_id, order_id, type, amount) values (auth.uid(), p_order, 'driver_earning', o.shipping_fee);
    end if;
    update public.products p set sold_count = p.sold_count + oi.quantity
      from public.order_items oi where oi.order_id = p_order and p.id = oi.product_id;
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan tiba', 'Terima kasih sudah belanja di SWK-hub.');
    insert into public.notifications(user_id, title, body) values (v_owner, 'Pesanan selesai diantar', 'Pesanan telah diterima pelanggan.');
  end if;
end $$;
revoke all on function public.driver_advance(uuid, order_status) from public, anon;
grant execute on function public.driver_advance(uuid, order_status) to authenticated;

-- Info driver untuk pelanggan, toko, dan admin pada pesanan itu. HP hanya selama pengantaran aktif.
create or replace function public.order_driver_info(p_order uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o record; v_owner uuid; r record; active boolean;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into o from public.orders where id = p_order;
  if not found then return null; end if;
  select owner_id into v_owner from public.stores where id = o.store_id;
  if not (auth.uid() = o.customer_id or auth.uid() = v_owner or auth.uid() = o.driver_id or public.is_admin()) then return null; end if;
  if o.driver_id is null then return null; end if;
  active := o.status in ('driver_assigned','driver_picking_up','on_the_way','arriving_soon');
  select u.full_name, u.phone, dp.vehicle_type, dp.plate_number into r
    from public.users u join public.driver_profiles dp on dp.user_id = u.id where u.id = o.driver_id;
  return jsonb_build_object('driver_id', o.driver_id, 'name', r.full_name, 'phone', case when active then r.phone end,
    'vehicle', r.vehicle_type, 'plate', r.plate_number);
end $$;
revoke all on function public.order_driver_info(uuid) from public, anon;
grant execute on function public.order_driver_info(uuid) to authenticated;

-- Riwayat & statistik driver (tanpa data pelanggan).
create or replace function public.driver_history(p_limit int default 50)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._require_driver(false);
  return coalesce((select jsonb_agg(x order by x->>'delivered_at' desc) from (
    select jsonb_build_object('order_id', o.id, 'store_name', s.name, 'earning', o.shipping_fee,
      'km', round(public.geo_km(s.lat, s.lng, o.delivery_lat, o.delivery_lng)::numeric, 1),
      'delivered_at', (select t.created_at from public.delivery_tracking t where t.order_id = o.id and t.status = 'delivered' order by t.created_at desc limit 1)) as x
    from public.orders o join public.stores s on s.id = o.store_id
    where o.driver_id = auth.uid() and o.status = 'delivered'
    order by o.updated_at desc limit greatest(1, least(coalesce(p_limit, 50), 200))) q), '[]'::jsonb);
end $$;
revoke all on function public.driver_history(int) from public, anon;
grant execute on function public.driver_history(int) to authenticated;

create or replace function public.driver_stats(p_days int default 7)
returns table(day date, deliveries bigint, earning bigint)
language plpgsql stable security invoker set search_path = public as $$
#variable_conflict use_column
begin
  p_days := greatest(1, least(coalesce(p_days, 7), 366));
  return query
    with d as (select generate_series((now() at time zone 'Asia/Jakarta')::date - (p_days - 1), (now() at time zone 'Asia/Jakarta')::date, interval '1 day')::date as day)
    select d.day, count(t.id), coalesce(sum(t.amount), 0)::bigint
    from d left join public.transactions t on t.user_id = auth.uid() and t.type = 'driver_earning'
      and (t.created_at at time zone 'Asia/Jakarta')::date = d.day
    group by d.day order by d.day;
end $$;
revoke all on function public.driver_stats(int) from public, anon;
grant execute on function public.driver_stats(int) to authenticated;

-- =====================================================================
-- 6) CHAT
-- =====================================================================
create or replace function public.send_message(p_order uuid, p_channel text, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); o record; v_owner uuid; v_body text := trim(coalesce(p_body, '')); v_peer uuid; v_id uuid; v_has_unread boolean;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if char_length(v_body) = 0 then raise exception 'message_empty'; end if;
  if char_length(v_body) > 500 then raise exception 'message_too_long'; end if;
  if p_channel not in ('driver','seller') or not public.chat_can_access(p_order, p_channel, v_uid) then raise exception 'chat_forbidden'; end if;
  select * into o from public.orders where id = p_order;
  if o.status in ('cancelled','rejected') or (o.status = 'delivered' and o.updated_at < now() - interval '2 hours') then raise exception 'chat_closed'; end if;
  if (select count(*) from public.order_messages where sender_id = v_uid and created_at > now() - interval '1 minute') >= 20 then raise exception 'rate_limited'; end if;

  select owner_id into v_owner from public.stores where id = o.store_id;
  v_peer := case when p_channel = 'driver' then (case when v_uid = o.customer_id then o.driver_id else o.customer_id end)
                 else (case when v_uid = o.customer_id then v_owner else o.customer_id end) end;
  select exists (select 1 from public.order_messages where order_id = p_order and channel = p_channel and sender_id = v_uid and read_at is null) into v_has_unread;

  insert into public.order_messages(order_id, channel, sender_id, body) values (p_order, p_channel, v_uid, left(v_body, 500)) returning id into v_id;
  if v_peer is not null and not v_has_unread then   -- satu notifikasi per rangkaian pesan belum dibaca, bukan per pesan
    insert into public.notifications(user_id, title, body) values (v_peer, 'Pesan baru', 'Anda punya pesan baru pada pesanan #' || left(p_order::text, 8));
  end if;
  return v_id;
end $$;
revoke all on function public.send_message(uuid,text,text) from public, anon;
grant execute on function public.send_message(uuid,text,text) to authenticated;

create or replace function public.mark_messages_read(p_order uuid, p_channel text)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.chat_can_access(p_order, p_channel, auth.uid()) then raise exception 'chat_forbidden'; end if;
  update public.order_messages set read_at = now()
    where order_id = p_order and channel = p_channel and sender_id <> auth.uid() and read_at is null;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.mark_messages_read(uuid,text) from public, anon;
grant execute on function public.mark_messages_read(uuid,text) to authenticated;

-- >>>>>> migration_tahap5.sql
-- Tahap 5: metode pembayaran tambahan (kartu & retail). Aman dijalankan ulang.
-- PENTING: jalankan baris ALTER TYPE ini SENDIRI (satu per satu / terpisah dari query lain) di SQL Editor Supabase.
alter type public.payment_method add value if not exists 'card';
alter type public.payment_method add value if not exists 'retail';


-- >>>>>> AKHIR: perbaikan login (ending)
-- 1) Jaring pengaman: bila baris profil belum ada (mis. akun dibuat sebelum trigger terpasang), buat otomatis saat login.
create or replace function public.ensure_profile() returns void
language plpgsql security definer set search_path = public as $$
declare v_name text; v_phone text; v_id uuid := auth.uid();
begin
  if v_id is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.users where id = v_id) then return; end if;
  select left(coalesce(nullif(trim(raw_user_meta_data->>'full_name'), ''), split_part(email, '@', 1), 'Pengguna'), 100),
         raw_user_meta_data->>'phone'
    into v_name, v_phone from auth.users where id = v_id;
  if v_name is null or char_length(v_name) < 2 then v_name := 'Pengguna'; end if;
  if v_phone is null or v_phone !~ '^[0-9+]{8,16}$' then v_phone := null; end if;
  insert into public.users(id, full_name, phone) values (v_id, v_name, v_phone) on conflict (id) do nothing;
end $$;
revoke all on function public.ensure_profile() from public, anon;
grant execute on function public.ensure_profile() to authenticated;

-- 2) Akun yang sudah ada di Supabase Auth tetapi belum punya profil: buatkan sekarang.
insert into public.users(id, full_name)
select u.id, left(coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(u.email, '@', 1), 'Pengguna'), 100)
from auth.users u
where not exists (select 1 from public.users p where p.id = u.id)
  and char_length(left(coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(u.email, '@', 1), 'Pengguna'), 100)) >= 2;

-- 3) Pemeriksaan koneksi dari aplikasi (halaman /setup). Hanya mengembalikan angka, tanpa data pribadi.
create or replace function public.swk_health() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'schema', exists (select 1 from information_schema.tables where table_schema='public' and table_name='users'),
    'trigger', exists (select 1 from pg_trigger where tgname='on_auth_user_created'),
    'categories', (select count(*) from public.categories),
    'products', (select count(*) from public.products)
  )
$$;
grant execute on function public.swk_health() to anon, authenticated;
