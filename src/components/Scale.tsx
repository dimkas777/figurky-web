import { SIZES, type SizeId } from "@/lib/config";
import { fig } from "@/lib/content";
import { eur } from "@/lib/pricing";
import { useStore } from "@/lib/store";

/** Figúrky v skutočnom pomere výšok vedľa 9,5 cm hrnčeka */
export default function Scale({ value, onChange }: { value: SizeId; onChange: (s: SizeId) => void }) {
  const { prices } = useStore();
  const H = 21.5; // cm na celú výšku plochy
  return (
    <div>
      <div role="radiogroup" aria-label="Veľkosť figúrky" className="shelf-stage relative grid grid-cols-[.78fr_.85fr_1.1fr_1.5fr] md:grid-cols-[1fr_1.1fr_1.35fr_1.7fr_1.2fr]">
        {SIZES.map((s) => (
          <button key={s.id} role="radio" aria-checked={value === s.id} onClick={() => onChange(s.id)} className="group flex flex-col text-left">
            <span className={`flex h-[12.5rem] items-end justify-center overflow-hidden sm:h-[21rem] md:h-[27rem] ${value === s.id ? "rounded-t-3xl bg-ice" : "rounded-t-3xl group-hover:bg-paper"}`}>
              <img src={fig("mierka")} alt="" loading="lazy" style={{ height: `${(s.cm / H) * 100}%` }} className="w-auto max-w-none" />
            </span>
            <span className="shelf w-full px-1.5 pt-3 sm:px-3">
              <span className="block font-display text-lg font-black whitespace-nowrap sm:text-2xl">{s.cm} cm</span>
              <span className={`block text-lg font-semibold sm:text-xl ${value === s.id ? "text-teal" : ""}`}>{eur(prices[s.id])}</span>
              <span className="block text-sm text-slate sm:text-base">{s.name}</span>
            </span>
          </button>
        ))}
        <div className="hidden flex-col md:flex" aria-hidden>
          <span className="flex h-[27rem] items-end justify-center">
            <svg viewBox="0 0 120 95" style={{ height: `${(9.5 / H) * 100}%` }}><path d="M4 0h80v78a17 17 0 0 1-17 17H21A17 17 0 0 1 4 78Z" fill="#cfd6e0" /><path d="M84 18h10a19 19 0 0 1 19 19v8a24 24 0 0 1-24 24h-5" fill="none" stroke="#cfd6e0" strokeWidth="9" /><path d="M4 0h80v9H4z" fill="#b9c2cf" /></svg>
          </span>
          <span className="shelf px-3 pt-3 text-slate"><span className="block font-display text-2xl font-black text-navy">9,5 cm</span>Bežný hrnček na porovnanie</span>
        </div>
      </div>
      <p className="mt-5 text-lg" aria-live="polite">{SIZES.find((s) => s.id === value)!.note}.</p>
    </div>
  );
}
