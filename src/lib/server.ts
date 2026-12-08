// Hanya dipakai di route handler (server). JANGAN impor dari komponen klien.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { cleanUrl } from "./supabase";

const url = cleanUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
const anon = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "").trim();
const service = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
const opts = { auth: { persistSession: false, autoRefreshToken: false } } as const;

/** Client atas nama pengguna (mengikuti RLS) dari header Authorization: Bearer <token>. */
export function userClient(token: string): SupabaseClient | null {
  if (!url || !anon) return null;
  return createClient(url, anon, { ...opts, global: { headers: { Authorization: `Bearer ${token}` } } });
}
/** Client service role: melewati RLS. Hanya untuk webhook & penulisan payment. */
export function serviceClient(): SupabaseClient | null {
  if (!url || !service) return null;
  return createClient(url, service, opts);
}

export function bearer(req: Request): string | null {
  const h = req.headers.get("authorization") ?? "";
  return h.toLowerCase().startsWith("bearer ") ? h.slice(7).trim() || null : null;
}

export const midtrans = () => {
  const serverKey = process.env.MIDTRANS_SERVER_KEY ?? "";
  const prod = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return {
    serverKey,
    configured: Boolean(serverKey && service),
    sandbox: !prod,
    snapUrl: prod ? "https://app.midtrans.com/snap/v1/transactions" : "https://app.sandbox.midtrans.com/snap/v1/transactions",
    apiBase: prod ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com",
    auth: "Basic " + Buffer.from(serverKey + ":").toString("base64")
  };
};
