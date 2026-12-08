import { NextResponse } from "next/server";
import { midtrans } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Memberi tahu UI apakah pembayaran online benar-benar terkonfigurasi (tanpa membocorkan kunci). */
export async function GET() {
  const m = midtrans();
  return NextResponse.json({ online: m.configured, provider: "midtrans", sandbox: m.sandbox });
}
