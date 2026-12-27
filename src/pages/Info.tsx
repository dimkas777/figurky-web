import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Scale from "@/components/Scale";
import { Faqs, Field, PageHead, validEmail } from "@/components/bits";
import { BRAND, SIZES, filled, type SizeId } from "@/lib/config";
import { FAQ, fig } from "@/lib/content";
import { track } from "@/lib/analytics";
import { eur, quote } from "@/lib/pricing";
import { actions, useStore } from "@/lib/store";

const GALLERY = [["svadba", "Eva a Marek", "Svadobný pár", "Svadba", "/svadba", "#e23b74"], ["pes", "Bruno", "Pes so škvrnou na čele", "Zvieratá", "/zvierata", "#f68a1e"], ["kresba", "Bublák", "Postavička z detskej kresby", "Deti", "/deti", "#27a567"], ["rytier", "Sir Tomáš", "Rytier s korunou a mečom", "Hrdinovia", "/postavy", "#964fd8"], ["dedko", "Dedko Jano", "Darček k sedemdesiatke", "Rodina", "/vytvorit", "#2b7bd6"], ["macka", "Micka", "Sivá mačka s bielymi labkami", "Zvieratá", "/zvierata", "#10b5cb"], ["dievca", "Nela, 6 rokov", "Prvý školský deň", "Deti", "/deti", "#f2b81f"], ["maskot", "Stavbár", "Maskot stavebnej firmy", "Firmy", "/firmy", "#f68a1e"], ["hero", "Najlepší brat", "Kučery a okuliare", "Rodina", "/vytvorit", "#10b5cb"]];

export function Galeria() {
  const [f, setF] = useState("Všetko");
  const cats = ["Všetko", ...new Set(GALLERY.map((g) => g[3]))];
  const list = GALLERY.filter((g) => f === "Všetko" || g[3] === f);
  return (
    <>
      <PageHead title="Galéria ukážok" lead="Počítačové modely, na ktorých vidno štýl a farby. Mená sú vymyslené. Fotografie vytlačených kusov pribudnú po prvých objednávkach." />
      <div className="wrap">
        <div role="radiogroup" aria-label="Téma" className="flex flex-wrap justify-center gap-x-6">{cats.map((c) => <button key={c} role="radio" aria-checked={f === c} onClick={() => setF(c)} className={`min-h-11 text-lg ${f === c ? "font-semibold underline decoration-2 underline-offset-8" : "hover:underline"}`}>{c}</button>)}</div>
        <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
          {list.map(([img, name, note, , to, color]) => (
            <li key={img}><Link to={to} className="tint block h-full overflow-hidden hover:shadow-lift" style={{ "--c": color } as React.CSSProperties}><img src={fig(img)} alt={note} loading="lazy" className="mx-auto h-52 object-contain pt-4 sm:h-72" /><div className="px-5 pt-3 pb-5"><p className="font-display text-xl font-extrabold md:text-2xl">{name}</p><p className="text-slate">{note}</p></div></Link></li>
          ))}
        </ul>
        <Link to="/vytvorit" className="btn btn-main mx-auto mt-12 flex w-fit">Vytvoriť náhľad zadarmo</Link>
      </div>
    </>
  );
}

export function Cennik() {
  const { prices } = useStore();
  const [size, setSize] = useState<SizeId>("m");
  const [two, setTwo] = useState(false);
  const [text, setText] = useState(true);
  const [fast, setFast] = useState(false);
  const q = quote(prices, { size, people: two && size !== "privesok" ? 2 : 1, baseText: text ? "x" : "", express: fast, delivery: "packeta", payment: "card" });
  const row = (a: string, b: string, c?: string) => <tr key={a} className="border-t border-navy/30"><th scope="row" className="py-3 pr-4 text-left font-semibold">{a}{c && <span className="block font-normal text-slate">{c}</span>}</th><td className="py-3 text-right align-top font-semibold whitespace-nowrap">{b}</td></tr>;
  return (
    <>
      <PageHead title="Koľko stojí figúrka" lead="Ceny sú s DPH a platia za jednu postavu vrátane farebnej tlače. Náhľad aj 3D model sú zadarmo." />
      <section className="wrap" aria-label="Veľkosti"><div className="card p-4 pt-6 md:p-10"><Scale value={size} onChange={(s) => setSize(s)} /></div></section>
      <section className="wrap mt-16 grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <div>
          <h2 className="h-md">Spočítajte si cenu</h2>
          <div className="mt-4 space-y-2">
            {([["Druhá postava na podstavci", two, setTwo, size === "privesok"], ["Text na podstavci", text, setText, size === "privesok"], ["Prednostná výroba", fast, setFast, false]] as const).map(([t, v, set, off]) => <label key={t} className={`flex min-h-11 items-center gap-3 ${off ? "text-slate" : ""}`}><input type="checkbox" className="h-5 w-5 accent-teal" disabled={off} checked={v && !off} onChange={(e) => set(e.target.checked)} />{t}</label>)}
          </div>
          <p className="shelf mt-5 pt-4" aria-live="polite"><span className="block font-display text-5xl font-black">{eur(q.total)}</span><span className="text-slate">{SIZES.find((s) => s.id === size)!.name} figúrka s doručením na výdajné miesto</span></p>
          <Link to={`/vytvorit?velkost=${size}`} className="btn btn-main mt-6">Vytvoriť náhľad zadarmo</Link>
        </div>
        <div className="space-y-10">
          <table className="w-full"><caption className="h-md mb-3 text-left font-display">Príplatky</caption><tbody>
            {row("Druhá postava", `+${prices.secondPct} %`, "z ceny zvolenej veľkosti")}{row("Text na podstavci", `+${eur(prices.baseText)}`, "meno, dátum alebo krátky odkaz")}{row("Prednostná výroba", `+${eur(prices.express)}`)}{row("Tri a viac postáv, séria od 10 kusov", "na mieru")}
          </tbody></table>
          <table className="w-full"><caption className="h-md mb-3 text-left font-display">Doprava a platba</caption><tbody>
            {row("Výdajné miesto Packeta", eur(prices.packeta), `zadarmo od ${eur(prices.freeFrom)}`)}{row("Kuriér na adresu", eur(prices.courier))}{row("Osobný odber", "zadarmo", filled(BRAND.pickup) ? BRAND.pickup : "adresu doplníme")}{row("Dobierka", `+${eur(prices.cod)}`, `pri tovare do ${eur(prices.codMax)}`)}
          </tbody></table>
        </div>
      </section>
    </>
  );
}

export function Faq() {
  return <><PageHead title="Časté otázky" /><div className="wrap max-w-[60rem]!"><Faqs items={FAQ} /><p className="mt-10 text-lg">Nenašli ste odpoveď? <Link className="link" to="/kontakt">Napíšte nám</Link>.</p></div></>;
}

export function Kontakt() {
  const [q] = useSearchParams();
  const [firma, setFirma] = useState(q.get("typ") === "firma");
  const [v, setV] = useState({ name: "", email: "", text: "", count: "", date: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (v.name.trim().length < 2) er.name = firma ? "Napíšte názov firmy a meno." : "Napíšte svoje meno.";
    if (!validEmail(v.email)) er.email = "Skontrolujte e-mail, napríklad jana@priklad.sk.";
    if (v.text.trim().length < 10) er.text = "Napíšte aspoň jednu vetu o tom, čo potrebujete.";
    setErrs(er);
    const first = Object.keys(er)[0];
    if (first) return document.getElementById(first)?.focus();
    actions.addInquiry({ kind: firma ? "firma" : "kontakt", name: v.name, email: v.email, text: [firma && v.count ? `Počet: ${v.count}` : "", firma && v.date ? `Termín: ${v.date}` : "", v.text].filter(Boolean).join(". ") });
    track("inquiry", { kind: firma ? "firma" : "kontakt" });
    setSent(true);
  };
  const on = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  return (
    <>
      <PageHead title={firma ? "Dopyt pre firmu" : "Napíšte nám"} lead={firma ? "Popíšte maskota alebo darček. Ozveme sa s cenou a termínom." : "Kresba, tri postavy alebo netradičné zviera. Pozrie sa na to človek."} />
      <div className="wrap grid gap-14 lg:grid-cols-[1.4fr_1fr]">
        {sent ? (
          <div role="status" className="card p-8 md:p-12"><h2 className="h-md">Správa je uložená</h2><p className="mt-3 max-w-[48ch]">V skúšobnej verzii ju nájdete v administrácii, e-mail sa neposiela. V ostrej verzii príde vám aj nám.</p><button className="btn btn-quiet mt-6" onClick={() => { setSent(false); setV({ ...v, text: "" }); }}>Napísať ďalšiu</button></div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5">
            <div role="radiogroup" aria-label="Typ správy" className="grid grid-cols-2 gap-3">{[[false, "Som zákazník"], [true, "Píšem za firmu"]].map(([b, t]) => <button key={String(t)} type="button" role="radio" aria-checked={firma === b} className="choice font-semibold" onClick={() => setFirma(b as boolean)}>{t}</button>)}</div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="name" label={firma ? "Firma a meno" : "Meno"} error={errs.name}><input id="name" className="field" autoComplete={firma ? "organization" : "name"} value={v.name} onChange={on("name")} aria-invalid={!!errs.name} /></Field>
              <Field id="email" label="E-mail" error={errs.email}><input id="email" type="email" className="field" autoComplete="email" value={v.email} onChange={on("email")} aria-invalid={!!errs.email} /></Field>
              {firma && <><Field id="count" label="Počet kusov"><input id="count" className="field" inputMode="numeric" value={v.count} onChange={on("count")} /></Field><Field id="date" label="Dokedy to má byť hotové"><input id="date" type="date" className="field" value={v.date} onChange={on("date")} /></Field></>}
            </div>
            <Field id="text" label="Čo potrebujete?" error={errs.text} hint="Fotku alebo kresbu si od vás vypýtame v odpovedi."><textarea id="text" rows={6} className="field" value={v.text} onChange={on("text")} aria-invalid={!!errs.text} /></Field>
            <button className="btn btn-main w-full sm:w-auto">{firma ? "Poslať dopyt" : "Poslať správu"}</button>
          </form>
        )}
        <address className="space-y-5 not-italic">
          {([["Telefón", BRAND.phone], ["E-mail", BRAND.email], ["Osobný odber", BRAND.pickup]] as const).filter(([, v]) => filled(v)).map(([t, v]) => <p key={t}><span className="block font-semibold">{t}</span>{v}</p>)}
          <p><span className="block font-semibold">Kto figúrky vyrába</span>{BRAND.name}, <a className="link" href="https://www.techlabkids.sk">techlabkids.sk</a></p>
        </address>
      </div>
    </>
  );
}

export function NotFound() {
  return <div className="wrap grid items-end gap-6 pt-16 md:grid-cols-2"><div className="pb-14"><h1 className="h-lg">Táto stránka tu nie je</h1><p className="mt-4">Možno sa zmenila adresa. Skúste úvodnú stránku alebo galériu.</p><div className="mt-6 flex flex-wrap gap-4"><Link to="/" className="btn btn-main">Na úvod</Link><Link to="/galeria" className="btn btn-quiet">Do galérie</Link></div></div><img src={fig("kresba")} alt="Zelená príšerka s tromi očami" className="mx-auto h-96" /></div>;
}
