import { NextResponse } from "next/server";
import { bearer, midtrans, userClient } from "@/lib/server";
import { friendlyError } from "@/lib/orders";
import { isUuid } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const token = bearer(req);
  const uc = token ? userClient(token) : null;
  if (!token || !uc) return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { orderId?: string; reason?: string } | null;
  if (!body?.orderId || !isUuid(body.orderId)) return NextResponse.json({ error: "Pesanan tidak valid." }, { status: 400 });

  const { data, error } = await uc.rpc("cancel_order", { p_order: body.orderId, p_reason: (body.reason ?? "").slice(0, 200) });
  if (error) return NextResponse.json({ error: friendlyError(error.message) }, { status: 409 });

  // Batalkan juga transaksi di Midtrans agar tidak bisa dibayar setelah pesanan dibatalkan (best effort).
  const m = midtrans();
  const r = data as { payment_id?: string; provider?: string } | null;
  if (m.configured && r?.provider === "midtrans" && r.payment_id) {
    await fetch(`${m.apiBase}/v2/${r.payment_id}/cancel`, { method: "POST", headers: { Accept: "application/json", Authorization: m.auth } }).catch(() => null);
  }
  return NextResponse.json({ ok: true });
}
