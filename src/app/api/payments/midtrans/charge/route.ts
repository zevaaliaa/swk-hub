import { NextResponse } from "next/server";
import { bearer, midtrans, serviceClient, userClient } from "@/lib/server";
import { isUuid } from "@/lib/types";

export const dynamic = "force-dynamic";

type OrderRow = {
  id: string; customer_id: string; status: string; subtotal: number; shipping_fee: number; discount: number; total: number;
  order_items: { product_id: string; product_name: string; unit_price: number; quantity: number }[];
  payments: { id: string; method: string; provider: string | null; amount: number; status: string; redirect_url: string | null; expires_at: string | null; created_at: string }[];
};

export async function POST(req: Request) {
  const m = midtrans();
  if (!m.configured) return NextResponse.json({ error: "payment_not_configured" }, { status: 503 });

  const token = bearer(req);
  const uc = token ? userClient(token) : null;
  const svc = serviceClient();
  if (!token || !uc || !svc) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data: au } = await uc.auth.getUser(token);
  const user = au.user;
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { orderId?: string } | null;
  const orderId = body?.orderId ?? "";
  if (!isUuid(orderId)) return NextResponse.json({ error: "invalid_order" }, { status: 400 });

  // Baca lewat RLS pengguna, lalu pastikan benar-benar pemilik pesanan.
  const { data: order } = await uc.from("orders")
    .select("id,customer_id,status,subtotal,shipping_fee,discount,total,order_items(product_id,product_name,unit_price,quantity),payments(id,method,provider,amount,status,redirect_url,expires_at,created_at)")
    .eq("id", orderId).maybeSingle<OrderRow>();
  if (!order || order.customer_id !== user.id) return NextResponse.json({ error: "order_not_found" }, { status: 404 });
  if (order.status !== "order_received") return NextResponse.json({ error: "order_not_payable" }, { status: 409 });

  const pay = [...order.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!pay || pay.provider !== "midtrans" || pay.status !== "pending") return NextResponse.json({ error: "payment_not_payable" }, { status: 409 });
  if (pay.expires_at && new Date(pay.expires_at) < new Date()) return NextResponse.json({ error: "payment_expired" }, { status: 409 });

  // Link sudah pernah dibuat -> pakai ulang (Midtrans menolak order_id yang sama dipakai dua kali).
  if (pay.redirect_url) return NextResponse.json({ redirect_url: pay.redirect_url });

  const { data: prof } = await uc.from("users").select("full_name,phone").eq("id", user.id).maybeSingle<{ full_name: string; phone: string | null }>();

  const items = order.order_items.map((i) => ({ id: i.product_id.slice(0, 50), price: i.unit_price, quantity: i.quantity, name: i.product_name.slice(0, 50) }));
  if (order.shipping_fee > 0) items.push({ id: "ongkir", price: order.shipping_fee, quantity: 1, name: "Ongkos kirim" });
  if (order.discount > 0) items.push({ id: "diskon", price: -order.discount, quantity: 1, name: "Diskon" });
  const itemsSum = items.reduce((s, i) => s + i.price * i.quantity, 0);

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  // Nama kanal mengikuti dokumentasi Snap Midtrans. Kanal yang belum diaktifkan di akun Midtrans Anda tidak akan tampil.
  const enabled: string[] | undefined =
    pay.method === "bank_transfer" ? ["bca_va", "bni_va", "bri_va", "permata_va", "echannel", "other_va"] :
    pay.method === "ewallet" ? ["gopay", "shopeepay"] :
    pay.method === "card" ? ["credit_card"] :
    pay.method === "retail" ? ["alfamart", "indomaret"] : undefined; // QRIS: Snap menampilkan QRIS sesuai akun Anda

  const payload: Record<string, unknown> = {
    transaction_details: { order_id: pay.id, gross_amount: pay.amount },
    customer_details: { first_name: (prof?.full_name ?? "Pelanggan").slice(0, 50), email: user.email, phone: prof?.phone ?? undefined },
    callbacks: { finish: `${origin}/payment/result?order=${order.id}`, unfinish: `${origin}/payment/result?order=${order.id}`, error: `${origin}/payment/result?order=${order.id}` },
    expiry: { unit: "minutes", duration: 60 }
  };
  if (itemsSum === pay.amount) payload.item_details = items; // hanya kirim bila jumlahnya cocok persis
  if (enabled) payload.enabled_payments = enabled;
  if (pay.method === "card") payload.credit_card = { secure: true };
  if (pay.method === "bank_transfer") payload.echannel = { bill_info1: "Pembayaran", bill_info2: "SWK-hub" };

  const res = await fetch(m.snapUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: m.auth },
    body: JSON.stringify(payload)
  });
  const json = (await res.json().catch(() => ({}))) as { token?: string; redirect_url?: string; error_messages?: string[] };
  if (!res.ok || !json.redirect_url) {
    console.error("Midtrans Snap error", res.status, json.error_messages);
    return NextResponse.json({ error: "gateway_error", detail: json.error_messages?.[0] ?? null }, { status: 502 });
  }

  await svc.from("payments").update({ redirect_url: json.redirect_url }).eq("id", pay.id);
  return NextResponse.json({ redirect_url: json.redirect_url });
}
