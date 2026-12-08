export type OrderStatus =
  | "order_received" | "preparing" | "finding_driver" | "driver_assigned" | "driver_picking_up"
  | "on_the_way" | "arriving_soon" | "delivered" | "cancelled" | "rejected";
export type PaymentStatus = "pending" | "paid" | "failed" | "expired" | "refunded";
export type PaymentMethod = "qris" | "bank_transfer" | "ewallet" | "card" | "retail" | "cod";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  order_received: "Menunggu konfirmasi toko",
  preparing: "Pesanan sedang disiapkan",
  finding_driver: "Mencari driver",
  driver_assigned: "Driver menerima pesanan",
  driver_picking_up: "Driver menuju toko",
  on_the_way: "Pesanan diambil, driver menuju alamat Anda",
  arriving_soon: "Driver hampir sampai",
  delivered: "Pesanan sampai",
  cancelled: "Dibatalkan",
  rejected: "Ditolak toko"
};
export const FLOW: OrderStatus[] = ["order_received", "preparing", "finding_driver", "driver_assigned", "driver_picking_up", "on_the_way", "arriving_soon", "delivered"];

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  qris: "QRIS", bank_transfer: "Virtual Account Bank", ewallet: "E-Wallet", card: "Kartu Debit / Kredit", retail: "Alfamart / Indomaret", cod: "Bayar di Tempat (COD)"
};
export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  pending: "Menunggu pembayaran", paid: "Lunas", failed: "Gagal", expired: "Kedaluwarsa", refunded: "Dikembalikan"
};

/** Pesan galat dari fungsi database (RAISE EXCEPTION) -> teks untuk pengguna. */
const ERR: [string, string][] = [
  ["not_authenticated", "Silakan login terlebih dahulu."],
  ["store_unavailable", "Toko belum tersedia untuk pemesanan."],
  ["store_closed", "Toko sedang tutup."],
  ["cart_empty", "Keranjang untuk toko ini kosong."],
  ["address_required", "Pilih alamat pengiriman."],
  ["address_invalid", "Alamat pengiriman tidak valid."],
  ["cod_unavailable", "Toko ini tidak menerima COD."],
  ["voucher_invalid", "Kode voucher tidak ditemukan."],
  ["voucher_expired", "Voucher sudah kedaluwarsa."],
  ["voucher_min_order", "Belanja belum mencapai minimum voucher."],
  ["voucher_quota", "Kuota voucher sudah habis."],
  ["voucher_used", "Voucher ini sudah pernah Anda pakai."],
  ["cannot_cancel", "Pesanan tidak bisa dibatalkan lagi."],
  ["already_paid", "Pesanan sudah dibayar dan tidak bisa dibatalkan sendiri. Hubungi bantuan."],
  ["order_not_found", "Pesanan tidak ditemukan."],
  ["payment_pending", "Pembayaran belum lunas. Tunggu pembayaran sebelum menerima pesanan."],
  ["invalid_transition", "Status pesanan sudah berubah. Muat ulang halaman."],
  ["role_not_allowed", "Akun ini tidak dapat mendaftarkan toko."],
  ["store_exists", "Anda sudah memiliki toko."],
  ["invalid_name", "Nama toko harus 3-80 karakter."],
  ["invalid_address", "Alamat toko minimal 8 karakter."],
  // Tahap 4: peta, driver, chat
  ["address_no_pin", "Tandai titik alamat di peta dulu agar driver bisa menemukan lokasi Anda."],
  ["store_no_location", "Lokasi toko belum ditandai penjual di peta, jadi pesanan belum bisa diantar."],
  ["out_of_service_area", "Alamat di luar jangkauan antar (maksimal 25 km dari toko)."],
  ["driver_not_registered", "Akun ini belum terdaftar sebagai driver."],
  ["driver_not_verified", "Akun driver belum diverifikasi admin."],
  ["driver_exists", "Anda sudah terdaftar sebagai driver."],
  ["driver_offline", "Anda sedang offline. Aktifkan status online dulu."],
  ["driver_busy", "Selesaikan pengantaran yang sedang berjalan dulu."],
  ["gps_stale", "Sinyal GPS belum masuk. Pastikan izin lokasi aktif lalu tunggu beberapa detik."],
  ["order_taken", "Pesanan sudah diambil driver lain."],
  ["too_far_pickup", "Toko terlalu jauh dari posisi Anda (maksimal 10 km)."],
  ["too_far_store", "Anda masih terlalu jauh dari toko (maksimal 1 km)."],
  ["too_far_customer", "Anda masih terlalu jauh dari lokasi pelanggan (maksimal 1 km)."],
  ["code_required", "Masukkan kode serah-terima dari pelanggan."],
  ["code_locked", "Kode terkunci karena salah 5 kali. Hubungi bantuan SWK-hub."],
  ["cannot_release", "Pesanan tidak bisa dilepas setelah barang diambil."],
  ["invalid_vehicle", "Pilih jenis kendaraan."],
  ["invalid_plate", "Format plat nomor tidak valid, contoh: L 1234 AB."],
  ["invalid_license", "Nomor SIM harus 8-16 digit angka."],
  ["invalid_location", "Lokasi tidak valid."],
  ["chat_forbidden", "Anda tidak punya akses ke chat ini."],
  ["chat_closed", "Chat sudah ditutup untuk pesanan ini."],
  ["message_empty", "Pesan masih kosong."],
  ["message_too_long", "Pesan maksimal 500 karakter."],
  ["rate_limited", "Terlalu banyak pesan. Tunggu sebentar."]
];
export function friendlyError(message: string | undefined | null): string {
  const m = message ?? "";
  const hit = ERR.find(([k]) => m.includes(k));
  const detail = m.match(/(?:out_of_stock|product_unavailable):\s*(.+)$/);
  if (m.includes("out_of_stock")) return `Stok tidak cukup${detail ? `: ${detail[1]}` : ""}. Kurangi jumlah di keranjang.`;
  if (m.includes("product_unavailable")) return `Produk tidak tersedia${detail ? `: ${detail[1]}` : ""}. Hapus dari keranjang.`;
  return hit ? hit[1] : "Terjadi kesalahan. Coba lagi.";
}

export const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(iso));

/** Status saat driver sudah memegang pesanan (pelacakan langsung aktif). */
export const DRIVER_ACTIVE: OrderStatus[] = ["driver_assigned", "driver_picking_up", "on_the_way", "arriving_soon"];
/** Status yang layak dibuka di halaman lacak. */
export const TRACKABLE: OrderStatus[] = ["finding_driver", ...DRIVER_ACTIVE, "delivered"];
