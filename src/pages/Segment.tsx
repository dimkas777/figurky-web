import { Link } from "react-router-dom";
import { Faqs, Head } from "@/components/bits";
import { fig, SEGMENTS, type Segment as Seg } from "@/lib/content";
import { eur } from "@/lib/pricing";
import { useStore } from "@/lib/store";

export default function Segment({ seg }: { seg: Seg }) {
  const { prices } = useStore();
  const to = seg.slug === "firmy" ? "/kontakt?typ=firma" : `/vytvorit${seg.preset ? `?typ=${seg.preset}` : ""}`;
  return (
    <>
      <section className="wrap grid items-center gap-10 pt-10 md:grid-cols-[1.15fr_1fr] md:pt-14">
        <div>
          <p className="badge">{seg.nav}</p>
          <h1 className="h-lg mt-5 md:text-[clamp(2.4rem,4.4vw,3.6rem)]">{seg.title}</h1>
          <p className="mt-6 max-w-[46ch] text-xl leading-relaxed text-slate">{seg.lead}</p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link to={to} className="btn btn-main">{seg.cta}</Link>
            {seg.slug !== "firmy" && <p className="font-semibold">15 cm za {eur(seg.preset === "couple" ? prices.m * (1 + prices.secondPct / 100) : prices.m)}</p>}
          </div>
        </div>
        <div className="tint flex justify-center" style={{ "--c": seg.color } as React.CSSProperties}><img src={fig(seg.img)} alt={seg.alt} className="h-[23rem] w-auto max-w-full object-contain p-3 md:h-[31rem]" /></div>
      </section>
      <section className="wrap grid gap-5 pt-16 md:grid-cols-3">
        {seg.points.map(([t, d]) => <div key={t} className="card p-7"><h2 className="h-md">{t}</h2><p className="mt-3 text-slate">{d}</p></div>)}
      </section>
      <section className="wrap pt-24">
        <Head badge="Otázky" title="Na čo sa ľudia pýtajú" />
        <div className="mx-auto mt-10 max-w-3xl"><Faqs items={seg.faq} /></div>
      </section>
      <nav aria-label="Ďalšie figúrky" className="wrap pt-24">
        <h2 className="h-md text-center">Pozrite aj</h2>
        <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {SEGMENTS.filter((s) => s.slug !== seg.slug).map((s) => (
            <li key={s.slug}><Link to={`/${s.slug}`} className="tint block overflow-hidden text-center hover:shadow-lift" style={{ "--c": s.color } as React.CSSProperties}><img src={fig(s.img)} alt="" loading="lazy" className="mx-auto h-44 object-contain pt-3" /><p className="px-3 pt-2 pb-4 font-display text-lg font-extrabold">{s.shelf}</p></Link></li>
          ))}
        </ul>
      </nav>
    </>
  );
}
