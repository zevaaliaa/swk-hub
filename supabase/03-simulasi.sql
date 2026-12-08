-- =====================================================================
-- MODE SIMULASI (demo): memungkinkan pembeli menjalankan sendiri seluruh alur pesanannya sampai selesai
-- (pembayaran berhasil, toko menerima, driver mengantar, pesanan sampai) tanpa akun penjual/driver sungguhan.
-- AMAN dijalankan di database yang sudah berisi data (tidak menghapus apa pun) dan aman dijalankan berulang.
-- Cara pakai: Supabase > SQL Editor > New query > tempel seluruh isi file ini > Run.
-- MATIKAN sebelum dipakai pelanggan sungguhan:  update public.app_settings set value = 'off' where key = 'demo_mode';
-- NYALAKAN lagi:                                update public.app_settings set value = 'on'  where key = 'demo_mode';
-- =====================================================================
create table if not exists public.app_settings (key text primary key, value text not null);
alter table public.app_settings enable row level security;
drop policy if exists "app_settings read" on public.app_settings;
create policy "app_settings read" on public.app_settings for select using (key = 'demo_mode');
insert into public.app_settings(key, value) values ('demo_mode', 'on') on conflict (key) do nothing;

create or replace function public.demo_mode_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select value = 'on' from public.app_settings where key = 'demo_mode'), false)
$$;
grant execute on function public.demo_mode_on() to anon, authenticated;

-- Driver contoh (tanpa password, tidak bisa dipakai login). Dibuat otomatis saat simulasi pertama.
create or replace function public._demo_driver() returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select id into v from auth.users where email = 'driver.demo@swk-hub.local';
  if v is null then
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'driver.demo@swk-hub.local', '', now(),
            '{"provider":"email","providers":["email"]}', '{"full_name":"Joko (Driver Contoh)"}', now(), now())
    returning id into v;
  end if;
  insert into public.users(id, full_name, phone) values (v, 'Joko (Driver Contoh)', '081200000000') on conflict (id) do nothing;
  update public.users set role = 'driver', full_name = 'Joko (Driver Contoh)', phone = '081200000000' where id = v;
  insert into public.driver_profiles(user_id, vehicle_type, plate_number, license_number, is_online, verification)
  values (v, 'motor', 'L 1234 DM', '0000000000000', false, 'verified') on conflict (user_id) do nothing;
  return v;
end $$;
revoke all on function public._demo_driver() from public, anon, authenticated;

-- Majukan SATU langkah pesanan milik pembeli yang sedang login. Hanya jalan bila mode simulasi menyala.
create or replace function public.demo_advance_order(p_order uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o record; pay record; st record; v_drv uuid; v_owner uuid; v_new order_status; v_label text; v_f double precision;
        s_lat double precision; s_lng double precision; c_lat double precision; c_lng double precision; v_lat double precision; v_lng double precision;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.demo_mode_on() then raise exception 'demo_off'; end if;
  select * into o from public.orders where id = p_order and customer_id = auth.uid() for update;
  if not found then raise exception 'order_not_found'; end if;
  if o.status in ('delivered', 'cancelled', 'rejected') then raise exception 'order_finished'; end if;
  select * into st from public.stores where id = o.store_id;
  v_owner := st.owner_id;
  select * into pay from public.payments where order_id = p_order order by created_at desc limit 1;

  -- Langkah 0: pembayaran online yang belum lunas dianggap berhasil (simulasi).
  if pay.id is not null and pay.method <> 'cod' and pay.status = 'pending' then
    perform public.settle_payment(pay.id, 'paid', 'SIMULASI-' || left(gen_random_uuid()::text, 8));
    return jsonb_build_object('status', o.status, 'label', 'Pembayaran berhasil (simulasi)', 'done', false);
  end if;

  s_lat := coalesce(st.lat, o.delivery_lat, -7.2575); s_lng := coalesce(st.lng, o.delivery_lng, 112.7521);
  c_lat := coalesce(o.delivery_lat, s_lat + 0.02);     c_lng := coalesce(o.delivery_lng, s_lng + 0.02);

  if o.status = 'order_received' then
    v_new := 'preparing'; v_label := 'Toko menerima pesanan'; v_f := null;
    update public.orders set status = v_new, updated_at = now() where id = p_order;
    insert into public.delivery_tracking(order_id, status, note) values (p_order, v_new, 'Penjual menyiapkan pesanan');
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan diterima toko', 'Pesanan Anda sedang disiapkan.');
  elsif o.status = 'preparing' then
    v_new := 'finding_driver'; v_label := 'Pesanan siap, mencari driver'; v_f := null;
    update public.orders set status = v_new, updated_at = now() where id = p_order;
    insert into public.delivery_tracking(order_id, status, note) values (p_order, v_new, 'Pesanan siap, mencari driver');
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan siap', 'Pesanan Anda sudah siap dan menunggu driver.');
  elsif o.status = 'finding_driver' then
    v_drv := public._demo_driver(); v_new := 'driver_assigned'; v_label := 'Driver menerima pesanan'; v_lat := s_lat + 0.006; v_lng := s_lng + 0.004;
    update public.orders set driver_id = v_drv, status = v_new, updated_at = now() where id = p_order;
    insert into public.delivery_tracking(order_id, status, note, lat, lng) values (p_order, v_new, 'Driver menerima pesanan', v_lat, v_lng);
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Driver ditemukan', 'Driver menuju toko untuk mengambil pesanan Anda.');
  elsif o.status = 'driver_assigned' then
    v_drv := o.driver_id; v_new := 'driver_picking_up'; v_label := 'Driver tiba di toko'; v_lat := s_lat; v_lng := s_lng;
    update public.orders set status = v_new, updated_at = now() where id = p_order;
    insert into public.delivery_tracking(order_id, status, note, lat, lng) values (p_order, v_new, 'Driver tiba di toko', v_lat, v_lng);
  elsif o.status = 'driver_picking_up' then
    v_drv := o.driver_id; v_new := 'on_the_way'; v_label := 'Pesanan diambil, menuju alamat Anda'; v_lat := s_lat + (c_lat - s_lat) * 0.4; v_lng := s_lng + (c_lng - s_lng) * 0.4;
    update public.orders set status = v_new, updated_at = now() where id = p_order;
    insert into public.delivery_tracking(order_id, status, note, lat, lng) values (p_order, v_new, 'Pesanan diambil, menuju alamat Anda', v_lat, v_lng);
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan dalam perjalanan', 'Driver sedang menuju alamat Anda.');
  elsif o.status = 'on_the_way' then
    v_drv := o.driver_id; v_new := 'arriving_soon'; v_label := 'Driver hampir sampai'; v_lat := s_lat + (c_lat - s_lat) * 0.92; v_lng := s_lng + (c_lng - s_lng) * 0.92;
    update public.orders set status = v_new, updated_at = now() where id = p_order;
    insert into public.delivery_tracking(order_id, status, note, lat, lng) values (p_order, v_new, 'Driver hampir tiba', v_lat, v_lng);
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Driver hampir tiba', 'Siapkan kode serah-terima Anda.');
  elsif o.status = 'arriving_soon' then
    v_drv := o.driver_id; v_new := 'delivered'; v_label := 'Pesanan sampai. Selesai!'; v_lat := c_lat; v_lng := c_lng;
    update public.delivery_codes set verified_at = coalesce(verified_at, now()) where order_id = p_order;
    update public.orders set status = v_new, updated_at = now() where id = p_order;
    insert into public.delivery_tracking(order_id, status, note, lat, lng) values (p_order, v_new, 'Pesanan diterima pelanggan', v_lat, v_lng);
    if pay.id is not null and pay.method = 'cod' and pay.status = 'pending' then
      update public.payments set status = 'paid', paid_at = now() where id = pay.id;           -- tunai diterima driver
    end if;
    if not exists (select 1 from public.transactions where order_id = p_order and type = 'sale') then
      insert into public.transactions(user_id, order_id, type, amount) values (v_owner, p_order, 'sale', o.subtotal);
    end if;
    if not exists (select 1 from public.transactions where order_id = p_order and type = 'driver_earning') then
      insert into public.transactions(user_id, order_id, type, amount) values (v_drv, p_order, 'driver_earning', o.shipping_fee);
    end if;
    update public.products p set sold_count = p.sold_count + oi.quantity from public.order_items oi where oi.order_id = p_order and p.id = oi.product_id;
    insert into public.notifications(user_id, title, body) values (o.customer_id, 'Pesanan tiba', 'Terima kasih sudah belanja di SWK-hub.');
    insert into public.notifications(user_id, title, body) values (v_owner, 'Pesanan selesai diantar', 'Pesanan telah diterima pelanggan.');
  else
    raise exception 'invalid_transition';
  end if;

  if v_drv is not null and v_lat is not null then
    insert into public.drivers_locations(driver_id, lat, lng, accuracy_m, recorded_at) values (v_drv, v_lat, v_lng, 8, now())
    on conflict (driver_id) do update set lat = excluded.lat, lng = excluded.lng, accuracy_m = excluded.accuracy_m, recorded_at = excluded.recorded_at;
  end if;
  return jsonb_build_object('status', v_new, 'label', v_label, 'done', v_new = 'delivered');
end $$;
revoke all on function public.demo_advance_order(uuid) from public, anon;
grant execute on function public.demo_advance_order(uuid) to authenticated;
