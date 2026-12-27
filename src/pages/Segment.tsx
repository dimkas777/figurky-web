import { Link } from "react-router-dom";
import { Faqs, sk } from "@/components/bits";
import { fig, SEGMENTS, type Segment as Seg } from "@/lib/content";
import { eur } from "@/lib/pricing";
import { useStore } from "@/lib/store";

export default function Segment({ seg }: { seg: Seg }) {
  const { prices } = useStore();
  const to = seg.slug === "firmy" ? "/kontakt?typ=firma" : `/vytvorit${seg.preset ? `?typ=${seg.preset}` : ""}`;
  return (
    <>
      <section className="wrap grid items-end gap-6 pt-8 md:grid-cols-[1.15fr_1fr] md:pt-14">
        <div className="pb-8 md:pb-16">
          <h1 className="h-lg max-w-[15ch] md:text-[clamp(2.6rem,5vw,4.5rem)]">{sk(seg.title)}</h1>
          <p className="mt-6 max-w-[46ch] text-xl leading-relaxed">{seg.lead}</p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link to={to} className="btn btn-main text-lg">{seg.cta}</Link>
            {seg.slug !== "firmy" && <p>15 cm za {eur(seg.preset === "couple" ? prices.m * (1 + prices.secondPct / 100) : prices.m)}</p>}
          </div>
        </div>
        <div className="flex justify-center bg-blush"><img src={fig(seg.img)} alt={seg.alt} className="h-[24rem] w-auto max-w-full object-contain md:h-[33rem]" /></div>
      </section>
      <div className="wrap"><div className="shelf" /></div>
      <section className="wrap grid gap-10 pt-14 md:grid-cols-3">
        {seg.points.map(([t, d]) => <div key={t}><h2 className="h-md">{sk(t)}</h2><p className="mt-3">{d}</p></div>)}
      </section>
      <section className="wrap grid gap-8 pt-24 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
        <h2 className="h-lg">Časté otázky</h2>
        <Faqs items={seg.faq} />
      </section>
      <nav aria-label="Ďalšie figúrky" className="wrap pt-24">
        <h2 className="h-md">Pozrite aj</h2>
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
          {SEGMENTS.filter((s) => s.slug !== seg.slug).map((s) => (
            <li key={s.slug}><Link to={`/${s.slug}`} className="group block"><img src={fig(s.img)} alt="" loading="lazy" className="mx-auto h-44 object-contain" /><p className="shelf pt-2 font-semibold group-hover:text-berry group-hover:underline">{s.shelf}</p></Link></li>
          ))}
        </ul>
      </nav>
    </>
  );
}
