\set ON_ERROR_STOP off
-- pakai ulang data skenario 1 (toko, produk, alamat). Ambil id.
select id as store from public.stores limit 1 \gset
select id as prod from public.products limit 1 \gset
select id as addr from public.delivery_addresses where label='Kantor' \gset
select t.as_user('00000000-0000-0000-0000-00000000000c');
select public.add_to_cart(:'prod', 1);
select public.place_order(:'store', :'addr', 'cod') ->> 'order_id' as ord2 \gset
select t.su();
select t.as_user('00000000-0000-0000-0000-00000000000a'); select public.seller_order_action(:'ord2','accept'); select public.seller_order_action(:'ord2','ready'); select t.su();

-- D2 (Kupang) mencoba menerima
select t.as_user('00000000-0000-0000-0000-0000000000d2');
select pg_sleep(1.6); select public.driver_ping(-10.17,123.60);
select t.expect_fail('driver Kupang menerima pesanan Surabaya', format('select public.driver_accept_order(%L)', :'ord2'), 'too_far_pickup');
select t.su();

-- D1 menerima dari dekat, lalu pindah jauh -> picking_up ditolak
select t.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_sleep(1.6); select public.driver_ping(-7.2900, 112.7340);
select public.driver_accept_order(:'ord2');
select pg_sleep(1.6); select public.driver_ping(-7.3500, 112.7340);
select t.expect_fail('picking_up saat jauh dari toko', format('select public.driver_advance(%L,''driver_picking_up'')', :'ord2'), 'too_far_store');
select t.expect_fail('offline saat sedang mengantar', 'select public.driver_set_online(false)', 'driver_busy');
-- upaya manipulasi langsung
select t.expect_fail('driver update status langsung', format('update public.orders set status=''delivered'' where id=%L', :'ord2'), 'zzz');
select 'update langsung terpengaruh baris?', (select count(*) from public.orders where id = :'ord2' and status='delivered') as delivered_count;
select t.expect_fail('driver tulis pesan langsung', format('insert into public.order_messages(order_id,channel,sender_id,body) values (%L,''driver'',%L,''x'')', :'ord2', '00000000-0000-0000-0000-0000000000d1'), 'row-level security');
select t.expect_fail('driver ubah kode serah-terima', format('update public.delivery_codes set verified_at=now() where order_id=%L', :'ord2'), 'zzz');
select 'kode terverifikasi lewat update langsung?', (select count(*) from public.delivery_codes where order_id=:'ord2' and verified_at is not null) as n;
select public.send_message(:'ord2','driver','pesan yang akan dihapus saat driver melepas');
select public.driver_release_order(:'ord2', 'ban bocor');
select 'setelah dilepas', status, driver_id is null as tanpa_driver from public.orders where id=:'ord2';
select 'chat driver dihapus', count(*) from public.order_messages where order_id=:'ord2' and channel='driver';
select t.expect_fail('D1 menerima lagi pesanan yang dilepasnya', format('select public.driver_accept_order(%L)', :'ord2'), 'order_taken');
select 'D1 tidak melihat lagi', jsonb_array_length(public.driver_available_orders());
select t.su();

-- customer: tidak bisa mengubah kode, status, atau membaca driver lama
select t.as_user('00000000-0000-0000-0000-00000000000c');
select 'customer: info driver setelah dilepas', public.order_driver_info(:'ord2') is null as null_ok;
select t.expect_fail('customer ubah delivery code', format('update public.delivery_codes set code=''0000'' where order_id=%L', :'ord2'), 'zzz');
select 'kode berubah?', (select count(*) from public.delivery_codes where order_id=:'ord2' and code='0000') as n_kode_0000;
select t.expect_fail('customer kirim chat ke driver (tak ada driver)', format('select public.send_message(%L,''driver'',''halo'')', :'ord2'), 'chat_forbidden');
select t.su();

-- D2 mendekat lalu menerima -> D1 tidak boleh menerima dua sekaligus
select t.as_user('00000000-0000-0000-0000-0000000000d2');
select pg_sleep(1.6); select public.driver_ping(-7.2910, 112.7345);
select public.driver_accept_order(:'ord2');
select 'D2 kini mengantar', status from public.orders where id=:'ord2';
select t.su();
-- pesanan ke-3, D2 masih sibuk -> driver_busy
select t.as_user('00000000-0000-0000-0000-00000000000c'); select public.add_to_cart(:'prod', 1); select public.place_order(:'store', :'addr', 'cod') ->> 'order_id' as ord3 \gset select t.su();
select t.as_user('00000000-0000-0000-0000-00000000000a'); select public.seller_order_action(:'ord3','accept'); select public.seller_order_action(:'ord3','ready'); select t.su();
select t.as_user('00000000-0000-0000-0000-0000000000d2');
select t.expect_fail('terima pesanan kedua saat sibuk', format('select public.driver_accept_order(%L)', :'ord3'), 'driver_busy');
select t.su();
-- toko menolak/ batal setelah siap? tidak boleh saat finding_driver
select t.as_user('00000000-0000-0000-0000-00000000000a');
select t.expect_fail('seller tolak saat finding_driver', format('select public.seller_order_action(%L,''reject'')', :'ord3'), 'invalid_transition');
select t.su();
-- Admin/anon
select t.expect_fail('anon memanggil driver_ping', 'set role anon; select public.driver_ping(-7.29,112.73)', 'permission denied');
select t.su();
-- verifikasi: tidak ada kebocoran data pelanggan lewat daftar tersedia
select t.as_user('00000000-0000-0000-0000-0000000000d1'); select 'kolom daftar tersedia', (select string_agg(k, ',' order by k) from jsonb_object_keys(public.driver_available_orders()->0) k); select t.su();
