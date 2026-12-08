"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCheck, Loader2, Send } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/lib/toast";
import { friendlyError } from "@/lib/orders";

export type Channel = "driver" | "seller";
type Msg = { id: string; sender_id: string; body: string; read_at: string | null; created_at: string };
const hhmm = (iso: string) => new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(iso));

/** Jumlah pesan belum dibaca dari lawan bicara (diperbarui realtime). */
export function useUnread(orderId: string, channel: Channel, meId: string | undefined, enabled = true) {
  const [n, setN] = useState(0);
  const load = useCallback(async () => {
    if (!supabase || !meId || !enabled) return;
    const { count } = await supabase.from("order_messages").select("id", { count: "exact", head: true })
      .eq("order_id", orderId).eq("channel", channel).neq("sender_id", meId).is("read_at", null);
    setN(count ?? 0);
  }, [orderId, channel, meId, enabled]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!supabase || !meId || !enabled) return;
    const ch = supabase.channel(`unread-${orderId}-${channel}-${meId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_messages", filter: `order_id=eq.${orderId}` }, () => load())
      .subscribe();
    return () => { supabase?.removeChannel(ch); };
  }, [orderId, channel, meId, enabled, load]);
  return n;
}

type Props = {
  orderId: string; channel: Channel; meId: string;
  peerName: string; quickReplies?: string[]; readOnlyReason?: string | null; className?: string;
};

export function ChatPanel({ orderId, channel, meId, peerName, quickReplies = [], readOnlyReason, className = "" }: Props) {
  const toast = useToast();
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [live, setLive] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from("order_messages").select("id,sender_id,body,read_at,created_at")
      .eq("order_id", orderId).eq("channel", channel).order("created_at", { ascending: true }).limit(200).returns<Msg[]>();
    setMsgs(data ?? []);
  }, [orderId, channel]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!supabase) return;
    const ch = supabase.channel(`chat-${orderId}-${channel}-${meId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_messages", filter: `order_id=eq.${orderId}` }, () => load())
      .subscribe((s) => setLive(s === "SUBSCRIBED"));
    // Cadangan bila realtime belum aktif di proyek Supabase.
    const t = setInterval(load, 15000);
    return () => { clearInterval(t); supabase?.removeChannel(ch); };
  }, [orderId, channel, meId, load]);

  // Tandai pesan masuk sebagai dibaca saat panel terbuka.
  const unreadIn = (msgs ?? []).filter((m) => m.sender_id !== meId && !m.read_at).length;
  useEffect(() => {
    if (!supabase || unreadIn === 0) return;
    supabase.rpc("mark_messages_read", { p_order: orderId, p_channel: channel });
  }, [unreadIn, orderId, channel]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [msgs?.length]);

  const send = async (body: string) => {
    const b = body.trim();
    if (!b || !supabase || sending) return;
    setSending(true);
    const { error } = await supabase.rpc("send_message", { p_order: orderId, p_channel: channel, p_body: b });
    setSending(false);
    if (error) return toast("err", friendlyError(error.message));
    setText(""); load();
  };

  return (
    <section className={`flex min-h-0 flex-col rounded-2xl bg-white ring-1 ring-brand/15 ${className}`} aria-label={`Chat dengan ${peerName}`}>
      <header className="flex items-center justify-between border-b border-brand/10 px-4 py-3">
        <h3 className="font-bold">{peerName}</h3>
        <span className={`text-xs font-semibold ${live ? "text-brand-dark" : "text-brand-deep/50"}`}>{live ? "Terhubung langsung" : "Memperbarui berkala"}</span>
      </header>
      <div className="min-h-[10rem] flex-1 space-y-2 overflow-y-auto px-4 py-3" role="log" aria-live="polite">
        {msgs === null ? <p className="flex items-center gap-2 text-sm text-brand-deep/60"><Loader2 size={14} className="animate-spin" />Memuat pesan...</p>
          : msgs.length === 0 ? <p className="py-6 text-center text-sm text-brand-deep/60">Belum ada pesan. Sapa {peerName} atau pilih balasan cepat.</p>
          : msgs.map((m) => {
            const mine = m.sender_id === meId;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-cream"}`}>
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p className={`mt-0.5 flex items-center justify-end gap-1 text-[10px] ${mine ? "text-white/75" : "text-brand-deep/50"}`}>
                    {hhmm(m.created_at)}{mine && m.read_at && <CheckCheck size={12} aria-label="Dibaca" />}
                  </p>
                </div>
              </div>
            );
          })}
        <div ref={bottom} />
      </div>
      {readOnlyReason ? <p className="border-t border-brand/10 px-4 py-3 text-sm text-brand-deep/70">{readOnlyReason}</p> : (
        <div className="border-t border-brand/10 p-3">
          {quickReplies.length > 0 && (
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
              {quickReplies.map((q) => <button key={q} type="button" disabled={sending} onClick={() => send(q)} className="shrink-0 rounded-full border border-brand/25 px-3 py-1 text-xs font-semibold hover:bg-brand-soft disabled:opacity-50">{q}</button>)}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2">
            <label className="sr-only" htmlFor={`chat-${channel}`}>Tulis pesan</label>
            <input id={`chat-${channel}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Tulis pesan..." autoComplete="off"
              className="min-w-0 flex-1 rounded-full border border-brand/20 px-4 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
            <button disabled={sending || !text.trim()} aria-label="Kirim pesan" className="grid h-10 w-10 place-items-center rounded-full bg-brand text-white disabled:opacity-50">
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
