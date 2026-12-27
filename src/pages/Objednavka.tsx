import { Link, useParams } from "react-router-dom";
import Figure3D from "@/components/Figure3D";
import { sk } from "@/components/bits";
import { SIZES } from "@/lib/config";
import { fig } from "@/lib/content";
import { addWorkdays, eur, longDate } from "@/lib/pricing";
import { useStore } from "@/lib/store";

const FLOW = [["nova", "Objednávka prijatá", "Máme všetky údaje, nasleduje kontrola modelu."], ["kontrola", "Kontrola modelu", "Pozeráme tenké časti, stabilitu a farby."], ["tlac", "Tlač", "Figúrka rastie vrstvu po vrstve."], ["balenie", "Balenie", "Očistíme ju a zabalíme proti nárazu."], ["odoslana", "Odoslaná", "Balík je na ceste k vám."]] as const;

export default function Objednavka() {
  const { id } = useParams();
  const { orders, prices } = useStore();
  const o = orders.find((x) => x.id === id);
  if (!o) return <div className="wrap py-20"><h1 className="h-lg">Túto objednávku sme nenašli</h1><p className="mt-4 max-w-[50ch]">Otvorte odkaz z potvrdzovacieho e-mailu. V skúšobnej verzii sú objednávky uložené len v prehliadači, kde vznikli.</p><Link to="/kontakt" className="btn btn-main mt-6">Napísať nám</Link></div>;
  const s = SIZES.find((x) => x.id === o.options.size)!;
  const cur = o.status === "caka" ? 1 : o.status === "problem" ? -1 : FLOW.findIndex(([k]) => k === o.status);
  return (
    <div className="wrap grid gap-12 pt-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
      <div>
        {o.scene.figures.length || o.scene.glb ? <Figure3D spec={{ ...o.scene, baseText: o.options.size === "privesok" ? undefined : o.options.baseText }} label="Vaša figúrka" className="h-[25rem] bg-blush md:h-[34rem]" /> : <div className="bg-blush"><img src={fig(o.image)} alt="Figúrka" className="mx-auto h-[25rem] object-contain md:h-[34rem]" /></div>}
        <div className="shelf pt-3"><p className="font-display text-xl font-semibold">{sk(s.name)}, {s.cm} cm</p><p className="text-moss">{o.customer.address}</p></div>
      </div>
      <div>
        <h1 className="h-lg max-w-[14ch]">{o.status === "nova" ? "Ďakujeme, objednávku máme" : o.status === "odoslana" ? "Figúrka je na ceste" : "Na figúrke pracujeme"}</h1>
        <p className="mt-4 text-lg">Číslo objednávky <strong>{o.id}</strong>, spolu {eur(o.total)}. {o.status !== "odoslana" && <>Vyrobená bude najneskôr {longDate(addWorkdays(new Date(o.created), prices.daysMax))}.</>}</p>
        {o.options.payment === "transfer" && !o.paid && <p className="mt-4 border-l-4 border-berry pl-4">Čakáme na prevod {eur(o.total)}, variabilný symbol {o.id.slice(2)}. QR kód príde v potvrdzovacom e-maile.</p>}
        {o.options.payment === "cod" && <p className="mt-4 border-l-4 border-berry pl-4">Pred tlačou vám zavoláme na {o.customer.phone} a objednávku potvrdíme.</p>}
        {o.status === "caka" && <p className="mt-4 border-l-4 border-berry pl-4">Model sme museli upraviť. Skontrolujte e-mail a nový model schváľte, potom ho začneme tlačiť.</p>}
        {o.status === "problem" && <p className="mt-4 border-l-4 border-berry pl-4">Pri výrobe sa vyskytol problém. Ozveme sa vám s návrhom riešenia.</p>}
        <ol className="mt-9">
          {FLOW.map(([k, t, d], i) => {
            const h = o.history.find((x) => x.status === k);
            const st = i < cur || o.status === "odoslana" ? "done" : i === cur ? "now" : "next";
            return (
              <li key={k} className="relative flex gap-5 pb-7 last:pb-0" aria-current={st === "now" ? "step" : undefined}>
                {i < FLOW.length - 1 && <span className={`absolute top-6 left-[11px] h-full w-[3px] ${i < cur ? "bg-pine" : "bg-plaster"}`} aria-hidden />}
                <span className={`relative mt-1 h-6 w-6 shrink-0 rounded-full ${st === "done" ? "bg-pine" : st === "now" ? "bg-berry" : "border-3 border-[#b9c4bc] bg-mist"}`} aria-hidden />
                <div className={st === "next" ? "text-moss" : ""}><p className="font-display text-xl font-semibold">{t}</p>{st !== "next" && <p>{d}</p>}{h && <p className="text-sm text-moss">{longDate(h.at)}</p>}{k === "odoslana" && o.tracking && st !== "next" && <p className="font-semibold">Sledovacie číslo {o.tracking}</p>}</div>
              </li>
            );
          })}
        </ol>
        <p className="mt-9">Potrebujete niečo zmeniť? <Link className="link" to="/kontakt">Napíšte nám</Link> čo najskôr, po začatí tlače sa už model upraviť nedá.</p>
      </div>
    </div>
  );
}
