import { useState } from "react";
import { Link } from "react-router-dom";
import Figure3D from "@/components/Figure3D";
import Scale from "@/components/Scale";
import { Faqs, sk } from "@/components/bits";
import { BRAND, REAL_PAIRS, REVIEWS, type SizeId } from "@/lib/config";
import { FAQ, SEGMENTS, asset, fig } from "@/lib/content";
import { eur } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import { SAMPLES } from "@/three/samples";
import type { HairStyle } from "@/three/spec";

const TOPS = [["#b3264a", "malinové"], ["#e2a233", "horčicové"], ["#3f7d6d", "zelené"], ["#3b5f8a", "modré"]] as const;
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
      <section className="relative overflow-hidden">
        <div className="absolute inset-y-0 right-0 hidden w-[51%] bg-blush lg:block" aria-hidden />
        <div className="wrap relative grid items-center lg:min-h-[41rem] lg:grid-cols-[1.02fr_1fr]">
          <div className="relative z-10 py-10 lg:py-14 lg:pr-12">
            <h1 className="h-xl max-w-[9.5ch]">Z vašej fotky spravíme figúrku</h1>
            <p className="mt-6 max-w-[42ch] text-xl leading-relaxed">Nahrajte fotku a o chvíľu uvidíte, ako bude vyzerať. Keď sa vám zapáči, vytlačíme ju vo farbe a pošleme domov.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link to="/vytvorit" className="btn btn-main text-lg">Vytvoriť náhľad zadarmo</Link>
              <p className="max-w-[26ch]">Od {eur(prices.privesok)}, hotová za {prices.daysMin} až {prices.daysMax} pracovných dní</p>
            </div>
          </div>
          <div className="-mx-5 bg-blush px-5 pb-6 lg:mx-0 lg:bg-transparent lg:px-0">
            <Figure3D spec={hero} print poster={fig("hero")} label="Kučeravá figúrka s okuliarmi, ktorá máva" className="mx-auto h-[25rem] sm:h-[31rem] lg:h-[33rem]" />
            <div className="relative flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
              <div role="radiogroup" aria-label="Farba trička" className="flex items-center gap-1">
                <span className="mr-1.5 font-semibold">Tričko</span>
                {TOPS.map(([c, n], i) => (
                  <button key={c} role="radio" aria-checked={top === i} aria-label={n} onClick={() => setTop(i)} className="grid h-11 w-10 place-items-center">
                    <span className={`block h-7 w-7 rounded-full ${top === i ? "ring-3 ring-pine ring-offset-3 ring-offset-blush" : ""}`} style={{ background: c }} />
                  </button>
                ))}
              </div>
              <div role="radiogroup" aria-label="Vlasy" className="flex items-center gap-3">
                <span className="font-semibold">Vlasy</span>
                {HAIRS.map(([id, , n], i) => <button key={id} role="radio" aria-checked={hair === i} onClick={() => setHair(i)} className={`min-h-11 underline-offset-6 ${hair === i ? "font-semibold underline decoration-2" : "hover:underline"}`}>{n}</button>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pt-20 md:pt-28" aria-labelledby="pre-koho">
        <div className="wrap"><h2 id="pre-koho" className="h-lg max-w-[16ch]">Koho by ste si postavili na poličku?</h2></div>
        <div className="mt-8 overflow-x-auto [scrollbar-width:thin]" tabIndex={0} role="group" aria-label="Ukážky figúrok, posúvajte do strany">
          <ul className="mx-auto flex w-max min-w-full px-5 md:grid md:w-[min(1400px,100%)] md:min-w-0 md:grid-cols-[1.25fr_1fr_1fr_1fr_1fr]">
            {SEGMENTS.map((s) => (
              <li key={s.slug} className="w-60 md:w-auto">
                <Link to={`/${s.slug}`} className="group block">
                  <div className="flex h-72 items-end justify-center md:h-[21rem]"><img src={fig(s.img)} alt={s.alt} loading="lazy" width={s.img === "svadba" ? 900 : 800} height={1000} className="-mb-2 h-[96%] w-auto max-w-none md:h-auto md:max-h-[96%] md:w-full md:object-contain md:object-bottom" /></div>
                  <div className="shelf relative bg-mist px-3 pt-4">
                    <h3 className="text-2xl group-hover:text-berry group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{s.shelf}</h3>
                    <p className="mt-1.5 pb-2 text-moss">{s.shelfNote}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {REAL_PAIRS.length > 0 && (
        <section className="wrap pt-24">
          <h2 className="h-lg">Fotka a figúrka z nej</h2>
          <ul className="mt-8 grid gap-10 md:grid-cols-2">{REAL_PAIRS.map((p) => <li key={p.label}><div className="grid grid-cols-2"><img src={p.photo} alt={`Fotka: ${p.label}`} /><img src={p.figure} alt={`Figúrka: ${p.label}`} /></div><p className="shelf pt-3">{p.label}</p></li>)}</ul>
        </section>
      )}

      <section className="mt-24 bg-pine text-mist md:mt-32" aria-labelledby="ako">
        <div className="wrap py-16 md:py-24">
          <h2 id="ako" className="h-lg">Od fotky po balík</h2>
          <ol className="mt-12 grid gap-14 md:grid-cols-3 md:gap-10">
            {[
              ["1. Nahráte fotku", "Najlepšie jednu ostrú, kde je dobre vidno tvár. Zadarmo pripravíme tri náhľady denne.", <PhotoFrame key="a" className="h-56 rotate-[-4deg]" />],
              ["2. Schválite model", "Otočíte si ho zo všetkých strán, vyberiete veľkosť a text na podstavec. Platíte až potom.", <img key="b" src={fig("hero")} alt="Hotový model figúrky" className="h-72" loading="lazy" />],
              ["3. Vytlačíme a pošleme", "Pred tlačou model skontroluje človek. Figúrka rastie po vrstvách niekoľko hodín.", <img key="c" src={fig("tlac")} alt="Príšerka vytlačená do polovice, nad ňou tryska tlačiarne" className="h-72" loading="lazy" />],
            ].map(([t, d, img]) => (
              <li key={t as string} className="flex flex-col">
                <div className="flex h-72 items-end justify-center bg-blush pb-1">{img}</div>
                <h3 className="mt-6 text-[1.65rem]">{t}</h3>
                <p className="mt-2 max-w-[38ch] text-mist/90">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap pt-24 md:pt-32" aria-labelledby="velkost">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <h2 id="velkost" className="h-lg max-w-[16ch]">{sk("Veľkosti v skutočnom pomere")}</h2>
          <p className="max-w-[36ch]">V cene je farebná tlač aj podstavec. Text naň stojí {eur(prices.baseText)}, druhá postava {prices.secondPct} % z ceny.</p>
        </div>
        <Scale value={size} onChange={setSize} />
        <div className="mt-6 flex flex-wrap gap-4">
          <Link to={`/vytvorit?velkost=${size}`} className="btn btn-main">Pokračovať s touto veľkosťou</Link>
          <Link to="/cennik" className="btn btn-quiet">Celý cenník</Link>
        </div>
      </section>

      <section className="wrap grid gap-12 pt-24 md:pt-32 lg:grid-cols-[1fr_1.5fr] lg:gap-20" aria-labelledby="fotka">
        <div>
          <h2 id="fotka" className="h-lg">Aká fotka funguje</h2>
          <p className="mt-5 max-w-[40ch] text-lg">Model je len taký dobrý ako fotka. Stačí mobil a okno. Ak je snímka príliš tmavá alebo malá, upozorníme vás hneď po nahratí.</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
          {([["Ostrá tvár spredu", true, ""], ["Celá hlava aj s vlasmi", true, "scale-[.8] origin-bottom"], ["Rozmazaná", false, "blur-[5px]"], ["Proti svetlu", false, "brightness-[.22]"]] as const).map(([t, ok, fx]) => (
            <li key={t}>
              <div className="overflow-hidden"><PhotoFrame plain fx={fx} className="w-full" /></div>
              <p className={`mt-3 flex gap-2 font-semibold ${ok ? "" : "text-berry"}`}><svg viewBox="0 0 20 20" className="mt-1 h-5 w-5 shrink-0" aria-hidden><path d={ok ? "M3 10.500 8 15.500 17 5" : "M4 4l12 12M16 4 4 16"} fill="none" stroke="currentColor" strokeWidth="2.6" /></svg><span><span className="sr-only">{ok ? "Vhodná: " : "Nevhodná: "}</span>{t}</span></p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-24 grid bg-blush md:mt-32 lg:grid-cols-[1.35fr_1fr]" aria-labelledby="vrstvy">
        <img src={fig("detail")} alt="Zväčšený detail figúrky, na ktorom vidno vodorovné vrstvy tlače" loading="lazy" className="h-full max-h-[34rem] w-full object-cover" />
        <div className="flex flex-col justify-center px-6 py-12 md:px-14">
          <h2 id="vrstvy" className="h-lg max-w-[12ch]">Zblízka uvidíte vrstvy</h2>
          <p className="mt-5 max-w-[44ch] text-lg">Tlačíme z farebného plastu, vrstvu po vrstve. Na dotyk cítiť jemné ryhy, podobne ako na dreve letokruhy. Drobné črty preto zjednodušujeme a tvár kreslíme čistými tvarmi.</p>
          <p className="mt-4 max-w-[44ch] text-lg">Obrázky na tejto stránke sú počítačové modely. Fotografie vytlačených kusov doplníme.</p>
        </div>
      </section>

      {REVIEWS.length >= 5 && (
        <section className="wrap pt-24"><h2 className="h-lg">Čo píšu zákazníci</h2><ul className="mt-8 grid gap-8 md:grid-cols-3">{REVIEWS.map((r) => <li key={r.name + r.text}><p className="text-lg">{r.text}</p><p className="mt-2 text-moss">{r.name}</p></li>)}</ul></section>
      )}

      <section className="wrap grid gap-8 pt-24 md:pt-32 lg:grid-cols-[1fr_1.7fr] lg:gap-16" aria-labelledby="otazky">
        <div><h2 id="otazky" className="h-lg">Než pošlete fotku</h2><p className="mt-5"><Link to="/faq" className="link">Všetky otázky</Link></p></div>
        <Faqs items={FAQ.slice(0, 5)} />
      </section>

      <section className="wrap pt-24 md:pt-32">
        <div className="grid items-end gap-4 md:grid-cols-[1.3fr_1fr]">
          <div className="pb-10">
            <h2 className="h-xl max-w-[11ch]">Skúste to s vlastnou fotkou</h2>
            <div className="mt-8 flex flex-wrap items-center gap-6"><Link to="/vytvorit" className="btn btn-main text-lg">Vytvoriť náhľad zadarmo</Link><p>Radšej sa spýtate? <Link className="link" to="/kontakt">Napíšte alebo zavolajte {BRAND.phone}</Link></p></div>
          </div>
          <img src={fig("dedko")} alt="Figúrka dedka s bielou bradou a okuliarmi" loading="lazy" className="mx-auto h-80 md:h-[27rem]" />
        </div>
        <div className="shelf" />
      </section>
      <link rel="preload" as="image" href={asset("figurky/hero.webp")} />
    </>
  );
}

/** Zástupná „fotka“: výrez ukážkového modelu v ráme. Nahradí ju skutočná snímka. */
function PhotoFrame({ className = "", fx = "", plain }: { className?: string; fx?: string; plain?: boolean }) {
  return (
    <div className={`aspect-[4/5] overflow-hidden ${plain ? "" : "border-8 border-b-28 border-white shadow-[0_14px_26px_-14px_rgb(31_59_52/.7)]"} ${className}`} style={{ background: "linear-gradient(#bcd3d6 0 62%, #9fb894 62%)" }}>
      <div className={`h-full w-full ${fx}`}><img src={fig("hero")} alt="" className="mt-[4%] w-full max-w-none scale-[1.28] origin-top" /></div>
    </div>
  );
}
