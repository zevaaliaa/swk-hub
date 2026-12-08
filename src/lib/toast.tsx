"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

type Kind = "ok" | "err";
type Item = { id: number; kind: Kind; text: string };
const Ctx = createContext<(kind: Kind, text: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const push = useCallback((kind: Kind, text: string) => {
    const id = Date.now() + Math.random();
    setItems((v) => [...v.slice(-2), { id, kind, text }]);
    setTimeout(() => setItems((v) => v.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="fixed bottom-4 right-4 z-[60] flex max-w-xs flex-col gap-2">
        {items.map((t) => (
          <div key={t.id} role="status" className="flex items-start gap-2 rounded-xl bg-brand-deep px-4 py-3 text-sm text-white shadow-lg">
            {t.kind === "ok" ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand" /> : <AlertCircle size={18} className="mt-0.5 shrink-0 text-promo" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
