import type { ReactNode } from "react";
import { useStore } from "@/lib/store";

export function Faqs({ items }: { items: [string, string][] }) {
  const { prices } = useStore();
  return (
    <div className="border-b border-pine/30">
      {items.map(([q, a]) => (
        <details key={q} className="group border-t border-pine/30">
          <summary className="flex min-h-14 list-none items-center justify-between gap-6 py-4 text-lg font-semibold hover:text-berry [&::-webkit-details-marker]:hidden">
            {q}
            <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden><path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2.2" /></svg>
          </summary>
          <p className="max-w-[68ch] pb-6">{a.replace("{dni}", `${prices.daysMin} až ${prices.daysMax}`)}</p>
        </details>
      ))}
    </div>
  );
}

export function Field({ label, error, hint, children, id }: { label: string; error?: string; hint?: string; children: ReactNode; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-sm text-moss">{hint}</p>}
      {error && <p id={`${id}-err`} className="mt-1 text-sm font-semibold text-berry">{error}</p>}
    </div>
  );
}

/** Nadpisové písmo má mäkčeň v ľ, ť, ď tesne pri ďalšom písmene. Pred k, l, h, b sa stráca, preto pridáme medzeru. */
export function sk(t: string): ReactNode {
  return t.split(/([ľťď](?=[bdfhklt]))/).map((p, i) => (i % 2 ? <span key={i} className="mr-[0.11em]">{p}</span> : p));
}

export function PageHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="wrap pt-14 pb-10 md:pt-20">
      <h1 className="h-lg max-w-[18ch]">{sk(title)}</h1>
      {lead && <p className="mt-5 max-w-[58ch] text-xl leading-relaxed">{lead}</p>}
    </div>
  );
}
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
