"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Profile = { full_name: string; role: string } | null;
type Ctx = { user: User | null; profile: Profile; loading: boolean; signOut: () => Promise<void>; refreshProfile: () => Promise<void> };
const AuthCtx = createContext<Ctx>({ user: null, profile: null, loading: true, signOut: async () => {}, refreshProfile: async () => {} });
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Profil diambil terpisah (tidak di dalam callback auth) agar tidak deadlock.
  const refreshProfile = useCallback(async () => {
    if (!supabase || !user) { setProfile(null); return; }
    const read = () => supabase!.from("users").select("full_name,role").eq("id", user.id).maybeSingle<{ full_name: string; role: string }>();
    let { data } = await read();
    // Akun ada di Supabase Auth tetapi belum punya baris profil: buat otomatis (fungsi ensure_profile di 01-setup.sql).
    if (!data) { const r = await supabase.rpc("ensure_profile"); if (!r.error) ({ data } = await read()); }
    setProfile(data ?? null);
  }, [user]);
  useEffect(() => { refreshProfile(); }, [refreshProfile]);

  const signOut = async () => { await supabase?.auth.signOut(); };
  return <AuthCtx.Provider value={{ user, profile, loading, signOut, refreshProfile }}>{children}</AuthCtx.Provider>;
}
