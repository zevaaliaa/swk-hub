import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { midtrans, serviceClient } from "@/lib/server";
import { isUuid } from "@/lib/types";

export const dynamic = "force-dynamic";

type Notif = { order_id?: string; status_code?: string; gross_amount?: string; signature_key?: string };
type MStatus = { transaction_status?: string; fraud_status?: string; transaction_id?: string; gross_amount?: string; status_code?: string };

const sha512 = (s: string) => createHash("sha512").update(s).digest("hex");
const safeEq = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Notifikasi HTTP dari Midtrans. Atur URL ini di Midtrans Dashboard > Settings > Payment > Notification URL.
 * Langkah keamanan: (1) verifikasi signature, (2) ambil status resmi dari API Midtrans, (3) cocokkan nominal dengan database.
 */
export async function POST(req: Request) {
  const m = midtrans();
  const svc = serviceClient();
  if (!m.configured || !svc) return NextResponse.json({ error: "payment_not_configured" }, { status: 503 });

  const n = (await req.json().catch(() => null)) as Notif | null;
  if (!n?.order_id || !n.status_code || !n.gross_amount || !n.signature_key) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const expected = sha512(n.order_id + n.status_code + n.gross_amount + m.serverKey);
  if (!safeEq(expected, n.signature_key)) return NextResponse.json({ error: "invalid_signature" }, { status: 401 });

  if (!isUuid(n.order_id)) return NextResponse.json({ ok: true, ignored: "not_a_swkhub_payment" }); // mis. tombol "test notification"

  const { data: pay } = await svc.from("payments").select("id,amount,status").eq("id", n.order_id).maybeSingle<{ id: string; amount: number; status: string }>();
  if (!pay) return NextResponse.json({ ok: true, ignored: "unknown_payment" });

  // Status resmi dari server Midtrans (bukan dari isi notifikasi saja).
  const sres = await fetch(`${m.apiBase}/v2/${pay.id}/status`, { headers: { Accept: "application/json", Authorization: m.auth } });
  if (!sres.ok) return NextResponse.json({ error: "status_lookup_failed" }, { status: 502 }); // Midtrans akan mencoba lagi
  const st = (await sres.json()) as MStatus;
  if (Math.round(Number(st.gross_amount)) !== pay.amount) {
    console.error("Nominal Midtrans tidak cocok", pay.id, st.gross_amount, pay.amount);
    return NextResponse.json({ error: "amount_mismatch" }, { status: 409 });
  }

  const ts = st.transaction_status;
  let next: "paid" | "failed" | "expired" | "refunded" | null = null;
  if (ts === "settlement" || (ts === "capture" && (st.fraud_status ?? "accept") === "accept")) next = "paid";
  else if (ts === "deny" || ts === "cancel" || ts === "failure") next = "failed";
  else if (ts === "expire") next = "expired";
  else if (ts === "refund" || ts === "partial_refund" || ts === "chargeback") next = "refunded";

  if (next) {
    const { error } = await svc.rpc("settle_payment", { p_payment: pay.id, p_status: next, p_ref: st.transaction_id ?? null });
    if (error) { console.error("settle_payment gagal", error.message); return NextResponse.json({ error: "settle_failed" }, { status: 500 }); }
  }
  return NextResponse.json({ ok: true, status: next ?? "pending" });
}
