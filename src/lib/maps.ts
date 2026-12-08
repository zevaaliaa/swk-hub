// Peta, rute, ETA, dan geocoding. Aman dipakai di browser.
// Provider: Mapbox jika NEXT_PUBLIC_MAPBOX_TOKEN diisi. Jika tidak, OpenStreetMap + OSRM + Nominatim
// (gratis, tanpa kunci, hanya layak untuk pengembangan/demo; untuk produksi isi token Mapbox).

export type LatLng = { lat: number; lng: number };
export type LatLngTuple = [number, number];

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
export const mapProvider: "mapbox" | "osm" = TOKEN ? "mapbox" : "osm";
export const mapProviderLabel = mapProvider === "mapbox" ? "Mapbox" : "OpenStreetMap";

export const SURABAYA: LatLng = { lat: -7.2575, lng: 112.7521 };
const SBY_BOX = { south: -7.4, west: 112.55, north: -7.12, east: 112.9 };
export const inSurabaya = (p: LatLng) => p.lat >= SBY_BOX.south && p.lat <= SBY_BOX.north && p.lng >= SBY_BOX.west && p.lng <= SBY_BOX.east;

/** Radius layanan: harus sama dengan aturan di database (place_order & driver_accept_order). */
export const SERVICE_RADIUS_KM = 25;

export const isLatLng = (p: unknown): p is LatLng =>
  !!p && typeof (p as LatLng).lat === "number" && typeof (p as LatLng).lng === "number" &&
  Number.isFinite((p as LatLng).lat) && Number.isFinite((p as LatLng).lng);

export function tileConfig(): { url: string; options: { maxZoom: number; attribution: string; tileSize?: number; zoomOffset?: number } } {
  if (TOKEN) {
    return {
      url: `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/512/{z}/{x}/{y}@2x?access_token=${TOKEN}`,
      options: { maxZoom: 19, tileSize: 512, zoomOffset: -1, attribution: "&copy; Mapbox &copy; OpenStreetMap" }
    };
  }
  return { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", options: { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" } };
}

/** Jarak garis lurus (km), haversine. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const fmtKm = (km: number) => (km < 1 ? `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m` : `${km.toFixed(1).replace(".", ",")} km`);
export const fmtMin = (min: number) => (min < 1 ? "kurang dari 1 mnt" : min < 60 ? `${Math.round(min)} mnt` : `${Math.floor(min / 60)} jam ${Math.round(min % 60)} mnt`);
export const clockTime = (afterMin: number) =>
  new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(Date.now() + afterMin * 60000));
export const ago = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60 ? `${s} detik lalu` : s < 3600 ? `${Math.round(s / 60)} menit lalu` : `${Math.round(s / 3600)} jam lalu`;
};

// ---------------------------------------------------------------- Rute

export type Route = {
  coords: LatLngTuple[];            // [lat, lng]
  distanceKm: number;
  durationMin: number;
  /** estimate = garis lurus, kecepatan rata-rata tetap; bukan rute jalan sebenarnya. */
  source: "mapbox" | "osrm" | "estimate";
};

const AVG_KMH = 22; // kecepatan rata-rata motor di kota, hanya untuk estimasi cadangan

function estimateRoute(points: LatLng[]): Route {
  let km = 0;
  for (let i = 1; i < points.length; i++) km += distanceKm(points[i - 1], points[i]);
  return { coords: points.map((p) => [p.lat, p.lng] as LatLngTuple), distanceKm: km * 1.3, durationMin: ((km * 1.3) / AVG_KMH) * 60, source: "estimate" };
}

type DirResp = { routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] };

/** Rute jalan lewat semua titik berurutan. Jika layanan rute gagal, kembali ke estimasi garis lurus (ditandai source = "estimate"). */
export async function fetchRoute(points: LatLng[], signal?: AbortSignal): Promise<Route> {
  if (points.length < 2) return estimateRoute(points);
  const path = points.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(";");
  try {
    const url = TOKEN
      ? `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${path}?geometries=geojson&overview=full&access_token=${TOKEN}`
      : `https://router.project-osrm.org/route/v1/driving/${path}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as DirResp;
    const r = data.routes?.[0];
    if (!r) throw new Error("no_route");
    return {
      coords: r.geometry.coordinates.map(([lng, lat]) => [lat, lng] as LatLngTuple),
      distanceKm: r.distance / 1000, durationMin: r.duration / 60, source: TOKEN ? "mapbox" : "osrm"
    };
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    return estimateRoute(points);
  }
}

// ---------------------------------------------------------------- Geocoding

export type Place = { label: string; lat: number; lng: number };

export async function searchPlaces(query: string, near?: LatLng, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  try {
    if (TOKEN) {
      const prox = near ? `&proximity=${near.lng},${near.lat}` : "";
      const res = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json?access_token=${TOKEN}&country=id&language=id&limit=5${prox}`, { signal });
      if (!res.ok) return [];
      const d = (await res.json()) as { features?: { place_name: string; center: [number, number] }[] };
      return (d.features ?? []).map((f) => ({ label: f.place_name, lat: f.center[1], lng: f.center[0] }));
    }
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=id&accept-language=id&viewbox=${SBY_BOX.west},${SBY_BOX.north},${SBY_BOX.east},${SBY_BOX.south}&q=${encodeURIComponent(q)}`, { signal });
    if (!res.ok) return [];
    const d = (await res.json()) as { display_name: string; lat: string; lon: string }[];
    return d.map((x) => ({ label: x.display_name, lat: Number(x.lat), lng: Number(x.lon) })).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  } catch {
    return [];
  }
}

export async function reverseGeocode(p: LatLng, signal?: AbortSignal): Promise<string | null> {
  try {
    if (TOKEN) {
      const res = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${p.lng},${p.lat}.json?access_token=${TOKEN}&language=id&limit=1`, { signal });
      if (!res.ok) return null;
      const d = (await res.json()) as { features?: { place_name: string }[] };
      return d.features?.[0]?.place_name ?? null;
    }
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=id&lat=${p.lat}&lon=${p.lng}`, { signal });
    if (!res.ok) return null;
    const d = (await res.json()) as { display_name?: string };
    return d.display_name ?? null;
  } catch {
    return null;
  }
}

/** Tautan navigasi eksternal (aplikasi Google Maps di ponsel driver). */
export function navUrl(dest: LatLng, vehicle: string | null | undefined): string {
  const mode = vehicle === "sepeda" ? "bicycling" : vehicle === "mobil" ? "driving" : "two-wheeler";
  return `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}&travelmode=${mode}`;
}

export function geoErrorMessage(code: number | undefined, secure: boolean): string {
  if (!secure) return "Akses lokasi butuh koneksi aman (HTTPS atau localhost).";
  if (code === 1) return "Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser.";
  if (code === 2) return "Lokasi tidak tersedia. Pastikan GPS perangkat menyala.";
  if (code === 3) return "Sinyal GPS terlalu lama. Coba pindah ke area terbuka.";
  return "Tidak dapat membaca lokasi perangkat.";
}
