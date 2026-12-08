"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BadgeCheck, CalendarClock, CircleDashed, Loader2, Lock, MapPin, NotebookPen, Package, Plus, Store, TicketPercent, Zap } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { apiPost } from "@/lib/api";
import { rupiah } from "@/lib/format";
import { METHOD_LABEL, friendlyError, type PaymentMethod } from "@/lib/orders";
import { ConfirmModal } from "./ConfirmModal";
import { LocationPicker } from "./LocationPicker";
import { MapView } from "./MapView";
import { PaymentMethods } from "./PaymentMethods";
import { Stepper } from "./Stepper";
import { fmtKm, type LatLng } from "@/lib/maps";

type Address = { id: string; label: string; recipient: string; phone: string; full_address: string; is_default: boolean; lat: number | null; lng: number | null };
type Quote = {
  store_name: string; cod_enabled: boolean; subtotal: number; shipping_fee: number; discount: number; total: number;
  voucher_id: string | null; voucher_error: string | null;
  distance_km: number | null; store_located: boolean; address_pinned: boolean; out_of_area: boolean;
  items: { product_id: string; name: string; unit: string; unit_price: number; quantity: number; note: string | null }[];
};
const card = "rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_1px_2px_rgba(23,37,29,0.04)] sm:p-6";
const input = "mt-1 w-full rounded-xl border border-brand/20 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export function CheckoutClient({ storeId }: { storeId: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const { user, loading: authLoading } = useAuth();
  const { lines, loading: cartLoading, refresh } = useCart();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addrId, setAddrId] = useState<string>("");
  const [showNew, setShowNew] = useState(false);
  const [newAddr, setNewAddr] = useState({ label: "Rumah", recipient: "", phone: "", full_address: "" });
  const [newPin, setNewPin] = useState<LatLng | null>(null);
  const [pinEditId, setPinEditId] = useState<string | null>(null);
  const [editPin, setEditPin] = useState<LatLng | null>(null);
  const autoAddr = useRef("");
  const [savingAddr, setSavingAddr] = useState(false);

  const [code, setCode] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cod");
  const [slot, setSlot] = useState<"asap" | "later">("asap");
  const [note, setNote] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteErr, setQuoteErr] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [sandbox, setSandbox] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    fetch("/api/payments/status").then((r) => r.json()).then((d: { online: boolean; sandbox: boolean }) => { setOnline(d.online); setSandbox(d.sandbox); }).catch(() => setOnline(false));
  }, []);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase.from("delivery_addresses").select("id,label,recipient,phone,full_address,is_default,lat,lng").order("is_default", { ascending: false }).returns<Address[]>()
      .then(({ data }) => { setAddresses(data ?? []); if (data?.[0]) setAddrId((cur) => cur || data[0].id); else setShowNew(true); });
  }, [user]);

  const storeLines = lines.filter((l) => l.products?.stores?.id === storeId);
  const cartKey = storeLines.map((l) => `${l.id}:${l.quantity}`).join(",");

  const loadQuote = useCallback(async () => {
    if (!supabase || !user || !storeId || !cartKey) { setQuote(null); return; }
    setQuoting(true);
    const { data, error } = await supabase.rpc("checkout_quote", { p_store: storeId, p_address: addrId || null, p_code: appliedCode || null });
    setQuoting(false);
    if (error) { setQuote(null); setQuoteErr(friendlyError(error.message)); return; }
    setQuoteErr(null);
    setQuote(data as Quote);
  }, [user, storeId, addrId, appliedCode, cartKey]);
  useEffect(() => { loadQuote(); }, [loadQuote]);

  useEffect(() => { if (quote && method === "cod" && !quote.cod_enabled) setMethod(online ? "qris" : "cod"); }, [quote, method, online]);

  const saveAddress = async () => {
    if (!supabase || !user) return;
    const a = { ...newAddr, label: newAddr.label.trim(), recipient: newAddr.recipient.trim(), phone: newAddr.phone.trim(), full_address: newAddr.full_address.trim() };
    if (a.recipient.length < 2) return toast("err", "Nama penerima wajib diisi.");
    if (!/^[0-9+]{8,16}$/.test(a.phone)) return toast("err", "Nomor HP tidak valid (8-16 digit).");
    if (a.full_address.length < 10) return toast("err", "Alamat lengkap minimal 10 karakter.");
    if (!newPin) return toast("err", "Tandai titik alamat di peta agar driver bisa menemukan Anda.");
    setSavingAddr(true);
    const { data, error } = await supabase.from("delivery_addresses")
      .insert({ customer_id: user.id, label: a.label || "Alamat", recipient: a.recipient, phone: a.phone, full_address: a.full_address, is_default: addresses.length === 0, lat: newPin.lat, lng: newPin.lng })
      .select("id,label,recipient,phone,full_address,is_default,lat,lng").single<Address>();
    setSavingAddr(false);
    if (error || !data) return toast("err", "Gagal menyimpan alamat.");
    setAddresses((v) => [...v, data]); setAddrId(data.id); setShowNew(false);
    setNewAddr({ label: "Rumah", recipient: "", phone: "", full_address: "" }); setNewPin(null); autoAddr.current = "";
    toast("ok", "Alamat disimpan.");
  };

  const savePin = async (a: Address) => {
    if (!supabase || !editPin) return toast("err", "Tandai titik di peta dulu.");
    const { error } = await supabase.from("delivery_addresses").update({ lat: editPin.lat, lng: editPin.lng }).eq("id", a.id);
    if (error) return toast("err", "Gagal menyimpan titik peta.");
    setAddresses((v) => v.map((x) => (x.id === a.id ? { ...x, lat: editPin.lat, lng: editPin.lng } : x)));
    setPinEditId(null); setEditPin(null); toast("ok", "Titik alamat disimpan."); loadQuote();
  };

  const applyVoucher = () => setAppliedCode(code.trim());

  const place = async () => {
    if (!supabase || !storeId) return;
    setPlacing(true);
    const { data, error } = await supabase.rpc("place_order", { p_store: storeId, p_address: addrId, p_method: method, p_code: appliedCode || null, p_note: ([slot === "later" ? "[Jadwal: antar saat toko siap, hubungi pelanggan]" : "", note.trim()].filter(Boolean).join(" ") || null) });
    if (error) { setPlacing(false); setConfirm(false); toast("err", friendlyError(error.message)); loadQuote(); return; }
    const r = data as { order_id: string };
    await refresh();
    if (method === "cod") { router.push(`/orders/${r.order_id}`); return; }
    const pay = await apiPost<{ redirect_url?: string }>("/api/payments/midtrans/charge", { orderId: r.order_id });
    if (pay.ok && pay.data.redirect_url) { window.location.href = pay.data.redirect_url; return; }
    toast("err", "Pesanan dibuat, tetapi halaman pembayaran belum bisa dibuka. Coba bayar lagi dari halaman pesanan.");
    router.push(`/orders/${r.order_id}`);
  };

  if (authLoading || (user && cartLoading && lines.length === 0)) return <p className="mt-10 flex items-center gap-2 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat...</p>;
  if (!user) return (
    <div className="mt-10 rounded-2xl bg-cream/60 p-10 text-center">
      <p className="font-semibold">Login untuk melanjutkan checkout.</p>
      <Link href={`/login?next=${encodeURIComponent(storeId ? `/checkout?store=${storeId}` : "/cart")}`} className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white">Login</Link>
    </div>
  );
  if (!storeId || storeLines.length === 0) return (
    <div className="mt-10 rounded-2xl bg-cream/60 p-10 text-center">
      <p className="font-semibold">Tidak ada item untuk di-checkout.</p>
      <p className="mt-1 text-sm text-brand-deep/70">Checkout dilakukan per toko. Pilih toko dari keranjang Anda.</p>
      <Link href="/cart" className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white">Ke keranjang</Link>
    </div>
  );

  const codOff = quote ? !quote.cod_enabled : false;
  const isOff = (k: PaymentMethod) => (k === "cod" ? codOff : !online);
  const blocker = quote && !quote.store_located ? "Lokasi toko belum ditandai penjual di peta, jadi belum bisa diantar."
    : quote && addrId && !quote.address_pinned ? "Tandai titik alamat di peta dulu."
    : quote?.out_of_area ? "Alamat di luar jangkauan antar (maksimal 25 km dari toko)." : null;
  const canPlace = !!quote && !!addrId && !blocker && !quoting && !placing && !isOff(method);
  const chosen = addresses.find((a) => a.id === addrId);
  const chosenPin = chosen && chosen.lat != null && chosen.lng != null ? { lat: chosen.lat, lng: chosen.lng } : null;

  return (
    <div className="mt-6">
      <Stepper current={2} />
      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          <section className={card}>
            <h2 className="flex items-center gap-2 text-base font-extrabold"><Package size={18} className="text-brand" />Pesanan dari {quote?.store_name ?? "toko"}</h2>
            {quoteErr && <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{quoteErr} <Link href="/cart" className="font-semibold underline">Ke keranjang</Link></p>}
            <ul className="mt-3 divide-y divide-black/[0.06]">
              {(quote?.items ?? []).map((i) => (
                <li key={i.product_id} className="flex justify-between gap-3 py-3 text-sm">
                  <div><p className="font-semibold">{i.name}</p><p className="text-xs text-brand-deep/60">{i.quantity} x {rupiah(i.unit_price)} / {i.unit}</p>{i.note && <p className="mt-1 text-xs italic text-brand-deep/55">Catatan: {i.note}</p>}</div>
                  <p className="font-bold">{rupiah(i.unit_price * i.quantity)}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className={card}>
            <h2 className="flex items-center gap-2 text-base font-extrabold"><MapPin size={18} className="text-brand" />Informasi penerima &amp; alamat</h2>
            <div className="mt-4 space-y-2.5">
              {addresses.map((a) => (
                <label key={a.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${addrId === a.id ? "border-brand bg-brand-soft/60 shadow-[0_0_0_1px_#22A06B]" : "border-black/10 bg-white hover:border-brand/50"}`}>
                  <input type="radio" name="addr" checked={addrId === a.id} onChange={() => setAddrId(a.id)} className="mt-1 accent-[#22A06B]" />
                  <span className="text-sm"><b>{a.label}</b> &middot; {a.recipient} ({a.phone})<br /><span className="text-brand-deep/70">{a.full_address}</span>
                    <br />{a.lat != null ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-dark"><MapPin size={12} />Titik peta tersimpan</span>
                      : <span className="text-xs font-semibold text-promo-dark">Belum ada titik peta. <button type="button" onClick={(e) => { e.preventDefault(); setPinEditId(a.id); setEditPin(null); }} className="underline">Tandai sekarang</button></span>}
                  </span>
                </label>
              ))}
              {addresses.map((a) => pinEditId === a.id && (
                <div key={`pin-${a.id}`} className="space-y-3 rounded-xl bg-[#F6F8F4] p-4">
                  <p className="text-sm font-bold">Tandai titik untuk {a.label}</p>
                  <LocationPicker value={editPin} onChange={setEditPin} height="h-64" />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => savePin(a)} className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white">Simpan titik</button>
                    <button type="button" onClick={() => { setPinEditId(null); setEditPin(null); }} className="rounded-full border border-brand/30 px-5 py-2 text-sm font-semibold">Batal</button>
                  </div>
                </div>
              ))}
              {chosenPin && !showNew && pinEditId === null && (
                <div className="overflow-hidden rounded-xl ring-1 ring-black/[0.07]">
                  <MapView className="h-52" markers={[{ id: "dest", pos: chosenPin, kind: "customer", label: chosen?.label }]} fitKey={chosen?.id} ariaLabel="Peta lokasi penerima" />
                </div>
              )}
              {!showNew && <button onClick={() => setShowNew(true)} className="flex items-center gap-1 text-sm font-semibold text-brand-dark underline"><Plus size={14} />Tambah alamat baru</button>}
              {showNew && (
                <div className="grid gap-3 rounded-xl bg-[#F6F8F4] p-4 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Label<input className={input} value={newAddr.label} maxLength={30} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} /></label>
                  <label className="text-sm font-semibold">Nama penerima<input className={input} value={newAddr.recipient} maxLength={80} onChange={(e) => setNewAddr({ ...newAddr, recipient: e.target.value })} /></label>
                  <label className="text-sm font-semibold sm:col-span-2">Nomor HP<input className={input} inputMode="tel" value={newAddr.phone} maxLength={16} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} /></label>
                  <label className="text-sm font-semibold sm:col-span-2">Alamat lengkap (jalan, nomor, kelurahan, patokan)<textarea className={input} rows={3} maxLength={300} value={newAddr.full_address} onChange={(e) => setNewAddr({ ...newAddr, full_address: e.target.value })} /></label>
                  <div className="sm:col-span-2">
                    <p className="mb-2 text-sm font-semibold">Titik di peta (wajib)</p>
                    <LocationPicker value={newPin} onChange={setNewPin} height="h-64"
                      onAddress={(label) => setNewAddr((c) => (c.full_address.trim() === "" || c.full_address === autoAddr.current ? (autoAddr.current = label.slice(0, 300), { ...c, full_address: label.slice(0, 300) }) : c))} />
                    <p className="mt-2 text-xs text-brand-deep/60">Tambahkan nomor rumah dan patokan agar driver mudah menemukan Anda. Ongkir dihitung dari jarak titik ini ke toko.</p>
                  </div>
                  <div className="flex gap-2 sm:col-span-2">
                    <button onClick={saveAddress} disabled={savingAddr} className="flex items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-bold text-white disabled:opacity-60">{savingAddr && <Loader2 size={14} className="animate-spin" />}Simpan alamat</button>
                    {addresses.length > 0 && <button onClick={() => setShowNew(false)} className="rounded-full border border-brand/30 px-5 py-2 text-sm font-semibold">Batal</button>}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className={card}>
            <h2 className="flex items-center gap-2 text-base font-extrabold"><CalendarClock size={18} className="text-brand" />Waktu pengiriman</h2>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {([["asap", "Secepatnya", "Diantar setelah toko menyiapkan pesanan", Zap], ["later", "Saat toko siap", "Driver menghubungi Anda sebelum tiba", CalendarClock]] as const).map(([k, t, d, I]) => (
                <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm transition ${slot === k ? "border-brand bg-brand-soft/60 shadow-[0_0_0_1px_#22A06B]" : "border-black/10 hover:border-brand/50"}`}>
                  <input type="radio" name="slot" checked={slot === k} onChange={() => setSlot(k)} className="accent-[#22A06B]" />
                  <I size={18} className="text-brand-dark" /><span><b>{t}</b><br /><span className="text-xs text-brand-deep/60">{d}</span></span>
                </label>
              ))}
            </div>
          </section>

          <section className={card}>
            <h2 className="flex items-center gap-2 text-base font-extrabold"><Lock size={18} className="text-brand" />Metode pembayaran</h2>
            {online === false && (
              <p className="mt-3 flex items-start gap-2 rounded-xl border border-promo/40 bg-cream p-3 text-sm"><CircleDashed size={16} className="mt-0.5 shrink-0 text-promo" />Pembayaran online belum aktif karena kunci Midtrans belum dikonfigurasi di server. Sementara hanya COD yang tersedia (bila toko mengizinkan).</p>
            )}
            {online && sandbox && <p className="mt-3 flex items-center gap-2 rounded-xl bg-cream p-3 text-xs"><BadgeCheck size={14} className="text-brand" />Mode sandbox Midtrans: tidak ada uang sungguhan yang berpindah.</p>}
            <PaymentMethods value={method} onChange={setMethod} online={online} disabledCod={codOff} codHint={quote && !quote.cod_enabled ? "Toko ini tidak menerima COD" : undefined} />
          </section>

          <section className={card}>
            <h2 className="flex items-center gap-2 text-base font-extrabold"><NotebookPen size={18} className="text-brand" />Catatan untuk penjual / driver</h2>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} rows={2} className={input} placeholder="Mis. titip di satpam, jangan bel" />
          </section>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_8px_30px_-16px_rgba(20,83,45,0.3)] sm:p-6 lg:sticky lg:top-40">
          <h2 className="text-base font-extrabold">Ringkasan belanja</h2>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-brand-deep/60" htmlFor="voucher">Kode voucher</label>
            <div className="mt-1.5 flex gap-2">
              <input id="voucher" value={code} onChange={(e) => setCode(e.target.value)} maxLength={30} placeholder="Masukkan kode" className="min-w-0 flex-1 rounded-xl border border-brand/20 bg-white px-3 py-2 text-sm uppercase outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
              <button onClick={applyVoucher} className="rounded-xl bg-brand-dark px-4 text-sm font-bold text-white hover:bg-brand-deep">Pakai</button>
            </div>
            {quote?.voucher_error && appliedCode && <p role="alert" className="mt-1 text-xs text-red-600">{friendlyError(quote.voucher_error)}</p>}
            {quote && !quote.voucher_error && quote.voucher_id && <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-brand-dark"><TicketPercent size={14} />Voucher dipakai.</p>}
          </div>
          <dl className="space-y-2.5 border-t border-black/[0.07] pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-brand-deep/70">Subtotal</dt><dd className="font-semibold">{quote ? rupiah(quote.subtotal) : "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-brand-deep/70">Ongkos kirim{quote?.distance_km != null && <span className="block text-xs text-brand-deep/50">Jarak {fmtKm(quote.distance_km)}</span>}</dt><dd className="font-semibold">{quote ? rupiah(quote.shipping_fee) : "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-brand-deep/70">Biaya layanan</dt><dd className="font-semibold">{rupiah(0)}</dd></div>
            {!!quote?.discount && <div className="flex justify-between text-brand-dark"><dt>Diskon voucher</dt><dd className="font-semibold">-{rupiah(quote.discount)}</dd></div>}
            <div className="flex items-baseline justify-between border-t border-black/[0.07] pt-3"><dt className="font-bold">Total pembayaran</dt><dd className="text-xl font-extrabold text-brand-dark">{quote ? rupiah(quote.total) : "-"}</dd></div>
          </dl>
          <button onClick={() => setConfirm(true)} disabled={!canPlace} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50">
            {(quoting || placing) ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />}{method === "cod" ? "Buat Pesanan" : "Bayar Sekarang"}
          </button>
          {!addrId && <p className="text-xs text-brand-deep/60">Pilih atau simpan alamat pengiriman dulu.</p>}
          {blocker && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{blocker}</p>}
          <p className="text-center text-[11px] leading-relaxed text-brand-deep/50">Harga, ongkir, dan voucher dihitung ulang oleh server. Status lunas hanya dari konfirmasi Midtrans, bukan dari halaman ini.</p>
        </aside>
      </div>

      <ConfirmModal open={confirm} title="Konfirmasi pesanan" confirmLabel={method === "cod" ? "Ya, buat pesanan" : "Buat & bayar"} busy={placing} onConfirm={place} onClose={() => setConfirm(false)}>
        <p>Total <b>{quote ? rupiah(quote.total) : ""}</b> dengan {METHOD_LABEL[method]}.</p>
        {method !== "cod" && <p className="mt-2">Anda akan diarahkan ke halaman pembayaran aman Midtrans. Pesanan otomatis batal bila tidak dibayar dalam 60 menit.</p>}
      </ConfirmModal>
    </div>
  );
}
