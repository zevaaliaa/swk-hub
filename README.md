# SWK-hub ending

Pasar Rakyat, Belanja Lebih Dekat. Next.js 14 + TypeScript + Tailwind + Supabase (login, database, realtime) + Leaflet + Midtrans.

## Menjalankan

**Cara termudah (otomatis):**
```
npm install
npm run setup
npm run dev
```
`npm run setup` menanyakan 3 hal dari dashboard Supabase (Project URL, anon key, dan Connection string > *Session pooler* + password database), lalu mengisi `.env.local`, memasang seluruh database, dan mengisi 120 produk contoh. Aman diulang. Lalu buka http://localhost:3000/setup: bila semua hijau, daftar di `/register` dan login.

**Cara manual:** buka *Supabase > SQL Editor*, tempel seluruh isi `supabase/01-setup.sql`, Run. Isi `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`), hentikan lalu jalankan ulang `npm run dev`.
Agar login langsung bisa dipakai, matikan *Confirm email* di *Authentication > Providers > Email*.

Jadikan akun admin pertama: `update public.users set role='admin' where id=(select id from auth.users where email='EMAIL_ANDA');`

## Isi folder supabase/
| File | Fungsi |
|---|---|
| `01-setup.sql` | Seluruh database: 20+ tabel, RLS, kategori, fungsi checkout/driver/chat, storage, trigger pendaftaran, perbaikan login |
| `00-reset.sql` | Opsional. Menghapus semua tabel aplikasi untuk mengulang dari awal |
| `03-simulasi.sql` | Opsional, aman diulang. Mode simulasi: pembeli bisa menjalankan pesanannya sampai selesai tanpa toko/driver sungguhan |
| `02-produk-contoh.sql` | Opsional. 8 toko + 120 produk contoh (membuat akun penjual contoh sendiri, tidak perlu daftar dulu) |
| `tests/` | Skenario uji SQL (alur COD lengkap, serangan, driver sibuk) |

## Beranda (Home) - sedang dinonaktifkan
Menu Home dihapus dan alamat utama (`/`) langsung membuka **Semua Produk**. Kode beranda (`HomeSections.tsx`, `LandingHero.tsx`, `LandingSections.tsx`, `FeaturedVeg.tsx`, `PromoStrip.tsx`) masih ada di `src/components`, hanya tidak dipakai. **Mengembalikan Home:** isi `src/app/page.tsx` dengan
```tsx
import { Navbar } from "@/components/Navbar";
import { HomeSections } from "@/components/HomeSections";
import { Footer } from "@/components/Footer";
export const dynamic = "force-dynamic";
export default function Home() {
  return (<><Navbar /><main><HomeSections /></main><Footer /></>);
}
```
dan tambahkan `{ href: "/", label: "Home" },` di daftar `links` pada `src/components/Navbar.tsx`.

Deskripsi beranda yang dinonaktifkan:
Mengikuti desain referensi: hero besar dengan mangkuk sayur, kartu sayuran berfoto bundar yang bisa digeser (panah kiri/kanan) dengan teks pengantar, bagian pedagang dan driver dengan piring buah dan label diskon, banner promo ringkas, mockup ponsel, tentang Surabaya, dan ajakan belanja. Daftar produk lengkap sengaja TIDAK ada di beranda: ada di menu **Semua Produk** dan **Promo**.

## Halaman menu
Home, **Semua Produk** (`/products`, dengan filter), **Promo** (`/promo`, halaman sendiri: spanduk + hitung mundur, tiga diskon terbesar, baris geser per kategori), dan Tentang Kami. Tiap menu punya halaman dan penanda aktif sendiri.

## Mode simulasi pesanan (demo)
Di halaman detail pesanan muncul panel **Mode simulasi** dengan tombol "Jalankan sampai selesai". Dalam sekitar 12 detik pesanan berjalan: pembayaran berhasil (untuk metode online) lalu toko menerima, mencari driver, driver mengambil dan mengantar, sampai selesai dan lunas (COD tercatat dibayar tunai). Panel yang sama juga ada di halaman **pelacakan** (`/orders/.../track`): driver ikut bergerak di peta dan, saat selesai, muncul kartu "Pesanan selesai".
- Pasang sekali: jalankan `supabase/03-simulasi.sql` di SQL Editor (tidak menghapus data) atau lewat `npm run setup`.
- Hanya pembeli pemilik pesanan yang bisa menjalankannya, satu langkah per panggilan, dan hanya bila mode menyala.
- **Matikan sebelum dipakai pelanggan sungguhan:** `update public.app_settings set value = 'off' where key = 'demo_mode';` (panel otomatis hilang). Nyalakan lagi dengan `'on'`.

## Memperbarui project lama tanpa kehilangan data
Paket pembaruan hanya berisi file yang berubah. Tidak ada `.env.local`, `node_modules`, atau data database di dalamnya, jadi kunci Supabase dan data Anda aman. Salin dulu folder project sebagai cadangan, lalu timpa file, jalankan `supabase/03-simulasi.sql` sekali, dan `npm run dev` lagi.

## Fitur
Login/daftar, katalog + pencarian, keranjang tersimpan di database, checkout (COD + Midtrans), dashboard toko, dashboard driver (GPS, peta, rute), pelacakan realtime, chat, kode serah-terima. Rincian per tahap ada di riwayat proyek.

## Foto produk
- **Sudah termasuk (foto asli):** hero beranda, foto kedua, dan 19 produk sayur/buah (tomat, terong, kentang, jagung, kembang kol, bawang, jahe, pisang, jeruk, apel, mangga, semangka, melon, nanas, anggur, alpukat). Sumber: dataset Fruits-360 (lisensi MIT), kredit di `public/images/KREDIT-FOTO.txt`.
- **Sisanya** (bayam, kangkung, cabai, ayam, ikan, telur, dll) diunduh dengan satu perintah: `npm run photos`. Tanpa API key memakai Wikimedia Commons; dengan key Pexels (gratis, https://www.pexels.com/api/) hasilnya lebih rapi: `PEXELS_API_KEY=xxxx npm run photos` (PowerShell: `$env:PEXELS_API_KEY="xxxx"; npm run photos`). `npm run setup` juga menawarkan langkah ini. Berkas yang sudah ada tidak ditimpa. Bila muncul "Batas permintaan tercapai", itu pembatasan dari server foto (bukan error): tunggu 10-15 menit lalu jalankan lagi, atau pakai key Pexels yang lebih cepat. Produk dari penjual memakai foto unggahan penjual.
- Foto disimpan di `public/images`, jadi tidak bergantung internet saat situs berjalan.

## Yang sudah diuji dan yang belum
- Diuji dengan PostgreSQL 16 dan PostgREST sungguhan yang meniru Supabase (login palsu di depannya): pemasangan SQL (baru, ulang, reset), `npm run setup`, daftar, login, keranjang tersimpan per akun, checkout COD (ongkir dihitung server dari jarak), toko menerima dan menyiapkan pesanan, driver mengambil, GPS wajib dekat toko dan alamat, kode serah-terima, pesanan selesai dan tercatat lunas. Juga `tsc`, `next build`, dan menu navigasi (Promo vs Semua Produk). Skrip unduh foto diuji dengan server tiruan.
- **Belum diuji**: unduhan foto dari Wikimedia/Pexels yang asli (hanya diuji dengan server tiruan), Supabase asli milik Anda, Realtime/Storage asli, Midtrans, GPS ponsel asli, notifikasi. Bila ada error, buka `/setup` dan kirim hasilnya.
- Pembayaran online butuh `SUPABASE_SERVICE_ROLE_KEY` + `MIDTRANS_SERVER_KEY` (server saja, jangan dibagikan). Tanpa itu hanya COD.
- GPS di ponsel butuh HTTPS (deploy atau tunnel seperti ngrok).
- Bedanya dengan GoFood: belum ada penawaran otomatis ke driver terdekat dengan batas waktu, notifikasi push, atau pelacakan saat aplikasi ditutup. Driver melihat daftar pesanan yang tersedia lalu mengambilnya sendiri.
