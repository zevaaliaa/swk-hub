-- Katalog 120 produk bahan mentah Surabaya (harga mengacu rata-rata pasar Jatim/Surabaya, perkiraan). Aman dijalankan ulang.
-- Tidak perlu punya akun dulu: file ini membuat akun penjual contoh (tanpa password, tidak bisa dipakai login) sebagai pemilik 8 toko.
-- Hapus semua: delete from auth.users where email = 'penjual.contoh@swk-hub.local';  (toko dan produknya ikut terhapus)
do $$
declare v_owner uuid; v_store uuid; v_prod uuid; r record;
begin
  select id into v_owner from auth.users where email = 'penjual.contoh@swk-hub.local';
  if v_owner is null then
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'penjual.contoh@swk-hub.local', '', now(),
            '{"provider":"email","providers":["email"]}', '{"full_name":"Penjual Contoh"}', now(), now())
    returning id into v_owner;
  end if;
  insert into public.users(id, full_name) values (v_owner, 'Penjual Contoh') on conflict (id) do nothing;
  if not exists (select 1 from public.stores where name='Lapak Bu Sri') then insert into public.stores(owner_id,name,market_name,address,lat,lng,is_open,verification) values (v_owner,'Lapak Bu Sri','Pasar Keputran','Pasar Keputran, Surabaya',-7.265,112.734,true,'verified'); end if;
  if not exists (select 1 from public.stores where name='Telur & Sembako Wonokromo') then insert into public.stores(owner_id,name,market_name,address,lat,lng,is_open,verification) values (v_owner,'Telur & Sembako Wonokromo','Pasar Wonokromo','Pasar Wonokromo, Surabaya',-7.299,112.737,true,'verified'); end if;
  if not exists (select 1 from public.stores where name='Ayam Segar Jagir') then insert into public.stores(owner_id,name,market_name,address,lat,lng,is_open,verification) values (v_owner,'Ayam Segar Jagir','Pasar Jagir','Pasar Jagir, Surabaya',-7.301,112.7395,true,'verified'); end if;
  if not exists (select 1 from public.stores where name='Ikan Segar Pabean') then insert into public.stores(owner_id,name,market_name,address,lat,lng,is_open,verification) values (v_owner,'Ikan Segar Pabean','Pasar Pabean','Pasar Pabean, Surabaya',-7.2315,112.737,true,'verified'); end if;
  if not exists (select 1 from public.stores where name='Daging Pucang Anom') then insert into public.stores(owner_id,name,market_name,address,lat,lng,is_open,verification) values (v_owner,'Daging Pucang Anom','Pasar Pucang Anom','Pasar Pucang Anom, Surabaya',-7.251,112.75,true,'verified'); end if;
  if not exists (select 1 from public.stores where name='Buah Segar Genteng') then insert into public.stores(owner_id,name,market_name,address,lat,lng,is_open,verification) values (v_owner,'Buah Segar Genteng','Pasar Genteng','Pasar Genteng, Surabaya',-7.2575,112.7405,true,'verified'); end if;
  if not exists (select 1 from public.stores where name='Sembako Pasar Atom') then insert into public.stores(owner_id,name,market_name,address,lat,lng,is_open,verification) values (v_owner,'Sembako Pasar Atom','Pasar Atom','Pasar Atom, Surabaya',-7.2455,112.7455,true,'verified'); end if;
  if not exists (select 1 from public.stores where name='Bumbu Dapur Soponyono') then insert into public.stores(owner_id,name,market_name,address,lat,lng,is_open,verification) values (v_owner,'Bumbu Dapur Soponyono','Pasar Soponyono Rungkut','Pasar Soponyono Rungkut, Surabaya',-7.333,112.786,true,'verified'); end if;
  for r in select * from (values
    ('Lapak Bu Sri','sayuran','Bayam Hijau','Sayuran segar dipetik pagi, langsung dari lapak pasar.',4000,'ikat',27,0,424,4.5,'/images/produk/bayam-hijau.jpg'),
    ('Lapak Bu Sri','sayuran','Kangkung','Sayuran segar dipetik pagi, langsung dari lapak pasar.',4000,'ikat',17,0,568,4.7,'/images/produk/kangkung.jpg'),
    ('Lapak Bu Sri','sayuran','Sawi Hijau','Sayuran segar dipetik pagi, langsung dari lapak pasar.',5000,'ikat',15,10,539,4.5,'/images/produk/sawi-hijau.jpg'),
    ('Lapak Bu Sri','sayuran','Pakcoy','Sayuran segar dipetik pagi, langsung dari lapak pasar.',6000,'ikat',19,0,464,4.4,'/images/produk/pakcoy.jpg'),
    ('Lapak Bu Sri','sayuran','Sawi Putih','Sayuran segar dipetik pagi, langsung dari lapak pasar.',12000,'kg',38,0,112,4.6,'/images/produk/sawi-putih.jpg'),
    ('Lapak Bu Sri','sayuran','Kubis','Sayuran segar dipetik pagi, langsung dari lapak pasar.',11000,'kg',80,25,146,4.3,'/images/produk/kubis.jpg'),
    ('Lapak Bu Sri','sayuran','Kembang Kol','Sayuran segar dipetik pagi, langsung dari lapak pasar.',20000,'kg',88,0,616,4.9,'/images/produk/kembang-kol.jpg'),
    ('Lapak Bu Sri','sayuran','Brokoli','Sayuran segar dipetik pagi, langsung dari lapak pasar.',28000,'kg',81,0,619,4.9,'/images/produk/brokoli.jpg'),
    ('Lapak Bu Sri','sayuran','Wortel','Sayuran segar dipetik pagi, langsung dari lapak pasar.',16000,'kg',36,25,67,4.3,'/images/produk/wortel.jpg'),
    ('Lapak Bu Sri','sayuran','Tomat','Sayuran segar dipetik pagi, langsung dari lapak pasar.',14000,'kg',25,0,316,4.6,'/images/produk/tomat.jpg'),
    ('Lapak Bu Sri','sayuran','Timun','Sayuran segar dipetik pagi, langsung dari lapak pasar.',10000,'kg',77,0,140,4.6,'/images/produk/timun.jpg'),
    ('Lapak Bu Sri','sayuran','Terong Ungu','Sayuran segar dipetik pagi, langsung dari lapak pasar.',13000,'kg',95,18,205,4.6,'/images/produk/terong-ungu.jpg'),
    ('Lapak Bu Sri','sayuran','Buncis','Sayuran segar dipetik pagi, langsung dari lapak pasar.',18000,'kg',81,0,212,4.4,'/images/produk/buncis.jpg'),
    ('Lapak Bu Sri','sayuran','Kacang Panjang','Sayuran segar dipetik pagi, langsung dari lapak pasar.',5000,'ikat',78,0,84,4.5,'/images/produk/kacang-panjang.jpg'),
    ('Lapak Bu Sri','sayuran','Kentang','Sayuran segar dipetik pagi, langsung dari lapak pasar.',18000,'kg',71,8,564,4.7,'/images/produk/kentang.jpg'),
    ('Lapak Bu Sri','sayuran','Jagung Manis','Sayuran segar dipetik pagi, langsung dari lapak pasar.',14000,'kg',48,0,496,4.6,'/images/produk/jagung-manis.jpg'),
    ('Lapak Bu Sri','sayuran','Labu Siam','Sayuran segar dipetik pagi, langsung dari lapak pasar.',8000,'kg',66,0,390,4.7,'/images/produk/labu-siam.jpg'),
    ('Lapak Bu Sri','sayuran','Pare','Sayuran segar dipetik pagi, langsung dari lapak pasar.',14000,'kg',31,18,269,4.4,'/images/produk/pare.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Cabai Rawit Merah','Bumbu dapur segar pilihan pedagang pasar.',70000,'kg',46,0,557,4.3,'/images/produk/cabai-rawit-merah.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Cabai Merah Keriting','Bumbu dapur segar pilihan pedagang pasar.',48000,'kg',51,0,479,4.6,'/images/produk/cabai-merah-keriting.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Cabai Merah Besar','Bumbu dapur segar pilihan pedagang pasar.',50000,'kg',17,18,140,4.7,'/images/produk/cabai-merah-besar.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Cabai Rawit Hijau','Bumbu dapur segar pilihan pedagang pasar.',40000,'kg',29,0,370,4.6,'/images/produk/cabai-rawit-hijau.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Bawang Merah','Bumbu dapur segar pilihan pedagang pasar.',45000,'kg',70,0,451,4.4,'/images/produk/bawang-merah.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Bawang Putih','Bumbu dapur segar pilihan pedagang pasar.',36000,'kg',17,8,591,4.9,'/images/produk/bawang-putih.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Bawang Bombay','Bumbu dapur segar pilihan pedagang pasar.',28000,'kg',120,0,341,4.6,'/images/produk/bawang-bombay.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Jahe','Bumbu dapur segar pilihan pedagang pasar.',32000,'kg',52,0,628,4.5,'/images/produk/jahe.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Kunyit','Bumbu dapur segar pilihan pedagang pasar.',20000,'kg',66,30,90,4.6,'/images/produk/kunyit.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Lengkuas','Bumbu dapur segar pilihan pedagang pasar.',18000,'kg',42,0,505,4.8,'/images/produk/lengkuas.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Serai','Bumbu dapur segar pilihan pedagang pasar.',8000,'ikat',16,0,82,4.7,'/images/produk/serai.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Daun Jeruk','Bumbu dapur segar pilihan pedagang pasar.',6000,'pack',95,18,476,4.7,'/images/produk/daun-jeruk.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Kemiri','Bumbu dapur segar pilihan pedagang pasar.',62000,'kg',57,0,375,4.5,'/images/produk/kemiri.jpg'),
    ('Bumbu Dapur Soponyono','cabai-bumbu','Daun Salam','Bumbu dapur segar pilihan pedagang pasar.',5000,'ikat',67,0,383,4.3,'/images/produk/daun-salam.jpg'),
    ('Buah Segar Genteng','buah','Pisang Cavendish','Buah segar pilihan, manis dan matang.',22000,'kg',71,12,80,4.7,'/images/produk/pisang-cavendish.jpg'),
    ('Buah Segar Genteng','buah','Pisang Kepok','Buah segar pilihan, manis dan matang.',20000,'kg',44,0,152,4.4,'/images/produk/pisang-kepok.jpg'),
    ('Buah Segar Genteng','buah','Jeruk Medan','Buah segar pilihan, manis dan matang.',28000,'kg',58,0,420,4.7,'/images/produk/jeruk-medan.jpg'),
    ('Buah Segar Genteng','buah','Apel Fuji','Buah segar pilihan, manis dan matang.',38000,'kg',65,30,431,4.3,'/images/produk/apel-fuji.jpg'),
    ('Buah Segar Genteng','buah','Mangga Harum Manis','Buah segar pilihan, manis dan matang.',30000,'kg',25,0,460,4.6,'/images/produk/mangga-harum-manis.jpg'),
    ('Buah Segar Genteng','buah','Semangka','Buah segar pilihan, manis dan matang.',9000,'kg',43,0,445,4.8,'/images/produk/semangka.jpg'),
    ('Buah Segar Genteng','buah','Melon','Buah segar pilihan, manis dan matang.',14000,'kg',56,20,256,4.7,'/images/produk/melon.jpg'),
    ('Buah Segar Genteng','buah','Pepaya California','Buah segar pilihan, manis dan matang.',13000,'kg',30,0,174,4.4,'/images/produk/pepaya-california.jpg'),
    ('Buah Segar Genteng','buah','Nanas','Buah segar pilihan, manis dan matang.',12000,'kg',37,0,32,4.4,'/images/produk/nanas.jpg'),
    ('Buah Segar Genteng','buah','Anggur Merah','Buah segar pilihan, manis dan matang.',75000,'kg',31,30,289,4.8,'/images/produk/anggur-merah.jpg'),
    ('Buah Segar Genteng','buah','Jeruk Nipis','Buah segar pilihan, manis dan matang.',25000,'kg',26,0,449,4.5,'/images/produk/jeruk-nipis.jpg'),
    ('Buah Segar Genteng','buah','Alpukat','Buah segar pilihan, manis dan matang.',35000,'kg',86,0,599,4.6,'/images/produk/alpukat.jpg'),
    ('Ayam Segar Jagir','ayam','Ayam Broiler Utuh (±1,2 kg)','Unggas segar, dipotong pagi hari dan dikemas higienis.',45000,'pcs',96,20,547,4.9,'/images/produk/ayam-broiler-utuh.jpg'),
    ('Ayam Segar Jagir','ayam','Ayam Kampung Utuh','Unggas segar, dipotong pagi hari dan dikemas higienis.',85000,'pcs',91,0,75,4.9,'/images/produk/ayam-kampung-utuh.jpg'),
    ('Ayam Segar Jagir','ayam','Dada Ayam Fillet','Unggas segar, dipotong pagi hari dan dikemas higienis.',42000,'kg',119,0,592,4.6,'/images/produk/dada-ayam-fillet.jpg'),
    ('Ayam Segar Jagir','ayam','Paha Ayam','Unggas segar, dipotong pagi hari dan dikemas higienis.',38000,'kg',58,25,126,4.5,'/images/produk/paha-ayam.jpg'),
    ('Ayam Segar Jagir','ayam','Sayap Ayam','Unggas segar, dipotong pagi hari dan dikemas higienis.',36000,'kg',59,0,83,4.6,'/images/produk/sayap-ayam.jpg'),
    ('Ayam Segar Jagir','ayam','Ceker Ayam','Unggas segar, dipotong pagi hari dan dikemas higienis.',25000,'kg',34,0,471,4.4,'/images/produk/ceker-ayam.jpg'),
    ('Ayam Segar Jagir','ayam','Hati Ampela Ayam','Unggas segar, dipotong pagi hari dan dikemas higienis.',28000,'kg',84,12,73,4.4,'/images/produk/hati-ampela-ayam.jpg'),
    ('Ayam Segar Jagir','ayam','Bebek Potong','Unggas segar, dipotong pagi hari dan dikemas higienis.',75000,'pcs',80,0,174,4.4,'/images/produk/bebek-potong.jpg'),
    ('Daging Pucang Anom','daging-sapi','Daging Sapi Paha Belakang','Daging segar dari pedagang daging terpercaya.',135000,'kg',54,0,46,4.6,'/images/produk/daging-sapi-paha-belakang.jpg'),
    ('Daging Pucang Anom','daging-sapi','Daging Sapi Sengkel','Daging segar dari pedagang daging terpercaya.',125000,'kg',86,10,405,4.8,'/images/produk/daging-sapi-sengkel.jpg'),
    ('Daging Pucang Anom','daging-sapi','Tetelan Sapi','Daging segar dari pedagang daging terpercaya.',80000,'kg',40,0,375,4.4,'/images/produk/tetelan-sapi.jpg'),
    ('Daging Pucang Anom','daging-sapi','Iga Sapi','Daging segar dari pedagang daging terpercaya.',115000,'kg',68,0,145,4.7,'/images/produk/iga-sapi.jpg'),
    ('Daging Pucang Anom','daging-sapi','Daging Sapi Giling','Daging segar dari pedagang daging terpercaya.',120000,'kg',67,10,511,4.8,'/images/produk/daging-sapi-giling.jpg'),
    ('Daging Pucang Anom','daging-sapi','Hati Sapi','Daging segar dari pedagang daging terpercaya.',95000,'kg',18,0,167,4.6,'/images/produk/hati-sapi.jpg'),
    ('Daging Pucang Anom','daging-sapi','Babat Sapi','Daging segar dari pedagang daging terpercaya.',55000,'kg',51,0,291,4.4,'/images/produk/babat-sapi.jpg'),
    ('Daging Pucang Anom','daging-sapi','Daging Kambing','Daging segar dari pedagang daging terpercaya.',130000,'kg',28,30,548,4.8,'/images/produk/daging-kambing.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Ikan Bandeng','Ikan dan hasil laut segar, dijaga dengan es.',38000,'kg',75,0,390,4.3,'/images/produk/ikan-bandeng.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Ikan Lele','Ikan dan hasil laut segar, dijaga dengan es.',28000,'kg',77,0,47,4.4,'/images/produk/ikan-lele.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Ikan Nila','Ikan dan hasil laut segar, dijaga dengan es.',35000,'kg',118,18,113,4.9,'/images/produk/ikan-nila.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Ikan Gurami','Ikan dan hasil laut segar, dijaga dengan es.',45000,'kg',41,0,550,4.7,'/images/produk/ikan-gurami.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Ikan Patin','Ikan dan hasil laut segar, dijaga dengan es.',30000,'kg',29,0,384,4.5,'/images/produk/ikan-patin.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Ikan Tongkol','Ikan dan hasil laut segar, dijaga dengan es.',32000,'kg',107,15,534,4.6,'/images/produk/ikan-tongkol.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Ikan Kembung','Ikan dan hasil laut segar, dijaga dengan es.',38000,'kg',36,0,219,4.5,'/images/produk/ikan-kembung.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Ikan Kakap Merah','Ikan dan hasil laut segar, dijaga dengan es.',70000,'kg',112,0,430,4.8,'/images/produk/ikan-kakap-merah.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Ikan Bawal','Ikan dan hasil laut segar, dijaga dengan es.',55000,'kg',71,15,384,4.4,'/images/produk/ikan-bawal.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Udang Vaname','Ikan dan hasil laut segar, dijaga dengan es.',75000,'kg',11,0,306,4.7,'/images/produk/udang-vaname.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Cumi-cumi','Ikan dan hasil laut segar, dijaga dengan es.',70000,'kg',32,0,639,4.6,'/images/produk/cumi-cumi.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Rajungan','Ikan dan hasil laut segar, dijaga dengan es.',110000,'kg',100,20,377,4.6,'/images/produk/rajungan.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Kerang Hijau','Ikan dan hasil laut segar, dijaga dengan es.',20000,'kg',54,0,102,4.9,'/images/produk/kerang-hijau.jpg'),
    ('Ikan Segar Pabean','ikan-seafood','Teri Kering','Ikan dan hasil laut segar, dijaga dengan es.',95000,'kg',37,0,501,4.4,'/images/produk/teri-kering.jpg'),
    ('Telur & Sembako Wonokromo','telur-susu','Telur Ayam Ras','Telur dan susu segar untuk kebutuhan harian.',30000,'kg',69,15,21,4.5,'/images/produk/telur-ayam-ras.jpg'),
    ('Telur & Sembako Wonokromo','telur-susu','Telur Ayam Kampung','Telur dan susu segar untuk kebutuhan harian.',46000,'kg',91,0,372,4.6,'/images/produk/telur-ayam-kampung.jpg'),
    ('Telur & Sembako Wonokromo','telur-susu','Telur Bebek','Telur dan susu segar untuk kebutuhan harian.',38000,'kg',18,0,142,4.8,'/images/produk/telur-bebek.jpg'),
    ('Telur & Sembako Wonokromo','telur-susu','Telur Puyuh','Telur dan susu segar untuk kebutuhan harian.',32000,'kg',104,25,224,4.8,'/images/produk/telur-puyuh.jpg'),
    ('Telur & Sembako Wonokromo','telur-susu','Susu UHT Full Cream 1 L','Telur dan susu segar untuk kebutuhan harian.',19000,'liter',30,0,464,4.6,'/images/produk/susu-uht-full-cream-1-l.jpg'),
    ('Telur & Sembako Wonokromo','telur-susu','Susu Segar Pasteurisasi','Telur dan susu segar untuk kebutuhan harian.',22000,'liter',50,0,108,4.8,'/images/produk/susu-segar-pasteurisasi.jpg'),
    ('Telur & Sembako Wonokromo','telur-susu','Susu Kental Manis','Telur dan susu segar untuk kebutuhan harian.',13000,'pcs',103,25,106,4.6,'/images/produk/susu-kental-manis.jpg'),
    ('Telur & Sembako Wonokromo','telur-susu','Mentega','Telur dan susu segar untuk kebutuhan harian.',14000,'pcs',29,0,150,4.7,'/images/produk/mentega.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Beras Premium 5 kg','Kebutuhan pokok dapur dengan harga pasar.',78000,'pack',83,0,496,4.3,'/images/produk/beras-premium-5-kg.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Beras Medium 5 kg','Kebutuhan pokok dapur dengan harga pasar.',68000,'pack',84,12,505,4.7,'/images/produk/beras-medium-5-kg.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Beras Pandan Wangi 5 kg','Kebutuhan pokok dapur dengan harga pasar.',85000,'pack',52,0,179,4.7,'/images/produk/beras-pandan-wangi-5-kg.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Beras Merah','Kebutuhan pokok dapur dengan harga pasar.',18000,'kg',24,0,41,4.6,'/images/produk/beras-merah.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Beras Ketan Putih','Kebutuhan pokok dapur dengan harga pasar.',20000,'kg',100,8,125,4.8,'/images/produk/beras-ketan-putih.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Gula Pasir','Kebutuhan pokok dapur dengan harga pasar.',18000,'kg',25,0,464,4.6,'/images/produk/gula-pasir.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Gula Merah','Kebutuhan pokok dapur dengan harga pasar.',22000,'kg',32,0,236,4.9,'/images/produk/gula-merah.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Minyak Goreng 1 L','Kebutuhan pokok dapur dengan harga pasar.',19000,'liter',45,8,533,4.5,'/images/produk/minyak-goreng-1-l.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Minyak Goreng 2 L','Kebutuhan pokok dapur dengan harga pasar.',38000,'pack',83,0,353,4.4,'/images/produk/minyak-goreng-2-l.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Tepung Terigu','Kebutuhan pokok dapur dengan harga pasar.',12000,'kg',61,0,154,4.5,'/images/produk/tepung-terigu.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Tepung Tapioka','Kebutuhan pokok dapur dengan harga pasar.',14000,'kg',53,8,489,4.8,'/images/produk/tepung-tapioka.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Garam Halus','Kebutuhan pokok dapur dengan harga pasar.',9000,'pack',112,0,549,4.7,'/images/produk/garam-halus.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Kecap Manis','Kebutuhan pokok dapur dengan harga pasar.',18000,'pcs',120,0,533,4.6,'/images/produk/kecap-manis.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Kacang Hijau','Kebutuhan pokok dapur dengan harga pasar.',28000,'kg',75,12,542,4.6,'/images/produk/kacang-hijau.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Kacang Tanah','Kebutuhan pokok dapur dengan harga pasar.',32000,'kg',64,0,207,4.3,'/images/produk/kacang-tanah.jpg'),
    ('Sembako Pasar Atom','beras-sembako','Mie Telur','Kebutuhan pokok dapur dengan harga pasar.',16000,'pack',107,0,173,4.7,'/images/produk/mie-telur.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Tahu Putih','Olahan khas pasar tradisional Surabaya.',10000,'pack',87,12,143,4.4,'/images/produk/tahu-putih.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Tahu Kuning','Olahan khas pasar tradisional Surabaya.',12000,'pack',49,0,550,4.6,'/images/produk/tahu-kuning.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Tempe Papan','Olahan khas pasar tradisional Surabaya.',8000,'pcs',69,0,128,4.6,'/images/produk/tempe-papan.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Tempe Daun','Olahan khas pasar tradisional Surabaya.',5000,'pcs',43,8,63,4.4,'/images/produk/tempe-daun.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Bakso Sapi','Olahan khas pasar tradisional Surabaya.',55000,'kg',72,0,483,4.8,'/images/produk/bakso-sapi.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Nugget Ayam','Olahan khas pasar tradisional Surabaya.',48000,'pack',105,0,84,4.6,'/images/produk/nugget-ayam.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Sosis Ayam','Olahan khas pasar tradisional Surabaya.',36000,'pack',72,30,640,4.5,'/images/produk/sosis-ayam.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Kerupuk Udang','Olahan khas pasar tradisional Surabaya.',35000,'kg',96,0,303,4.6,'/images/produk/kerupuk-udang.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Kerupuk Bawang','Olahan khas pasar tradisional Surabaya.',28000,'kg',76,0,509,4.6,'/images/produk/kerupuk-bawang.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Petis Udang','Olahan khas pasar tradisional Surabaya.',25000,'pcs',120,15,285,4.7,'/images/produk/petis-udang.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Rempeyek Kacang','Olahan khas pasar tradisional Surabaya.',30000,'pack',33,0,478,4.9,'/images/produk/rempeyek-kacang.jpg'),
    ('Telur & Sembako Wonokromo','makanan-tradisional','Lontong','Olahan khas pasar tradisional Surabaya.',12000,'pack',23,0,421,4.4,'/images/produk/lontong.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Sabun Cuci Piring 800 ml','Kebutuhan dapur dan kebersihan rumah.',19000,'pcs',93,30,266,4.5,'/images/produk/sabun-cuci-piring-800-ml.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Deterjen Bubuk 800 g','Kebutuhan dapur dan kebersihan rumah.',22000,'pack',35,0,330,4.6,'/images/produk/deterjen-bubuk-800-g.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Pembersih Lantai','Kebutuhan dapur dan kebersihan rumah.',18000,'pcs',107,0,178,4.8,'/images/produk/pembersih-lantai.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Tisu Dapur','Kebutuhan dapur dan kebersihan rumah.',18000,'pack',25,20,498,4.4,'/images/produk/tisu-dapur.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Kantong Kresek','Kebutuhan dapur dan kebersihan rumah.',12000,'pack',20,0,427,4.4,'/images/produk/kantong-kresek.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Aluminium Foil','Kebutuhan dapur dan kebersihan rumah.',20000,'pcs',28,0,249,4.8,'/images/produk/aluminium-foil.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Plastic Wrap','Kebutuhan dapur dan kebersihan rumah.',25000,'pcs',73,12,433,4.7,'/images/produk/plastic-wrap.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Spons Cuci Piring','Kebutuhan dapur dan kebersihan rumah.',8000,'pack',33,0,385,4.5,'/images/produk/spons-cuci-piring.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Sarung Tangan Karet','Kebutuhan dapur dan kebersihan rumah.',12000,'pcs',100,0,394,4.5,'/images/produk/sarung-tangan-karet.jpg'),
    ('Sembako Pasar Atom','rumah-tangga','Kantong Zip','Kebutuhan dapur dan kebersihan rumah.',15000,'pack',66,8,471,4.5,'/images/produk/kantong-zip.jpg')
  ) as t(store,cat,name,descr,price,unit,stock,disc,sold,rating,img) loop
    select id into v_store from public.stores where name=r.store limit 1;
    select id into v_prod from public.products where store_id=v_store and name=r.name limit 1;
    if v_prod is null then
      insert into public.products(store_id,category_id,name,description,price,unit,stock,discount_percent,sold_count,rating_avg) select v_store,c.id,r.name,r.descr,r.price,r.unit,r.stock,r.disc,r.sold,r.rating from public.categories c where c.slug=r.cat returning id into v_prod;
      insert into public.product_images(product_id,url,is_primary) values (v_prod,r.img,true);
    end if;
  end loop;
end $$;

-- HAPUS katalog ini (alternatif):
-- delete from public.stores where name in ('Lapak Bu Sri','Telur & Sembako Wonokromo','Ayam Segar Jagir','Ikan Segar Pabean','Daging Pucang Anom','Buah Segar Genteng','Sembako Pasar Atom','Bumbu Dapur Soponyono');