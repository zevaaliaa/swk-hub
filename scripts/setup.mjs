// Penyiap otomatis SWK-hub: mengisi .env.local, memasang database (01-setup.sql), dan (opsional) 120 produk contoh + foto.
// Jalankan:  npm run setup
// Mode tanpa tanya (untuk uji):  node scripts/setup.mjs --url=... --anon=... --db=postgresql://... --seed=y --reset=n
import { readFile, writeFile, access } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { spawnSync } from "node:child_process";
import pg from "pg";

const root = new URL("../", import.meta.url);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const rl = createInterface({ input: process.stdin, output: process.stdout });
const ask = async (q, def = "") => { const a = arg(q.key); if (a !== undefined) return a; const r = (await rl.question(q.text + (def ? ` [${def}] ` : " "))).trim(); return r || def; };
const yes = (s) => /^(y|ya|yes)$/i.test(s.trim());
const say = (s = "") => console.log(s);
const ok = (s) => console.log("  \x1b[32m✔\x1b[0m " + s);
const bad = (s) => console.log("  \x1b[31m✘\x1b[0m " + s);

say("\n=== SWK-hub: penyiapan otomatis ===\n");
say("Siapkan 3 hal dari dashboard Supabase (project Anda):");
say("  1) Project URL           : Settings > API  (https://xxxx.supabase.co)");
say("  2) anon public key       : Settings > API  (teks panjang awalan eyJ...)");
say("  3) Connection string URI : tombol Connect > Session pooler (postgresql://postgres.xxxx:[YOUR-PASSWORD]@...)");
say("     + password database yang Anda buat saat membuat project.\n");

// ---- 1. Kunci
const envPath = new URL(".env.local", root);
let env = ""; try { env = await readFile(envPath, "utf8"); } catch {}
const cur = (k) => env.match(new RegExp(`^${k}=(.*)$`, "m"))?.[1]?.trim() ?? "";
const url = (await ask({ key: "url", text: "Project URL:" }, cur("NEXT_PUBLIC_SUPABASE_URL"))).replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const anon = await ask({ key: "anon", text: "anon public key:" }, cur("NEXT_PUBLIC_SUPABASE_ANON_KEY"));
if (!/^https?:\/\//.test(url)) { bad("Project URL tidak valid (harus diawali https://)."); process.exit(1); }
if (anon.length < 30) { bad("anon key terlalu pendek. Salin utuh dari Settings > API."); process.exit(1); }
if (/^sb_secret_/.test(anon)) { bad("Itu kunci RAHASIA (sb_secret_). Pakai kunci publik: anon public (eyJ...) atau publishable (sb_publishable_...)."); process.exit(1); }
if (/service_role/.test(Buffer.from(anon.split(".")[1] ?? "", "base64url").toString())) { bad("Itu kunci service_role (rahasia). Pakai kunci 'anon public'."); process.exit(1); }

const setKey = (k, v) => { env = new RegExp(`^${k}=`, "m").test(env) ? env.replace(new RegExp(`^${k}=.*$`, "m"), `${k}=${v}`) : env + (env && !env.endsWith("\n") ? "\n" : "") + `${k}=${v}\n`; };
setKey("NEXT_PUBLIC_SUPABASE_URL", url); setKey("NEXT_PUBLIC_SUPABASE_ANON_KEY", anon);
await writeFile(envPath, env); ok(".env.local diisi.");

// ---- 2. Database
let conn = await ask({ key: "db", text: "\nConnection string (Enter untuk lewati dan pasang SQL manual):" });
if (!conn) { say("\nDilewati. Pasang manual: Supabase > SQL Editor > tempel isi supabase/01-setup.sql > Run."); say("Lalu: npm run dev, buka /setup.\n"); process.exit(0); }
if (conn.includes("[YOUR-PASSWORD]")) { const pw = await ask({ key: "pw", text: "Password database:" }); conn = conn.replace("[YOUR-PASSWORD]", encodeURIComponent(pw)); }
const local = /@(localhost|127\.0\.0\.1)/.test(conn);
const client = new pg.Client({ connectionString: conn, ssl: local ? false : { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
try { await client.connect(); ok("Terhubung ke database."); }
catch (e) {
  bad("Gagal terhubung: " + e.message);
  if (/ENOTFOUND|ETIMEDOUT|ENETUNREACH|EHOSTUNREACH/.test(e.message)) say("  Jaringan Anda mungkin tidak mendukung IPv6. Pakai 'Session pooler' (bukan Direct connection) dari tombol Connect.");
  if (/password|authentication/i.test(e.message)) say("  Password salah. Reset di Supabase > Settings > Database > Reset database password.");
  process.exit(1);
}
const sql = async (f) => readFile(new URL(`supabase/${f}`, root), "utf8");
const exists = (await client.query("select to_regclass('public.users') as t")).rows[0].t;
let doReset = false;
if (exists) {
  say("\nTabel SWK-hub sudah ada di database ini.");
  doReset = yes(await ask({ key: "reset", text: "Hapus semua data aplikasi dan pasang ulang dari nol? (y/N)" }, "n"));
  if (!doReset) { ok("Dipertahankan. Menjalankan pemeriksaan saja."); }
}
if (!exists || doReset) {
  try {
    if (doReset) { await client.query(await sql("00-reset.sql")); ok("Data lama dihapus."); }
    await client.query(await sql("01-setup.sql")); ok("Database dipasang (tabel, aturan keamanan, fungsi, kategori).");
  } catch (e) { bad("Gagal menjalankan 01-setup.sql: " + e.message + (e.position ? ` (posisi ${e.position})` : "")); await client.end(); process.exit(1); }
}
const seedNow = yes(await ask({ key: "seed", text: "Isi 120 produk contoh dari 8 toko pasar Surabaya? (Y/n)" }, "y"));
if (seedNow) { try { await client.query(await sql("02-produk-contoh.sql")); ok("Produk contoh dimasukkan."); } catch (e) { bad("Produk contoh gagal: " + e.message); } }
const demoNow = yes(await ask({ key: "demo", text: "Aktifkan mode simulasi pesanan (pembayaran dan pengantaran bisa disimulasikan tanpa toko/driver sungguhan)? (Y/n)" }, "y"));
if (demoNow) { try { await client.query(await sql("03-simulasi.sql")); ok("Mode simulasi aktif. Matikan nanti: update public.app_settings set value='off' where key='demo_mode';"); } catch (e) { bad("Mode simulasi gagal dipasang: " + e.message); } }
const h = (await client.query("select public.swk_health() as h")).rows[0].h;
ok(`Pemeriksaan: tabel=${h.schema}, trigger daftar=${h.trigger}, kategori=${h.categories}, produk=${h.products}`);
await client.end();

// ---- 3. Foto produk asli (opsional)
say("\nFoto produk: sayur dan buah utama sudah punya foto asli bawaan. Sisanya (bayam, cabai, ayam, ikan, dll) bisa diunduh sekarang.");
if (yes(await ask({ key: "photos", text: "Unduh foto produk lainnya sekarang? (Y/n)" }, "y"))) {
  const key = await ask({ key: "pexels", text: "Pexels API key (gratis di pexels.com/api, hasil lebih rapi). Enter = tanpa key (Wikimedia Commons):" });
  say("Mengunduh foto (sekitar 1-3 menit)...");
  spawnSync(process.execPath, ["scripts/fetch-photos.mjs"], { cwd: new URL(".", root).pathname, stdio: "inherit", env: { ...process.env, ...(key ? { PEXELS_API_KEY: key } : {}) } });
}

say("\n\x1b[32mSelesai.\x1b[0m Sekarang jalankan:  npm run dev   lalu buka http://localhost:3000/setup\n");
rl.close();
