import { useState } from "react";
import { Link } from "react-router-dom";
import Figure3D from "@/components/Figure3D";
import Scale from "@/components/Scale";
import { Faqs, Head } from "@/components/bits";
import { REAL_PAIRS, REVIEWS, type SizeId } from "@/lib/config";
import { FAQ, SEGMENTS, fig } from "@/lib/content";
import { eur } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import { SAMPLES } from "@/three/samples";
import type { HairStyle } from "@/three/spec";

const TOPS = [["#10b5cb", "tyrkysové"], ["#f68a1e", "oranžové"], ["#964fd8", "fialové"], ["#e23b74", "ružové"]] as const;
const HAIRS: [HairStyle, string, string][] = [["curly", "#6b3a22", "Kučery"], ["short", "#2f211b", "Krátke"], ["long", "#c08a4a", "Dlhé"], ["bald", "#8a6a50", "Žiadne"]];

export default function Home() {
  const { prices } = useStore();
  const [top, setTop] = useState(0);
  const [hair, setHair] = useState(0);
  const [size, setSize] = useState<SizeId>("m");
  const hero = structuredClone(SAMPLES.hero);
  Object.assign(hero.figures[0], { top: TOPS[top][0], hairStyle: HAIRS[hair][0], hair: HAIRS[hair][1] });

  return (
    <>
      <section className="relative overflow-hidden bg-sky pt-20" style={{ backgroundImage: "radial-gradient(50% 60% at 8% 30%, #dcf5fa, transparent), radial-gradient(40% 50% at 95% 95%, #fdf6e4, transparent)" }}>
        <div className="wrap relative grid items-center gap-10 py-12 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-16">
          <div>
            <h1 className="h-xl">Nahrajte fotku. <span className="relative inline-block text-teal">Vznikne figúrka.<svg aria-hidden className="absolute -bottom-3 left-0 h-4 w-full" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M1 3.6 Q 50 9.8 99 3.6 Q 50 5.2 1 3.6 Z" fill="#10b5cb" /></svg></span></h1>
            <p className="mt-8 max-w-[46ch] text-xl leading-relaxed text-slate">O chvíľu uvidíte, ako bude vyzerať, a otočíte si ju zo všetkých strán. Keď sa vám zapáči, vytlačíme ju vo farbe a pošleme domov.</p>
            <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-1 font-semibold">
              {["Náhľad zadarmo", `od ${eur(prices.privesok)}`, `hotová za ${prices.daysMin} až ${prices.daysMax} pracovných dní`].map((t) => <li key={t} className="flex items-center gap-2.5"><span className="h-1.5 w-1.5 rounded-full bg-cyan" aria-hidden />{t}</li>)}
            </ul>
            <div className="mt-9 flex flex-wrap gap-4"><Link to="/vytvorit" className="btn btn-main">Vytvoriť náhľad zadarmo</Link><Link to="/galeria" className="btn btn-quiet">Pozrieť ukážky</Link></div>
          </div>
          <div className="relative mx-auto w-full max-w-[34rem]">
            <Blob className="-top-7 -left-6" d="M12 3 20 7.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9" />
            <Blob className="-right-5 -bottom-6 z-10" d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.300 1 2.100h5c0-.8.4-1.600 1-2.100A6 6 0 0 0 12 3" />
            <div className="rounded-[2.75rem] bg-white p-3 shadow-lift">
              <div className="rounded-[2.1rem] bg-[linear-gradient(160deg,#cdf0f6,#eefafc)] pb-4">
                <Figure3D spec={hero} print poster={fig("hero")} label="Kučeravá figúrka s okuliarmi, ktorá máva" className="mx-auto h-[23rem] sm:h-[28rem]" />
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 px-3">
                  <div role="radiogroup" aria-label="Farba trička" className="flex items-center">
                    <span className="mr-1.5 font-semibold">Tričko</span>
                    {TOPS.map(([c, n], k) => <button key={c} role="radio" aria-checked={top === k} aria-label={n} onClick={() => setTop(k)} className="grid h-11 w-10 place-items-center"><span className={`block h-7 w-7 rounded-full ${top === k ? "ring-3 ring-navy ring-offset-3 ring-offset-white" : ""}`} style={{ background: c }} /></button>)}
                  </div>
                  <div role="radiogroup" aria-label="Vlasy" className="flex items-center gap-3">
                    <span className="font-semibold">Vlasy</span>
                    {HAIRS.map(([id, , n], k) => <button key={id} role="radio" aria-checked={hair === k} onClick={() => setHair(k)} className={`min-h-11 underline-offset-6 ${hair === k ? "font-bold text-teal underline decoration-2" : "hover:underline"}`}>{n}</button>)}
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-4 text-center text-slate">Potiahnite figúrku prstom alebo myšou a otočte si ju.</p>
          </div>
        </div>
      </section>

      <section className="wrap pt-20 md:pt-28" aria-labelledby="pre-koho">
        <Head badge="Pre koho" title="Koho by ste si postavili na poličku?" id="pre-koho" />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {SEGMENTS.map((s, k) => (
            <li key={s.slug} className={k < 3 ? "lg:col-span-2" : "lg:col-span-3"}>
              <Link to={`/${s.slug}`} className="tint group flex h-full flex-col overflow-hidden hover:shadow-lift" style={{ "--c": s.color } as React.CSSProperties}>
                <img src={fig(s.img)} alt={s.alt} loading="lazy" className="mx-auto h-64 object-contain pt-5 transition-transform group-hover:scale-[1.03]" />
                <div className="px-6 pt-3 pb-6"><h3 className="text-2xl">{s.shelf}</h3><p className="mt-1 text-slate">{s.shelfNote}</p></div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {REAL_PAIRS.length > 0 && (
        <section className="wrap pt-24">
          <Head badge="Naša práca" title="Fotka a figúrka z nej" />
          <ul className="mt-10 grid gap-8 md:grid-cols-2">{REAL_PAIRS.map((p) => <li key={p.label} className="card overflow-hidden"><div className="grid grid-cols-2"><img src={p.photo} alt={`Fotka: ${p.label}`} /><img src={p.figure} alt={`Figúrka: ${p.label}`} /></div><p className="px-6 py-4 font-semibold">{p.label}</p></li>)}</ul>
        </section>
      )}

      <section className="wrap pt-24 md:pt-32" aria-labelledby="ako">
        <Head badge="Ako to funguje" title="Od fotky po balík v troch krokoch" id="ako" />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            ["1", "Nahráte fotku", "Najlepšie jednu ostrú, kde je dobre vidno tvár. Zadarmo pripravíme tri náhľady denne.", <PhotoFrame key="a" className="h-52 rotate-[-4deg]" />],
            ["2", "Schválite model", "Otočíte si ho zo všetkých strán, vyberiete veľkosť a text na podstavec. Platíte až potom.", <img key="b" src={fig("hero")} alt="Hotový model figúrky" className="h-60" loading="lazy" />],
            ["3", "Vytlačíme a pošleme", "Pred tlačou model skontroluje človek. Figúrka rastie po vrstvách niekoľko hodín.", <img key="c" src={fig("tlac")} alt="Príšerka vytlačená do polovice, nad ňou tryska tlačiarne" className="h-60" loading="lazy" />],
          ].map(([n, t, d, img]) => (
            <li key={t as string} className="card flex flex-col overflow-hidden">
              <div className="flex h-64 items-center justify-center bg-ice">{img}</div>
              <div className="p-7"><h3 className="flex items-center gap-3 text-2xl"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy text-lg text-white">{n}</span>{t}</h3><p className="mt-3 text-slate">{d}</p></div>
            </li>
          ))}
        </ol>
        <p className="mt-8 rounded-[2.5rem] bg-navy px-6 py-9 text-center font-display text-xl font-extrabold text-white md:text-2xl">Najprv model <span className="text-glow">uvidíte a otočíte</span>, až potom <span className="text-glow">platíte</span>.</p>
      </section>

      <section className="wrap pt-24 md:pt-32" aria-labelledby="velkost">
        <Head badge="Veľkosti a ceny" title={"Štyri veľkosti v\u00a0skutočnom pomere"} id="velkost">V cene je farebná tlač aj podstavec. Text naň stojí {eur(prices.baseText)}, druhá postava {prices.secondPct} % z ceny.</Head>
        <div className="card mt-10 p-4 pt-6 md:p-10">
          <Scale value={size} onChange={setSize} />
          <div className="mt-6 flex flex-wrap gap-4"><Link to={`/vytvorit?velkost=${size}`} className="btn btn-main">Pokračovať s touto veľkosťou</Link><Link to="/cennik" className="btn btn-quiet">Celý cenník</Link></div>
        </div>
      </section>

      <section className="wrap pt-24 md:pt-32" aria-labelledby="fotka">
        <Head badge="Fotka" title="Aká fotka funguje" id="fotka">Stačí mobil a okno. Ak je snímka príliš tmavá alebo malá, upozorníme vás hneď po nahratí.</Head>
        <ul className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-4">
          {([["Ostrá tvár spredu", true, ""], ["Celá hlava aj s vlasmi", true, "scale-[.8] origin-bottom"], ["Rozmazaná", false, "blur-[5px]"], ["Proti svetlu", false, "brightness-[.22]"]] as const).map(([t, ok, fx]) => (
            <li key={t} className="card overflow-hidden">
              <PhotoFrame plain fx={fx} className="w-full" />
              <p className={`flex gap-2 px-4 py-4 font-semibold ${ok ? "text-good" : "text-danger"}`}><svg viewBox="0 0 20 20" className="mt-1 h-5 w-5 shrink-0" aria-hidden><path d={ok ? "M3 10.500 8 15.500 17 5" : "M4 4l12 12M16 4 4 16"} fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg><span><span className="sr-only">{ok ? "Vhodná: " : "Nevhodná: "}</span>{t}</span></p>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap pt-24 md:pt-32" aria-labelledby="vrstvy">
        <div className="card grid overflow-hidden lg:grid-cols-[1.25fr_1fr]">
          <div className="relative"><img src={fig("detail")} alt="Zväčšený detail figúrky, na ktorom vidno vodorovné vrstvy tlače" loading="lazy" className="h-full max-h-[30rem] w-full object-cover" /><svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-8 w-full lg:hidden" aria-hidden><path d="M0 30q75-30 150 0t150 0 150 0 150 0 150 0 150 0 150 0 150 0V60H0Z" fill="#fff" /></svg></div>
          <div className="flex flex-col justify-center p-7 md:p-12">
            <h2 id="vrstvy" className="h-lg">Zblízka uvidíte vrstvy</h2>
            <p className="mt-4 text-slate">Tlačíme z farebného plastu, vrstvu po vrstve. Na dotyk cítiť jemné ryhy, podobne ako na dreve letokruhy.</p>
            <p className="mt-3 text-slate">Obrázky na tejto stránke sú počítačové modely. Fotografie vytlačených kusov doplníme.</p>
          </div>
        </div>
      </section>

      {REVIEWS.length >= 5 && (
        <section className="wrap pt-24"><Head badge="Recenzie" title="Čo píšu zákazníci" /><ul className="mt-10 grid gap-6 md:grid-cols-3">{REVIEWS.map((r) => <li key={r.name + r.text} className="card p-7"><p>{r.text}</p><p className="mt-3 font-semibold">{r.name}</p></li>)}</ul></section>
      )}

      <section className="wrap pt-24 md:pt-32" aria-labelledby="otazky">
        <Head badge="Otázky" title="Než pošlete fotku" id="otazky" />
        <div className="mx-auto mt-10 max-w-3xl"><Faqs items={FAQ.slice(0, 5)} /><p className="mt-6 text-center"><Link to="/faq" className="link font-semibold">Všetky otázky</Link></p></div>
      </section>

      <section className="wrap pt-24 md:pt-32">
        <div className="grid items-end gap-2 overflow-hidden rounded-[3rem] bg-[linear-gradient(135deg,#00839a,#00667a)] px-7 text-white md:grid-cols-[1.4fr_1fr] md:px-14">
          <div className="py-12 md:py-16">
            <h2 className="h-lg">Skúste to s{" "}vlastnou fotkou</h2>
            <p className="mt-4 max-w-[42ch] text-lg">Náhľad je zadarmo a nič si nemusíte inštalovať.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4"><Link to="/vytvorit" className="btn bg-white text-navy hover:bg-sky">Vytvoriť náhľad zadarmo</Link><Link className="font-semibold underline underline-offset-4" to="/kontakt">Radšej sa spýtam</Link></div>
          </div>
          <img src={fig("dedko")} alt="Figúrka dedka s bielou bradou a okuliarmi" loading="lazy" className="mx-auto h-72 object-contain object-bottom md:h-[25rem]" />
        </div>
      </section>
    </>
  );
}

/** Ručne kreslený krúžok s ikonou, ozdoba z techlabkids.sk */
function Blob({ d, className }: { d: string; className: string }) {
  return (
    <span aria-hidden className={`absolute hidden h-20 w-20 place-items-center sm:grid ${className}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 text-pink/45"><path d="M50 6c22-2 40 12 43 34s-8 46-34 52S10 80 7 55 25 8 50 6Z" fill="#fff" stroke="currentColor" strokeWidth="2.500" /></svg>
      <svg viewBox="0 0 24 24" className="relative h-8 w-8 text-teal" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
    </span>
  );
}

/** Zástupná „fotka“: výrez ukážkového modelu v ráme. Nahradí ju skutočná snímka. */
function PhotoFrame({ className = "", fx = "", plain }: { className?: string; fx?: string; plain?: boolean }) {
  return (
    <div className={`aspect-[4/5] overflow-hidden ${plain ? "" : "rounded-lg border-8 border-b-28 border-white shadow-[0_14px_26px_-14px_rgb(15_23_41/.7)]"} ${className}`} style={{ background: "linear-gradient(#bcd3d6 0 62%, #9fb894 62%)" }}>
      <div className={`h-full w-full ${fx}`}><img src={fig("hero")} alt="" className="mt-[4%] w-full max-w-none scale-[1.28] origin-top" /></div>
    </div>
  );
}
