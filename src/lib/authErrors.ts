/** Terjemahkan error Supabase Auth ke pesan yang jelas untuk pengguna. */
export function authMessage(err: { message?: string; status?: number; name?: string } | null | undefined, mode: "login" | "register"): string {
  const m = (err?.message ?? "").toLowerCase();
  if (!err) return "";
  if (m.includes("failed to fetch") || m.includes("networkerror") || m.includes("load failed") || err.name === "AuthRetryableFetchError")
    return "Tidak bisa terhubung ke Supabase. Periksa NEXT_PUBLIC_SUPABASE_URL di .env.local, koneksi internet, lalu restart npm run dev. Buka /setup untuk diagnosis.";
  if (m.includes("invalid api key") || m.includes("invalid jwt") || m.includes("apikey"))
    return "Kunci Supabase (anon key) salah. Salin ulang dari Supabase > Settings > API ke .env.local, lalu restart npm run dev.";
  if (m.includes("email not confirmed")) return "Email belum dikonfirmasi. Cek kotak masuk Anda, atau matikan 'Confirm email' di Supabase > Authentication > Providers > Email.";
  if (m.includes("rate limit") || err.status === 429) return "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.";
  if (mode === "login") return m.includes("invalid login") || m.includes("invalid credentials") ? "Email atau password salah." : "Login gagal: " + (err.message ?? "coba lagi.");
  if (m.includes("already registered") || m.includes("already been registered")) return "Email sudah terdaftar. Silakan login.";
  if (m.includes("password")) return "Password ditolak server: " + (err.message ?? "terlalu lemah.");
  if (m.includes("database error saving new user")) return "Database belum siap (tabel/trigger belum dibuat). Jalankan supabase/01-setup.sql, lalu buka /setup.";
  return "Pendaftaran gagal: " + (err.message ?? "coba lagi.");
}
