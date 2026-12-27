import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Field, PageHead, validEmail } from "@/components/bits";
import { BRAND } from "@/lib/config";
import { LIVE } from "@/lib/generator";
import { eur } from "@/lib/pricing";
import { actions, useStore } from "@/lib/store";

const Doc = ({ title, children }: { title: string; children: ReactNode }) => (
  <><PageHead title={title} /><div className="wrap prose-sk"><p className="border-l-4 border-berry pl-4 font-semibold">Návrh textu. Pred spustením ho musí skontrolovať právnik a doplniť údaje v hranatých zátvorkách.</p>{children}</div></>
);

export function Podmienky() {
  const { prices } = useStore();
  return (
    <Doc title="Obchodné podmienky">
      <h2>Kto predáva</h2><p>{BRAND.company}, {BRAND.address}, IČO {BRAND.ico}, e-mail {BRAND.email}, telefón {BRAND.phone}. Dozor vykonáva Slovenská obchodná inšpekcia.</p>
      <h2>Ako vzniká objednávka</h2><p>Zákazník nahrá fotku, pozrie si náhľad a 3D model, vyberie veľkosť a doplnky a objednávku odošle. Zmluva vznikne, keď predávajúci objednávku potvrdí e-mailom.</p>
      <h2>Model a podoba</h2><p>Figúrka je štylizovaná. Zákazník schvaľuje model pred zaplatením. Vytlačený kus sa môže mierne líšiť odtieňom farby a na povrchu vidno vrstvy tlače. Ak treba model pred tlačou podstatne zmeniť, zákazník ho schvaľuje znova.</p>
      <h2>Cena a platba</h2><p>Ceny sú konečné, s DPH. Platí sa kartou, prevodom alebo na dobierku pri tovare do {eur(prices.codMax)}.</p>
      <h2>Výroba a doručenie</h2><p>Výroba trvá {prices.daysMin} až {prices.daysMax} pracovných dní od prijatia platby. Pri dobierke od telefonického potvrdenia.</p>
      <h2>Odstúpenie od zmluvy</h2><p>Figúrka je vyrobená na mieru podľa zákazníka, preto pri nej neplatí právo odstúpiť od zmluvy do 14 dní bez dôvodu. Na ostatné prípady slúži <Link to="/odstupenie" className="link">online formulár</Link>.</p>
      <h2>Čo nevyrábame</h2><ul><li>postavy z filmov, hier a komiksov bez súhlasu autora</li><li>nahé, násilné alebo urážlivé motívy</li><li>podobu človeka, ktorý s tým nesúhlasí</li></ul>
    </Doc>
  );
}

export function Sukromie() {
  return (
    <Doc title="Ochrana súkromia">
      <h2>Čo spracúvame</h2><p>Fotku, model figúrky, meno, e-mail, telefón a adresu doručenia. Fotku používame len na výrobu modelu.</p>
      <h2>Ako dlho</h2><ul><li>fotka a model bez objednávky: 7 dní</li><li>fotka a model s objednávkou: 60 dní po doručení, kvôli reklamácii</li><li>faktúry: podľa zákona o účtovníctve</li></ul>
      <h2>Komu údaje posielame</h2><p>Generátoru 3D modelov [názov a sídlo], platobnej bráne [názov], dopravcovi [názov] a poskytovateľovi hostingu [názov]. S každým máme zmluvu o spracúvaní údajov.</p>
      <h2>Fotky detí</h2><p>Fotku dieťaťa môže nahrať len jeho rodič alebo človek so súhlasom rodiča.</p>
      <h2>Ukážky práce</h2><p>Vašu figúrku nezverejníme, kým nám na to nedáte samostatný súhlas.</p>
      <h2>Vaše práva</h2><p>Môžete žiadať prístup k údajom, opravu, vymazanie aj obmedzenie. Napíšte na {BRAND.email}. Sťažnosť môžete podať Úradu na ochranu osobných údajov SR.</p>
      <h2>Skúšobná verzia</h2><p>{LIVE ? "Fotku zmenšíme, odstránime z nej polohu a pošleme ju generátoru Meshy. Sami si uložíme náhľad, model a e-mail, ktorý k nemu zadáte. Na vymazanie nám zatiaľ napíšte, automatické mazanie ešte nebeží." : "Táto ukážka fotku nikam neposiela. Spracuje ju váš prehliadač a po zatvorení stránky zmizne."} Skúšobné objednávky a správy ostávajú uložené vo vašom prehliadači, kým ich nezmažete.</p>
    </Doc>
  );
}

export function Reklamacie() {
  return (
    <Doc title="Reklamácie">
      <h2>Prišla poškodená alebo iná</h2><p>Odfoťte figúrku aj obal a pošlite nám číslo objednávky cez <Link to="/kontakt" className="link">kontakt</Link>. Vytlačíme novú alebo vrátime peniaze.</p>
      <h2>Čo nie je chyba</h2><ul><li>jemné vodorovné vrstvy na povrchu</li><li>malý rozdiel v odtieni oproti obrazovke</li><li>podoba, ktorú ste schválili v 3D modeli</li></ul>
      <h2>Starostlivosť</h2><p>Figúrka je dekorácia. Nenechávajte ju v rozpálenom aute ani na radiátore, plast mäkne. Prach utrite suchou handričkou.</p>
      <h2>Lehota</h2><p>Reklamáciu vybavíme v zákonnej lehote [doplniť] a o výsledku vám napíšeme.</p>
    </Doc>
  );
}

/** Funkcia odstúpenia: bez prihlásenia, s potvrdením v druhom kroku */
export function Odstupenie() {
  const [v, setV] = useState({ name: "", order: "", email: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [step, setStep] = useState<"form" | "confirm" | "done">("form");
  const [at, setAt] = useState("");
  const next = (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (v.name.trim().length < 3) er.name = "Napíšte meno a priezvisko z objednávky.";
    if (!v.order.trim()) er.order = "Napíšte číslo objednávky, napríklad D-1043.";
    if (!validEmail(v.email)) er.email = "Skontrolujte e-mail, pošleme naň potvrdenie.";
    setErrs(er);
    if (!Object.keys(er).length) setStep("confirm");
  };
  const f = (k: keyof typeof v, l: string, type = "text") => <Field id={k} label={l} error={errs[k]}><input id={k} type={type} className="field" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} aria-invalid={!!errs[k]} /></Field>;
  return (
    <>
      <PageHead title="Odstúpiť od zmluvy" lead="Vyplňte tri údaje a odstúpenie potvrďte. Dôvod uvádzať nemusíte." />
      <div className="wrap max-w-[44rem]! space-y-6">
        <p className="border-l-4 border-pine pl-4">Pri figúrke vyrobenej na mieru právo odstúpiť bez dôvodu neplatí. Ak prišla poškodená, použite <Link to="/reklamacie" className="link">reklamáciu</Link>.</p>
        {step === "form" && <form onSubmit={next} noValidate className="space-y-5">{f("name", "Meno a priezvisko")}{f("order", "Číslo objednávky")}{f("email", "E-mail na potvrdenie", "email")}<button className="btn btn-main">Pokračovať</button></form>}
        {step === "confirm" && <div className="bg-blush p-8"><h2 className="h-md">Naozaj odstupujete od zmluvy?</h2><p className="mt-3">Objednávka {v.order}, {v.name}, potvrdenie na {v.email}.</p><div className="mt-6 flex flex-wrap gap-3"><button className="btn btn-main" onClick={() => { actions.addInquiry({ kind: "odstupenie", name: v.name, email: v.email, text: `Odstúpenie od zmluvy, objednávka ${v.order}` }); setAt(new Date().toLocaleString("sk-SK")); setStep("done"); }}>Potvrdiť odstúpenie od zmluvy</button><button className="btn btn-quiet" onClick={() => setStep("form")}>Späť</button></div></div>}
        {step === "done" && <div role="status" className="bg-blush p-8"><h2 className="h-md">Odstúpenie sme zaznamenali</h2><p className="mt-3">Prijaté {at}, objednávka {v.order}. V ostrej verzii príde potvrdenie s týmto časom na {v.email}.</p></div>}
      </div>
    </>
  );
}
