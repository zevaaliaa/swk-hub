"use client";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Crosshair, Loader2, MapPin, Search } from "lucide-react";
import { MapView } from "./MapView";
import { geoErrorMessage, inSurabaya, mapProvider, reverseGeocode, searchPlaces, SURABAYA, type LatLng, type Place } from "@/lib/maps";

type Props = {
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  /** Dipanggil saat nama jalan hasil pencarian/pin tersedia, untuk mengisi kolom alamat. */
  onAddress?: (label: string) => void;
  /** Titik acuan pencarian dan posisi awal peta (mis. lokasi toko). */
  near?: LatLng | null;
  height?: string;
};

export function LocationPicker({ value, onChange, onAddress, near, height = "h-72" }: Props) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [fitKey, setFitKey] = useState("start");
  const [resolving, setResolving] = useState(false);
  const lastRev = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Nama jalan untuk titik terpilih (ditunda agar tidak membanjiri layanan saat pin diseret).
  const resolveAddress = (p: LatLng) => {
    if (!onAddress) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      lastRev.current?.abort();
      const ac = new AbortController();
      lastRev.current = ac;
      setResolving(true);
      const label = await reverseGeocode(p, ac.signal);
      if (!ac.signal.aborted) { setResolving(false); if (label) onAddress(label); }
    }, 700);
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); lastRev.current?.abort(); }, []);

  const pick = (p: LatLng, refit = false) => {
    onChange(p);
    setMsg(null);
    if (refit) setFitKey(`pick-${Date.now()}`);
    resolveAddress(p);
  };

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim().length < 3) return setMsg("Ketik minimal 3 huruf nama jalan, pasar, atau tempat.");
    setSearching(true); setMsg(null);
    const r = await searchPlaces(q, near ?? value ?? SURABAYA);
    setSearching(false);
    setResults(r);
    if (r.length === 0) setMsg("Tempat tidak ditemukan. Coba kata lain, atau tandai langsung di peta.");
  };

  const useMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return setMsg("Perangkat ini tidak mendukung lokasi.");
    setLocating(true); setMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLocating(false); pick({ lat: pos.coords.latitude, lng: pos.coords.longitude }, true); },
      (err) => { setLocating(false); setMsg(geoErrorMessage(err.code, window.isSecureContext)); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  };

  const markers = value ? [{ id: "pin", pos: value, kind: "pin" as const, label: "Titik pengantaran" }] : near ? [{ id: "ref", pos: near, kind: "store" as const, label: "Toko" }] : [];

  return (
    <div className="space-y-3">
      <form onSubmit={search} className="flex gap-2" role="search">
        <label className="sr-only" htmlFor="loc-q">Cari lokasi</label>
        <input id="loc-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari jalan, pasar, atau tempat di Surabaya" maxLength={120}
          className="min-w-0 flex-1 rounded-xl border border-brand/20 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
        <button disabled={searching} className="flex items-center gap-1.5 rounded-xl bg-brand-dark px-4 text-sm font-bold text-white disabled:opacity-60">
          {searching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}Cari
        </button>
        <button type="button" onClick={useMyLocation} disabled={locating} className="flex items-center gap-1.5 rounded-xl border border-brand/30 px-3 text-sm font-semibold hover:bg-brand-soft disabled:opacity-60" aria-label="Gunakan lokasi saya">
          {locating ? <Loader2 size={15} className="animate-spin" /> : <Crosshair size={15} />}<span className="hidden sm:inline">Lokasi saya</span>
        </button>
      </form>

      {results && results.length > 0 && (
        <ul className="max-h-40 divide-y divide-brand/10 overflow-y-auto rounded-xl bg-white ring-1 ring-brand/15">
          {results.map((r, i) => (
            <li key={i}>
              <button type="button" onClick={() => { pick({ lat: r.lat, lng: r.lng }, true); setResults(null); }} className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-brand-soft">
                <MapPin size={15} className="mt-0.5 shrink-0 text-brand" /><span>{r.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {msg && <p role="alert" className="flex items-start gap-2 rounded-xl bg-cream p-3 text-sm"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-promo" />{msg}</p>}

      <MapView className={height} markers={markers} fitKey={fitKey} onPick={(p) => pick(p)} ariaLabel="Peta untuk menandai lokasi. Klik atau seret pin." />

      <p className="text-xs text-brand-deep/70">
        {value ? <>Titik terpilih: {value.lat.toFixed(5)}, {value.lng.toFixed(5)}{resolving ? " (mencari nama jalan...)" : ""}. Klik peta atau seret pin untuk memindahkan.</> : "Klik peta, cari tempat, atau pakai lokasi Anda untuk menandai titik."}
        {value && !inSurabaya(value) && <span className="mt-1 block font-semibold text-promo-dark">Titik ini di luar Kota Surabaya. Pengantaran hanya dalam 25 km dari toko.</span>}
        <span className="mt-1 block text-brand-deep/50">Peta: {mapProvider === "mapbox" ? "Mapbox" : "OpenStreetMap (mode pengembangan, tanpa kunci)"}.</span>
      </p>
    </div>
  );
}
