select id as store from public.stores limit 1 \gset
select id as prod from public.products limit 1 \gset
select id as addr from public.delivery_addresses where label='Kantor' \gset
select t.as_user('00000000-0000-0000-0000-00000000000c');
select public.add_to_cart(:'prod', 1);
select public.place_order(:'store', :'addr', 'cod') ->> 'order_id' as ord3 \gset
select t.su();
select t.as_user('00000000-0000-0000-0000-00000000000a');
select public.seller_order_action(:'ord3','accept');
select public.seller_order_action(:'ord3','ready');
select t.expect_fail('seller tolak saat finding_driver', format('select public.seller_order_action(%L,''reject'')', :'ord3'), 'invalid_transition');
select t.su();
select t.as_user('00000000-0000-0000-0000-0000000000d2');
select t.expect_fail('terima pesanan kedua saat sibuk', format('select public.driver_accept_order(%L)', :'ord3'), 'driver_busy');
select t.su();
select t.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_sleep(1.6); select public.driver_ping(-7.2905, 112.7338);
select 'kolom daftar tersedia', (select string_agg(k, ',' order by k) from jsonb_object_keys(public.driver_available_orders()->0) k);
select t.su();
-- customer cancel saat finding_driver tidak diizinkan (status bukan order_received)
select t.as_user('00000000-0000-0000-0000-00000000000c');
select t.expect_fail('customer batalkan setelah toko siap', format('select public.cancel_order(%L)', :'ord3'), 'cannot_cancel');
select t.su();
