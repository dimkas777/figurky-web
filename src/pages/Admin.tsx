import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { DEFAULT_PRICES, SIZES, type Prices } from "@/lib/config";
import { fig } from "@/lib/content";
import { eur, longDate } from "@/lib/pricing";
import { STATUSES, STATUS_LABEL, actions, useStore, type Order, type Status } from "@/lib/store";

const img = (o: Order) => (/^(data:|https?:|\/)/.test(o.image) ? o.image : fig(o.image));
const PAY = { card: "Karta", transfer: "Prevod", cod: "Dobierka" };
const LABELS: [keyof Prices, string, string][] = [["privesok", "Prívesok 6 cm", "€"], ["s", "Malá 10 cm", "€"], ["m", "Stredná 15 cm", "€"], ["l", "Veľká 20 cm", "€"], ["secondPct", "Druhá postava", "%"], ["baseText", "Text na podstavci", "€"], ["express", "Prednostná výroba", "€"], ["packeta", "Packeta", "€"], ["courier", "Kuriér", "€"], ["freeFrom", "Doprava zadarmo od", "€"], ["cod", "Dobierka", "€"], ["codMax", "Dobierka do sumy", "€"], ["daysMin", "Výroba od", "dní"], ["daysMax", "Výroba do", "dní"]];

export default function Admin() {
  const { orders, inquiries } = useStore();
  const [tab, setTab] = useState<"orders" | "msgs" | "prices">("orders");
  const [open, setOpen] = useState<string | null>(null);
  const [owner, setOwner] = useState(true);
  const [sure, setSure] = useState(false);
  const cur = orders.find((o) => o.id === open);
  return (
    <div className="px-5 pt-8 pb-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="h-lg">Administrácia</h1><p className="mt-2 max-w-[62ch] text-slate">Ukážka bez prihlásenia. Prvých päť objednávok je vymyslených, nové pribudnú po dokončení objednávky na webe.</p></div>
        <label className="flex items-center gap-3">Rola <select className="field w-auto" value={owner ? "a" : "o"} onChange={(e) => { setOwner(e.target.value === "a"); if (e.target.value !== "a" && tab === "prices") setTab("orders"); }}><option value="a">Administrátor</option><option value="o">Operátor</option></select></label>
      </div>
      <div role="tablist" className="mt-7 flex gap-7 border-b-2 border-line">
        {([["orders", `Objednávky (${orders.length})`], ["msgs", `Správy (${inquiries.length})`], ...(owner ? [["prices", "Ceny"]] : [])] as [typeof tab, string][]).map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-11 text-lg ${tab === k ? "font-semibold text-teal" : ""}`}>{t}</button>)}
      </div>

      {tab === "orders" && (
        <div className="mt-6 flex snap-x gap-4 overflow-x-auto pb-4" tabIndex={0} role="group" aria-label="Objednávky podľa stavu">
          {STATUSES.map((s) => {
            const list = orders.filter((o) => o.status === s);
            return (
              <section key={s} className="w-64 shrink-0 snap-start rounded-3xl bg-[#e9ecf1] p-3" aria-label={STATUS_LABEL[s]} onDragOver={(e) => e.preventDefault()} onDrop={(e) => actions.setStatus(e.dataTransfer.getData("text"), s)}>
                <h2 className="flex justify-between px-1 pb-3 font-sans text-base font-semibold tracking-normal">{STATUS_LABEL[s]}<span>{list.length}</span></h2>
                <ul className="min-h-24 space-y-3">
                  {list.map((o) => (
                    <li key={o.id} draggable onDragStart={(e) => e.dataTransfer.setData("text", o.id)}>
                      <button onClick={() => setOpen(o.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-2 text-left hover:ring-2 hover:ring-navy"><img src={img(o)} alt="" className="h-20 w-16 bg-ice object-contain" /><span className="min-w-0 text-sm"><span className="block font-semibold">{o.id}</span><span className="block truncate">{o.customer.name}</span><span className="block text-slate">{SIZES.find((x) => x.id === o.options.size)!.cm} cm{owner && `, ${eur(o.total)}`}</span>{!o.paid && <span className="block font-semibold text-danger">Nezaplatená</span>}</span></button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {tab === "msgs" && (inquiries.length ? <ul className="mt-6 max-w-3xl">{inquiries.map((q) => <li key={q.id} className="border-b border-navy/30 py-5"><p className="font-semibold">{q.name}, {q.email}</p><p className="text-sm text-slate">{{ firma: "Dopyt firmy", kontakt: "Kontakt", odstupenie: "Odstúpenie od zmluvy" }[q.kind]}, {longDate(q.at)}</p><p className="mt-2 whitespace-pre-line">{q.text}</p></li>)}</ul> : <p className="mt-8">Zatiaľ žiadne správy. Vyskúšajte <Link to="/kontakt" className="link">kontaktný formulár</Link>.</p>)}
      {tab === "prices" && owner && <PriceForm />}
      {cur && <Detail o={cur} owner={owner} onClose={() => setOpen(null)} />}
      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2" role="status">
        {sure ? <><p>Vymazať vaše skúšobné objednávky, správy a zmeny cien?</p><button className="link min-h-11 font-semibold text-danger" onClick={() => { actions.reset(); setSure(false); }}>Vymazať</button><button className="link min-h-11" onClick={() => setSure(false)}>Ponechať</button></> : <button className="link min-h-11 text-slate" onClick={() => setSure(true)}>Obnoviť skúšobné údaje</button>}
      </div>
    </div>
  );
}

function PriceForm() {
  const { prices } = useStore();
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(prices).map(([k, n]) => [k, String(n).replace(".", ",")])));
  const [msg, setMsg] = useState("");
  return (
    <form className="mt-6 max-w-3xl" onSubmit={(e) => {
      e.preventDefault();
      const out: Partial<Prices> = {};
      for (const [k, t] of LABELS) { const n = Number(v[k].replace(",", ".")); if (!v[k].trim() || !Number.isFinite(n) || n < 0) { setMsg(`Skontrolujte pole ${t}.`); return; } out[k] = n; }
      actions.setPrices(out); setMsg("Ceny sú uložené a platia na celom webe.");
    }}>
      <div className="grid gap-x-10 gap-y-4 sm:grid-cols-2">{LABELS.map(([k, t, u]) => <label key={k} className="flex items-center justify-between gap-4">{t}<span className="flex items-center gap-2"><input className="field w-24 text-right" inputMode="decimal" value={v[k]} onChange={(e) => { setV({ ...v, [k]: e.target.value }); setMsg(""); }} /><span className="w-8">{u}</span></span></label>)}</div>
      <div className="mt-8 flex flex-wrap items-center gap-5"><button className="btn btn-main">Uložiť ceny</button><button type="button" className="link min-h-11" onClick={() => { actions.setPrices(DEFAULT_PRICES); setV(Object.fromEntries(Object.entries(DEFAULT_PRICES).map(([k, n]) => [k, String(n).replace(".", ",")]))); setMsg("Vrátené pôvodné ceny."); }}>Vrátiť pôvodné</button><p role="status" className="font-semibold">{msg}</p></div>
    </form>
  );
}

function Detail({ o, owner, onClose }: { o: Order; owner: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const s = SIZES.find((x) => x.id === o.options.size)!;
  const rows: [string, string][] = [["Zákazník", o.customer.name], ["Kontakt", `${o.customer.phone}, ${o.customer.email}`], ["Doručenie", o.customer.address], ["Figúrka", `${s.name}, ${s.cm} cm${o.options.people === 2 ? ", dve postavy" : ""}`], ["Podstavec", o.options.baseText || "bez textu"], ["Výroba", o.options.express ? "prednostná" : "bežná"], ...(owner ? [["Suma", `${eur(o.total)}, ${PAY[o.options.payment]}`] as [string, string]] : []), ...(o.note ? [["Poznámka", o.note] as [string, string]] : [])];
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }} className="m-auto w-[min(56rem,calc(100%-2rem))] rounded-[2rem] bg-paper p-0 text-navy backdrop:bg-navy/60" aria-label={`Objednávka ${o.id}`}>
      <div className="grid md:grid-cols-[1fr_1.4fr]">
        <div className="flex items-end justify-center bg-ice"><img src={img(o)} alt="Model figúrky" className="h-64 object-contain md:h-[30rem]" /></div>
        <div className="p-6 md:p-8">
          <div className="flex items-start justify-between gap-4"><h2 className="h-md">Objednávka {o.id}</h2><button className="link min-h-11" onClick={() => ref.current?.close()}>Zavrieť</button></div>
          <dl className="mt-4 space-y-2">{rows.map(([a, b]) => <div key={a} className="grid grid-cols-[6.5rem_1fr] gap-3"><dt className="text-slate">{a}</dt><dd className="break-words">{b}</dd></div>)}</dl>
          <label className="mt-6 block font-semibold">Stav<select className="field mt-1.5 font-normal" value={o.status} onChange={(e) => actions.setStatus(o.id, e.target.value as Status)}>{STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}</select></label>
          <div className="mt-5 flex flex-wrap gap-3">
            {!o.paid && <button className="btn btn-main" onClick={() => actions.patchOrder(o.id, { paid: true })}>Platba prišla</button>}
            {o.scene.glb && <a href={o.scene.glb} download={`${o.id}.glb`} className="btn btn-quiet">Stiahnuť model</a>}
            <Link to={`/objednavka/${o.id}`} className="btn btn-quiet">Pohľad zákazníka</Link>
          </div>
          <p className="mt-5 text-sm text-slate">Súbor na tlač, štítok Packety a vrátenie platby sa pripoja spolu so serverovou časťou.</p>
        </div>
      </div>
    </dialog>
  );
}
