import { supabase } from "./supabase";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** Unggah gambar ke bucket publik `products` pada folder toko sendiri. Mengembalikan { url } atau { error }. */
export async function uploadImage(storeId: string, file: File): Promise<{ url?: string; error?: string }> {
  if (!supabase) return { error: "Database belum terhubung." };
  const ext = TYPES[file.type];
  if (!ext) return { error: "Format harus JPG, PNG, atau WebP." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "Ukuran gambar maksimal 2 MB." };
  const path = `${storeId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("products").upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) return { error: "Gagal mengunggah gambar. Pastikan migration Tahap 3 sudah dijalankan." };
  return { url: supabase.storage.from("products").getPublicUrl(path).data.publicUrl };
}

/** Hapus file storage dari URL publiknya (best effort). */
export async function removeImageByUrl(url: string) {
  if (!supabase) return;
  const marker = "/object/public/products/";
  const i = url.indexOf(marker);
  if (i < 0) return;
  await supabase.storage.from("products").remove([decodeURIComponent(url.slice(i + marker.length))]);
}
