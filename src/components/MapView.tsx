"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import type * as LeafletNS from "leaflet";
import "leaflet/dist/leaflet.css";
import { SURABAYA, tileConfig, type LatLng, type LatLngTuple } from "@/lib/maps";

export type MarkerKind = "store" | "customer" | "driver" | "pin";
export type MapMarker = { id: string; pos: LatLng; kind: MarkerKind; label?: string; stale?: boolean };

type Props = {
  markers: MapMarker[];
  route?: LatLngTuple[] | null;
  /** Peta menyesuaikan zoom ke semua titik setiap kali nilai ini berubah (bukan tiap marker bergerak). */
  fitKey?: string;
  /** Jika diisi: klik peta memilih titik, dan marker "pin" bisa diseret. */
  onPick?: (p: LatLng) => void;
  className?: string;
  ariaLabel?: string;
};

type L = typeof LeafletNS;
type Entry = { m: LeafletNS.Marker; kind: MarkerKind; stale: boolean; anim: number };
type Inst = { L: L; map: LeafletNS.Map; markers: Map<string, Entry>; line: LeafletNS.Polyline | null; casing: LeafletNS.Polyline | null };

// Isi SVG ikon (set Lucide), digambar sebagai marker supaya tidak memakai emoji atau gambar bawaan Leaflet.
const GLYPH = {
  store: '<path d="m15 11-1 9"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/><path d="m5 11 4-7"/><path d="m9 11 1 9"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  bike: '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3" fill="#fff"/>'
};
const svg = (inner: string, size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

function iconHtml(kind: MarkerKind, stale: boolean): string {
  if (kind === "store") return `<div class="swk-mk swk-mk-store">${svg(GLYPH.store, 18)}</div>`;
  if (kind === "customer") return `<div class="swk-mk swk-mk-customer">${svg(GLYPH.home, 18)}</div>`;
  if (kind === "driver") return `<div class="swk-mk swk-mk-driver ${stale ? "is-stale" : "is-live"}"><span class="swk-pulse"></span>${svg(GLYPH.bike, 22)}</div>`;
  return `<div class="swk-pin">${svg(GLYPH.pin, 40)}</div>`;
}
const SIZE: Record<MarkerKind, [number, number]> = { store: [38, 38], customer: [38, 38], driver: [46, 46], pin: [40, 40] };
const ANCHOR: Record<MarkerKind, [number, number]> = { store: [19, 19], customer: [19, 19], driver: [23, 23], pin: [20, 40] };

/** Geser marker halus dari posisi lama ke baru (antar-ping GPS) agar tidak melompat. */
function glide(L: L, e: Entry, to: LatLng) {
  const from = e.m.getLatLng();
  const d = from.distanceTo(L.latLng(to.lat, to.lng));
  cancelAnimationFrame(e.anim);
  if (d < 1) return;
  if (d > 2000) { e.m.setLatLng([to.lat, to.lng]); return; }
  const t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / 1200);
    const ease = k * (2 - k);
    e.m.setLatLng([from.lat + (to.lat - from.lat) * ease, from.lng + (to.lng - from.lng) * ease]);
    if (k < 1) e.anim = requestAnimationFrame(step);
  };
  e.anim = requestAnimationFrame(step);
}

export function MapView({ markers, route, fitKey, onPick, className = "h-72", ariaLabel = "Peta" }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const inst = useRef<Inst | null>(null);
  const [ready, setReady] = useState(false);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const markersRef = useRef(markers);
  markersRef.current = markers;
  const routeRef = useRef(route);
  routeRef.current = route;

  // Buat peta sekali (Leaflet butuh window, jadi dimuat dinamis di browser).
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const mod = await import("leaflet");
      const L = ((mod as unknown as { default?: L }).default ?? mod) as L;
      const node = el.current;
      if (disposed || !node) return;
      const map = L.map(node, { zoomControl: false, scrollWheelZoom: false }).setView([SURABAYA.lat, SURABAYA.lng], 12);
      const tc = tileConfig();
      L.tileLayer(tc.url, { ...tc.options, className: "swk-tiles" }).addTo(map);
      L.control.zoom({ position: "bottomright" }).addTo(map);
      map.attributionControl.setPrefix(false);
      // Scroll halaman tidak boleh tersangkut zoom peta: zoom roda aktif setelah peta diklik.
      map.on("click", (e: LeafletNS.LeafletMouseEvent) => {
        map.scrollWheelZoom.enable();
        onPickRef.current?.({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
      map.on("mouseout", () => map.scrollWheelZoom.disable());
      const ro = new ResizeObserver(() => map.invalidateSize());
      ro.observe(node);
      inst.current = { L, map, markers: new Map(), line: null, casing: null };
      setReady(true);
      cleanup = () => {
        ro.disconnect();
        inst.current?.markers.forEach((m) => cancelAnimationFrame(m.anim));
        map.remove();
        inst.current = null;
      };
    })();
    return () => { disposed = true; cleanup(); };
  }, []);

  // Sinkronkan marker.
  useEffect(() => {
    const s = inst.current;
    if (!s || !ready) return;
    const seen = new Set<string>();
    for (const mk of markers) {
      seen.add(mk.id);
      const cur = s.markers.get(mk.id);
      const stale = !!mk.stale;
      if (!cur || cur.kind !== mk.kind || cur.stale !== stale) {
        if (cur) { cancelAnimationFrame(cur.anim); cur.m.remove(); }
        const draggable = mk.kind === "pin" && !!onPickRef.current;
        const icon = s.L.divIcon({ className: "swk-icon", html: iconHtml(mk.kind, stale), iconSize: SIZE[mk.kind], iconAnchor: ANCHOR[mk.kind] });
        const m = s.L.marker([mk.pos.lat, mk.pos.lng], { icon, draggable, keyboard: false, zIndexOffset: mk.kind === "pin" ? 2000 : mk.kind === "driver" ? 1000 : 0 }).addTo(s.map);
        if (draggable) m.on("dragend", () => { const p = m.getLatLng(); onPickRef.current?.({ lat: p.lat, lng: p.lng }); });
        if (mk.label) m.bindTooltip(mk.label, { direction: "top", offset: [0, mk.kind === "pin" ? -38 : -20] });
        s.markers.set(mk.id, { m, kind: mk.kind, stale, anim: 0 });
      } else {
        if (mk.kind === "driver") glide(s.L, cur, mk.pos);
        else cur.m.setLatLng([mk.pos.lat, mk.pos.lng]);
        if (mk.label) cur.m.setTooltipContent(mk.label);
      }
    }
    s.markers.forEach((cur, id) => {
      if (!seen.has(id)) { cancelAnimationFrame(cur.anim); cur.m.remove(); s.markers.delete(id); }
    });
  }, [markers, ready]);

  // Garis rute.
  useEffect(() => {
    const s = inst.current;
    if (!s || !ready) return;
    s.line?.remove(); s.casing?.remove(); s.line = null; s.casing = null;
    if (route && route.length >= 2) {
      const base = { lineCap: "round", lineJoin: "round", interactive: false } as const;
      s.casing = s.L.polyline(route, { ...base, color: "#ffffff", weight: 10, opacity: 0.95 }).addTo(s.map);
      s.line = s.L.polyline(route, { ...base, color: "#14532D", weight: 5, opacity: 0.95 }).addTo(s.map);
    }
  }, [route, ready]);

  const fit = useCallback(() => {
    const s = inst.current;
    if (!s) return;
    const pts: LatLngTuple[] = markersRef.current.map((m) => [m.pos.lat, m.pos.lng]);
    const r = routeRef.current;
    if (r && r.length > 1) pts.push(...r);
    if (pts.length === 0) return;
    if (pts.length === 1) s.map.setView(pts[0], 16);
    else s.map.fitBounds(s.L.latLngBounds(pts), { padding: [56, 56], maxZoom: 17 });
  }, []);
  useEffect(() => { if (ready) fit(); }, [fitKey, ready, fit]);

  return (
    <div className={`swk-map relative isolate overflow-hidden rounded-2xl bg-brand-soft ${className}`}>
      <div ref={el} className="absolute inset-0" role="application" aria-label={ariaLabel} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-brand-deep/60"><span className="flex items-center gap-2"><Loader2 className="animate-spin" size={16} />Memuat peta...</span></p>}
      {ready && markers.length > 1 && (
        <button type="button" onClick={fit} aria-label="Tampilkan semua titik" title="Tampilkan semua titik"
          className="absolute right-3 top-3 z-[500] grid h-10 w-10 place-items-center rounded-full bg-white text-brand-dark shadow-md ring-1 ring-brand/15 hover:bg-cream">
          <LocateFixed size={18} />
        </button>
      )}
    </div>
  );
}
