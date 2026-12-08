\set ON_ERROR_STOP off
create schema if not exists t;
create or replace function t.as_user(u uuid) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u::text, false); execute 'set role authenticated'; end $$;
create or replace function t.su() returns void language plpgsql as $$ begin execute 'reset role'; perform set_config('request.jwt.claim.sub','',false); end $$;
create or replace function t.expect_fail(label text, sql text, must_contain text) returns void language plpgsql as $$
begin
  begin execute sql; raise notice 'FAIL  [%] seharusnya error tapi sukses', label;
  exception when others then
    if sqlerrm like '%'||must_contain||'%' then raise notice 'ok    [%] ditolak: %', label, sqlerrm;
    else raise notice 'FAIL  [%] error tidak sesuai: %', label, sqlerrm; end if;
  end;
end $$;
grant usage on schema t to authenticated; grant execute on all functions in schema t to authenticated;

-- users
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000c','c@x','{"full_name":"Citra Customer","phone":"081234567890"}'),
 ('00000000-0000-0000-0000-00000000000a','s@x','{"full_name":"Sari Seller","phone":"081111111111"}'),
 ('00000000-0000-0000-0000-0000000000d1','d1@x','{"full_name":"Dodi Driver","phone":"082222222222"}'),
 ('00000000-0000-0000-0000-0000000000d2','d2@x','{"full_name":"Dewi Driver","phone":"083333333333"}'),
 ('00000000-0000-0000-0000-00000000000e','o@x','{"full_name":"Orang Luar"}');
select 'users', count(*) from public.users;

-- seller registers store, admin verifies, seller sets location
select t.as_user('00000000-0000-0000-0000-00000000000a');
select public.register_store('Toko Sari','Pasar Keputran','Jl. Keputran Selatan No 5 Surabaya') as store \gset
select t.su();
update public.stores set verification='verified' where id = :'store';
select t.as_user('00000000-0000-0000-0000-00000000000a');
update public.stores set lat=-7.2918, lng=112.7336 where id = :'store';
select 'store coords', lat, lng from public.stores where id = :'store';
insert into public.products(store_id,category_id,name,price,unit,stock) select :'store', id, 'Cabai Rawit', 60000, 'kg', 20 from public.categories where slug='cabai-bumbu' returning id as prod \gset
select t.su();

-- customer: cart + address (tanpa pin dulu)
select t.as_user('00000000-0000-0000-0000-00000000000c');
select public.add_to_cart(:'prod', 2);
insert into public.delivery_addresses(customer_id,label,recipient,phone,full_address) values ('00000000-0000-0000-0000-00000000000c','Rumah','Citra','081234567890','Jl. Darmo No 1 Surabaya') returning id as addr_nopin \gset
select t.expect_fail('place_order tanpa titik peta', format('select public.place_order(%L,%L,''cod'')', :'store', :'addr_nopin'), 'address_no_pin');
-- alamat dengan pin ~3km dari toko
insert into public.delivery_addresses(customer_id,label,recipient,phone,full_address,lat,lng) values ('00000000-0000-0000-0000-00000000000c','Kantor','Citra','081234567890','Jl. Basuki Rahmat Surabaya',-7.2650,112.7420) returning id as addr \gset
select (public.checkout_quote(:'store', :'addr', null))->>'distance_km' as dist, (public.checkout_quote(:'store', :'addr', null))->>'shipping_fee' as ship, (public.checkout_quote(:'store', :'addr', null))->>'address_pinned' as pinned;
-- alamat jauh (Kupang) -> di luar area
insert into public.delivery_addresses(customer_id,label,recipient,phone,full_address,lat,lng) values ('00000000-0000-0000-0000-00000000000c','Jauh','Citra','081234567890','Kupang NTT',-10.1718,123.6075) returning id as addr_far \gset
select t.expect_fail('di luar area layanan', format('select public.place_order(%L,%L,''cod'')', :'store', :'addr_far'), 'out_of_service_area');
select public.place_order(:'store', :'addr', 'cod', null, 'titip satpam') ->> 'order_id' as ord \gset
select 'order dibuat', status from public.orders where id = :'ord';
select code as dcode from public.delivery_codes where order_id = :'ord' \gset
select t.su();

-- seller terima + siap
select t.as_user('00000000-0000-0000-0000-00000000000a');
select public.seller_order_action(:'ord','accept'); select public.seller_order_action(:'ord','ready');
select 'setelah ready', status from public.orders where id = :'ord';
select t.su();

-- driver: belum terdaftar / belum verifikasi
select t.as_user('00000000-0000-0000-0000-0000000000d1');
select t.expect_fail('driver belum terdaftar online', 'select public.driver_set_online(true)', 'driver_not_registered');
select t.expect_fail('plat nomor ngawur', 'select public.register_driver(''motor'',''@@@'',''1234567890'')', 'invalid_plate');
select public.register_driver('motor','L 1234 AB','1234567890123');
select t.expect_fail('belum diverifikasi', 'select public.driver_set_online(true)', 'driver_not_verified');
select t.su();
update public.driver_profiles set verification='verified' where user_id in ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000d2');
select t.as_user('00000000-0000-0000-0000-0000000000d2'); select public.register_driver('motor','L 9999 ZZ','9876543210123'); select t.su();
update public.driver_profiles set verification='verified' where user_id = '00000000-0000-0000-0000-0000000000d2';

select t.as_user('00000000-0000-0000-0000-0000000000d1');
select public.driver_set_online(true);
select t.expect_fail('ping lokasi (0,0)', 'select public.driver_ping(0,0)', 'invalid_location');
select t.expect_fail('lihat order tanpa GPS', 'select public.driver_available_orders()', 'gps_stale');
select t.expect_fail('tulis lokasi langsung ke tabel', $$insert into public.drivers_locations(driver_id,lat,lng) values ('00000000-0000-0000-0000-0000000000d1',-7.29,112.73)$$, 'row-level security');
select public.driver_ping(-7.2900, 112.7340, 12, 90);
select 'pesanan tersedia', jsonb_array_length(public.driver_available_orders()) as n, (public.driver_available_orders()->0->>'earning') as earning, (public.driver_available_orders()->0->>'drop_lat') as drop_lat_dibulatkan;
select 'driver tidak bisa baca order mentah (belum diterima)', count(*) from public.orders;
select t.su();

-- driver 2 jauh (Kupang) tidak melihat order (radius 10 km)
select t.as_user('00000000-0000-0000-0000-0000000000d2'); select public.driver_set_online(true); select public.driver_ping(-10.17,123.60);
select 'driver jauh melihat', jsonb_array_length(public.driver_available_orders());
select public.driver_ping(-7.2905, 112.7345);   -- sekarang dekat toko
select t.su();

-- D1 menerima, D2 gagal (race)
select t.as_user('00000000-0000-0000-0000-0000000000d1'); select public.driver_accept_order(:'ord'); select 'diterima', status, driver_id is not null as ada_driver from public.orders where id = :'ord'; select t.su();
select t.as_user('00000000-0000-0000-0000-0000000000d2'); select t.expect_fail('driver ke-2 menerima order yang sudah diambil', format('select public.driver_accept_order(%L)', :'ord'), 'order_taken'); select 'D2 lihat order orang lain', count(*) from public.orders; select t.su();

-- privasi lokasi: customer baca posisi driver aktif; orang luar tidak
select t.as_user('00000000-0000-0000-0000-00000000000c'); select 'customer baca posisi driver', count(*) from public.drivers_locations; select 'info driver', public.order_driver_info(:'ord')->>'name' as nama, public.order_driver_info(:'ord')->>'phone' as hp, public.order_driver_info(:'ord')->>'plate' as plat; select t.su();
select t.as_user('00000000-0000-0000-0000-00000000000e'); select 'orang luar baca posisi', count(*) from public.drivers_locations; select 'orang luar info driver', public.order_driver_info(:'ord') is null as null_ok; select 'orang luar baca pesan', count(*) from public.order_messages;
select t.expect_fail('orang luar kirim chat', format('select public.send_message(%L,''driver'',''halo'')', :'ord'), 'chat_forbidden'); select 'orang luar baca kode', count(*) from public.delivery_codes; select t.su();
-- driver tidak bisa baca kode serah-terima
select t.as_user('00000000-0000-0000-0000-0000000000d1'); select 'driver baca kode', count(*) from public.delivery_codes; select t.su();

-- alur driver: harus urut & dekat
select t.as_user('00000000-0000-0000-0000-0000000000d1');
select t.expect_fail('lompat ke delivered', format('select public.driver_advance(%L,''delivered'')', :'ord'), 'invalid_transition');
select public.driver_ping(-7.3500, 112.7340);   -- jauh dari toko (~6km)
select t.su(); -- tunggu 1.5s agar throttle lewat
select pg_sleep(1.6);
select t.as_user('00000000-0000-0000-0000-0000000000d1');
select t.expect_fail('picking_up saat jauh dari toko', format('select public.driver_advance(%L,''driver_picking_up'')', :'ord'), 'too_far_store');
select pg_sleep(1.6);
select public.driver_ping(-7.2919, 112.7337);
select public.driver_advance(:'ord','driver_picking_up'); select public.driver_advance(:'ord','on_the_way');
select 'status', status from public.orders where id = :'ord';
-- chat
select public.send_message(:'ord','driver','Saya sudah ambil pesanan, otw ya');
select t.su();
select t.as_user('00000000-0000-0000-0000-00000000000c');
select 'customer lihat chat', count(*), min(body) from public.order_messages where channel='driver';
select public.send_message(:'ord','driver','Baik pak, titip satpam');
select 'unread customer', public.mark_messages_read(:'ord','driver') as dibaca;
select 'notif untuk pelanggan', count(*) from public.notifications where user_id='00000000-0000-0000-0000-00000000000c' and title='Pesan baru';
select t.su();
select t.as_user('00000000-0000-0000-0000-00000000000a'); select t.expect_fail('seller baca chat driver', format('select public.send_message(%L,''driver'',''x'')', :'ord'), 'chat_forbidden'); select 'seller baca pesan driver', count(*) from public.order_messages where channel='driver'; select public.send_message(:'ord','seller','Barang sudah diambil kurir ya'); select t.su();

-- serah-terima: jauh -> ditolak; dekat tapi tanpa kode -> ditolak; kode salah; benar
select t.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_sleep(1.6); select public.driver_ping(-7.2910, 112.7380);
select public.driver_advance(:'ord','arriving_soon');
select t.expect_fail('delivered saat jauh dari pelanggan', format('select public.driver_advance(%L,''delivered'')', :'ord'), 'too_far_customer');
select pg_sleep(1.6); select public.driver_ping(-7.2651, 112.7421);
select t.expect_fail('delivered tanpa kode', format('select public.driver_advance(%L,''delivered'')', :'ord'), 'code_required');
select 'kode salah ->', public.driver_verify_code(:'ord','0000'::text) as hasil_salah;
select public.driver_verify_code(:'ord', :'dcode') as kode_benar;
select public.driver_advance(:'ord','delivered');
select 'akhir', status from public.orders where id = :'ord';
select t.su();
select 'payment COD', status, paid_at is not null as paid from public.payments where order_id = :'ord';
select 'transaksi', user_id::text like '%0a' as seller_row, type, amount from public.transactions where order_id = :'ord' order by type;
select 'sold_count', sold_count from public.products where id = :'prod';
select 'stok', stock from public.products where id = :'prod';
select t.as_user('00000000-0000-0000-0000-0000000000d1');
select 'statistik hari ini', deliveries, earning from public.driver_stats(1);
select 'riwayat', jsonb_array_length(public.driver_history()) as n, public.driver_history()->0 as row0;
select t.expect_fail('chat setelah selesai tetap boleh <2 jam (cek tidak error)', format('select public.send_message(%L,''driver'',''terima kasih'')', :'ord'), 'zzz_tidak_ada');
select t.su();
select 'driver tidak bisa offline saat bekerja? (sudah selesai -> boleh)', 1;
