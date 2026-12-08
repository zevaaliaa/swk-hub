import { PAYMENT_LABEL, STATUS_LABEL, type OrderStatus, type PaymentStatus } from "@/lib/orders";

const tone = (s: OrderStatus) =>
  s === "cancelled" || s === "rejected" ? "bg-red-50 text-red-700" : s === "delivered" ? "bg-brand text-white" : "bg-brand-soft text-brand-dark";
export const StatusBadge = ({ status }: { status: OrderStatus }) => (
  <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${tone(status)}`}>{STATUS_LABEL[status]}</span>
);
export const PaymentBadge = ({ status }: { status: PaymentStatus }) => (
  <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${status === "paid" ? "bg-brand text-white" : status === "pending" ? "bg-promo/20 text-promo-dark" : "bg-red-50 text-red-700"}`}>{PAYMENT_LABEL[status]}</span>
);
