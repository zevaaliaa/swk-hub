"use client";
import { supabase } from "./supabase";

/** POST JSON ke route handler internal dengan token sesi pengguna. */
export async function apiPost<T = Record<string, unknown>>(path: string, body: unknown): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const { data: s } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  const token = s.session?.access_token;
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body)
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  return { ok: res.ok, status: res.status, data };
}
