/**
 * Urutan sumber foto: (1) foto penjual / berkas lokal di public/images, (2) foto bertema dari internet (LoremFlickr, berdasarkan kata kunci),
 * (3) ikon netral. Matikan sumber internet dengan NEXT_PUBLIC_REMOTE_PHOTOS=off di .env.local.
 * Catatan: foto internet bersifat acak per kata kunci dan berlisensi Creative Commons (Flickr); untuk produksi pakai `npm run photos` (Pexels)
 * atau foto asli dari penjual.
 */
export const REMOTE = process.env.NEXT_PUBLIC_REMOTE_PHOTOS !== "off";

export const KEYS: [RegExp, string, string][] = [
  [/cabai|cabe|rawit/i, "cabai", "chili"], [/bawang/i, "bawang", "onion"], [/tomat/i, "tomat", "tomato"], [/wortel/i, "wortel", "carrot"],
  [/bayam|kangkung|sawi|sayur|kol|brokoli|buncis|timun|terong|labu|pare|kentang|jagung|pakcoy/i, "sayur", "vegetables"],
  [/ayam|bebek/i, "ayam", "chicken"], [/sapi|daging|kambing|iga|babat|tetelan/i, "daging", "beef"],
  [/udang|cumi|rajungan|kerang/i, "udang", "shrimp"], [/ikan|lele|bandeng|tongkol|nila|gurami|patin|kakap|bawal|kembung|teri/i, "ikan", "fish"],
  [/telur/i, "telur", "eggs"], [/beras|ketan/i, "beras", "rice"], [/pisang/i, "pisang", "banana"], [/jeruk/i, "jeruk", "orange"],
  [/apel|mangga|semangka|melon|anggur|buah|pepaya|nanas|alpukat/i, "buah", "fruit"],
  [/minyak/i, "minyak", "oil"], [/gula|garam|tepung|kecap|kacang/i, "gula", "sugar"], [/susu|mentega/i, "susu", "milk"], [/tahu/i, "tahu", "tofu"], [/tempe/i, "tempe", "tempeh"]
];
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

export const remotePhoto = (term: string, w: number, h: number, seed: string | number) =>
  `https://loremflickr.com/${w}/${h}/${term}?lock=${typeof seed === "number" ? seed : hash(seed)}`;

export function productSrcs(url: string | null, name: string, w = 480, h = 360): string[] {
  const k = KEYS.find(([r]) => r.test(name));
  const out: string[] = [];
  if (url) out.push(url);
  if (k) out.push(`/images/produk/${k[1]}.jpg`);
  if (REMOTE) out.push(remotePhoto(k ? k[2] : "vegetables", w, h, name));
  return Array.from(new Set(out));
}
