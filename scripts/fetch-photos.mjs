// Unduh foto produk ke public/images/produk/<nama>.jpg. Berkas yang sudah ada DILEWATI (foto yang sudah ada tidak ditimpa).
//
//   npm run photos                      -> tanpa API key: foto berlisensi bebas dari Wikimedia Commons (lambat tapi gratis)
//   PEXELS_API_KEY=xxxx npm run photos  -> foto lebih rapi dan jauh lebih cepat dari Pexels (daftar gratis: https://www.pexels.com/api/)
//     PowerShell:  $env:PEXELS_API_KEY="xxxx"; npm run photos
//
// Server foto membatasi permintaan yang terlalu cepat (HTTP 429). Skrip ini menunggu lalu mencoba lagi sendiri.
// Bila tetap dibatasi, tunggu 10-15 menit lalu jalankan lagi: yang sudah diunduh dilewati.
// Ingin mengganti satu foto? Hapus berkasnya di public/images/produk lalu jalankan lagi.
// Kredit/atribusi ditulis ke public/images/KREDIT-FOTO-<waktu>.txt (wajib dipertahankan untuk foto Commons berlisensi CC BY / CC BY-SA).
import { mkdir, writeFile, readFile, access } from "node:fs/promises";

const KEY = (process.env.PEXELS_API_KEY ?? "").trim();
const PEXELS = process.env.PEXELS_API_BASE ?? "https://api.pexels.com/v1/search";
const COMMONS = process.env.COMMONS_API_BASE ?? "https://commons.wikimedia.org/w/api.php";
const DELAY = Number(process.env.PHOTO_DELAY_MS ?? (KEY ? 400 : 2500));   // jeda antar produk (ms)
const BACKOFF = Number(process.env.PHOTO_BACKOFF_MS ?? 30000);            // jeda dasar saat dibatasi server (ms)
const CONTACT = process.env.PHOTO_CONTACT ?? "swk-hub-student-project";    // Wikimedia meminta User-Agent yang jelas
const UA = `SWK-hub-photo-fetcher/1.1 (student project; contact: ${CONTACT}) node-fetch`;
const root = new URL("../", import.meta.url);
const catalog = JSON.parse(await readFile(new URL("src/data/catalog.json", root), "utf8"));
const jobs = catalog.products.map((p) => ({ file: new URL("public" + p.img, root), rel: "public" + p.img, q: p.q, name: p.name }));

const exists = (f) => access(f).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (h = "") => h.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
console.log(`Sumber foto: ${KEY ? "Pexels" : "Wikimedia Commons (tanpa API key)"}\n`);

/** fetch yang menunggu dan mengulang saat server membatasi (429/503). Mengembalikan null bila tetap dibatasi. */
async function polite(url, opts = {}) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url, { ...opts, headers: { "User-Agent": UA, ...(opts.headers ?? {}) } });
    if (res.status !== 429 && res.status !== 503) return res;
    const ra = Number(res.headers.get("retry-after"));
    const wait = Math.min(Number.isFinite(ra) && ra > 0 ? ra * 1000 : BACKOFF * attempt, 180000);
    console.warn(`  Server meminta jeda (${res.status}). Menunggu ${Math.round(wait / 1000)} detik lalu mencoba lagi (${attempt}/5)...`);
    await sleep(wait);
  }
  return null;
}

async function viaPexels(q) {
  const r = await polite(`${PEXELS}?query=${encodeURIComponent(q)}&per_page=1&orientation=square`, { headers: { Authorization: KEY } });
  if (!r) return { limit: true };
  if (r.status === 401 || r.status === 403) throw new Error("API key Pexels ditolak. Periksa kembali key Anda.");
  const p = (await r.json()).photos?.[0];
  return p ? { url: p.src.medium, credit: `${p.photographer} - ${p.url} (Pexels License)` } : null;
}

const BAD_TITLE = /diagram|map\b|logo|icon|drawing|illustration|painting|sketch|stamp|poster|flag|chart|cartoon|clipart|vector|label|packag|recipe|disease|seed|flower|tree|field|farm|harvest/i;
const OK_LICENSE = /^(cc0|public domain|pd|cc[ -]by(?!.*(nc|nd))|cc[ -]by-sa(?!.*(nc|nd)))/i;
async function viaCommons(q) {
  const u = new URL(COMMONS);
  // 960 = salah satu ukuran thumbnail standar Wikimedia (ukuran lain sering ditolak dengan 429)
  Object.entries({ action: "query", format: "json", origin: "*", generator: "search", gsrnamespace: "6", gsrlimit: "15", gsrsearch: `${q} filetype:bitmap`, prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "960" }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await polite(u);
  if (!r) return { limit: true };
  const pages = Object.values((await r.json()).query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  for (const pg of pages) {
    const ii = pg.imageinfo?.[0];
    if (!ii || ii.mime !== "image/jpeg" || !ii.thumburl) continue;
    if (ii.width < 800 || ii.height < 600 || BAD_TITLE.test(pg.title)) continue;
    const m = ii.extmetadata ?? {}; const lic = strip(m.LicenseShortName?.value);
    if (!OK_LICENSE.test(lic)) continue;
    return { url: ii.thumburl, credit: `${strip(m.Artist?.value) || "Penulis tidak dicantumkan"} - ${ii.descriptionurl} (${lic})` };
  }
  return null;
}

const credits = []; let ok = 0, skip = 0, miss = 0, fail = 0, limited = false, n = 0;
for (const j of jobs) {
  n++;
  if (await exists(j.file)) { skip++; continue; }
  try {
    const found = await (KEY ? viaPexels(j.q) : viaCommons(j.q));
    if (found?.limit) { limited = true; break; }
    if (!found) { console.warn(`[${n}/${jobs.length}] Tidak ada foto yang cocok: ${j.name}`); miss++; await sleep(DELAY); continue; }
    const res = await polite(found.url);
    if (!res) { limited = true; break; }
    if (!res.ok) throw new Error("unduh gagal " + res.status);
    const img = Buffer.from(await res.arrayBuffer());
    if (img.length < 2000) throw new Error("berkas terlalu kecil");
    await mkdir(new URL(".", j.file), { recursive: true });
    await writeFile(j.file, img);
    credits.push(`${j.rel}: ${found.credit}`);
    ok++; console.log(`[${n}/${jobs.length}] OK  ${j.name}`);
    await sleep(DELAY);
  } catch (e) {
    if (/API key/.test(e.message)) { console.error(e.message); process.exit(1); }
    console.warn(`[${n}/${jobs.length}] Gagal ${j.name} - ${e.message}`); fail++;
  }
}
if (credits.length) await writeFile(new URL(`public/images/KREDIT-FOTO-${Date.now()}.txt`, root), credits.join("\n") + "\n");
console.log(`\nSelesai: ${ok} diunduh, ${skip} sudah ada (dilewati), ${miss} tanpa hasil, ${fail} gagal.`);
if (limited) console.log("\nServer foto masih membatasi permintaan. Tunggu 10-15 menit lalu jalankan `npm run photos` lagi (yang sudah diunduh dilewati).\nLebih cepat dan andal: pakai API key Pexels gratis (pexels.com/api).");
else if (miss + fail > 0) console.log("Produk tanpa foto tetap tampil dengan ikon berwarna. Jalankan lagi nanti, atau pakai API key Pexels untuk hasil lebih lengkap.");
