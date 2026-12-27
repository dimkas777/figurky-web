import type { ReactNode } from "react";
import { useStore } from "@/lib/store";

export function Faqs({ items }: { items: [string, string][] }) {
  const { prices } = useStore();
  return (
    <div className="space-y-3">
      {items.map(([q, a]) => (
        <details key={q} className="card group rounded-3xl! px-6">
          <summary className="flex min-h-14 list-none items-center justify-between gap-6 py-4 text-lg font-semibold hover:text-teal [&::-webkit-details-marker]:hidden">
            {q}
            <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden><path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2.2" /></svg>
          </summary>
          <p className="max-w-[68ch] pb-6">{a.replace("{dni}", `${prices.daysMin} až ${prices.daysMax}`)}</p>
        </details>
      ))}
    </div>
  );
}

/** Stredný nadpis sekcie so štítkom, ako na techlabkids.sk */
export function Head({ badge, title, id, children }: { badge: string; title: string; id?: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="badge">{badge}</p>
      <h2 id={id} className="h-lg mt-4">{title}</h2>
      {children && <div className="mx-auto mt-4 max-w-[58ch] text-lg text-slate">{children}</div>}
    </div>
  );
}

export function Field({ label, error, hint, children, id }: { label: string; error?: string; hint?: string; children: ReactNode; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-sm text-slate">{hint}</p>}
      {error && <p id={`${id}-err`} className="mt-1 text-sm font-semibold text-danger">{error}</p>}
    </div>
  );
}

export function PageHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="wrap pt-14 pb-10 text-center md:pt-20">
      <h1 className="h-lg mx-auto max-w-[22ch]">{title}</h1>
      {lead && <p className="mx-auto mt-5 max-w-[58ch] text-lg leading-relaxed text-slate">{lead}</p>}
    </div>
  );
}
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
