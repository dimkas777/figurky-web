import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Figure3D from "@/components/Figure3D";
import { Field, validEmail } from "@/components/bits";
import { BRAND, FREE_SKETCHES, filled, SIZES, type SizeId } from "@/lib/config";
import { track } from "@/lib/analytics";
import { GeneratorError, LIVE, createModel, createSketch, readPhoto, type Hints, type PhotoInfo, type Sketch as Raw } from "@/lib/generator";
import { addWorkdays, eur, longDate, quote, type Delivery, type OrderOptions, type Payment } from "@/lib/pricing";
import { actions, useStore } from "@/lib/store";
import type { FigureStage } from "@/three/stage";
import type { FigureSpec, SceneSpec } from "@/three/spec";

type Step = 0 | 1 | 2 | 3;
const STEPS = ["Fotka", "Náhľad", "Model", "Objednávka"];
type Sketch = Raw & { image: string };

export default function Vytvorit() {
  const [q] = useSearchParams();
  const nav = useNavigate();
  const { prices } = useStore();
  const [step, setStep] = useState<Step>(0);
  const [photo, setPhoto] = useState<PhotoInfo | null>(null);
  const [sketches, setSketches] = useState<Sketch[]>([]);
  const [sel, setSel] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [genError, setGenError] = useState("");
  const [email, setEmail] = useState("");
  const [model, setModel] = useState<SceneSpec | null>(null);
  const [hints, setHints] = useState<Hints>({ subject: (["couple", "dog", "cat"].includes(q.get("typ") ?? "") ? q.get("typ") : "person") as Hints["subject"], hairStyle: "short", glasses: false, beard: false, skirt: false, style: "cute", adult: false });
  const [opt, setOpt] = useState<OrderOptions>({ size: (SIZES.some((s) => s.id === q.get("velkost")) ? q.get("velkost") : "m") as SizeId, people: 1, baseText: "", express: false, delivery: "packeta", payment: "card" });
  const stage = useRef<FigureStage | null>(null);
  const models = useRef(new Map<number, SceneSpec>());
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) { moved.current = true; return; }
    window.scrollTo({ top: 0 });
    head.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const left = FREE_SKETCHES - actions.sketchesUsed();

  async function generate() {
    setBusy(true);
    setProgress(0);
    setGenError("");
    try {
      const n = actions.sketchesUsed();
      const raw = await createSketch(photo, hints, n, setProgress);
      const image = raw.image ?? (await picture(raw.spec));
      actions.countSketch();
      setSketches((a) => { setSel(a.length); return [...a, { ...raw, image }]; });
      setStep(1);
      track("sketch_ready", { attempt: n + 1 });
    } catch (e) {
      setGenError(e instanceof GeneratorError ? e.message : "Náhľad sa nepodarilo pripraviť a pokus sme vám nezapočítali. Skúste to znova alebo použite inú fotku.");
    } finally { setBusy(false); }
  }

  async function toModel(e: string) {
    setEmail(e);
    setGenError("");
    setProgress(0);
    setBusy(true);
    let spec = models.current.get(sel);
    try {
      spec ??= await createModel(sketches[sel], e, setProgress);
      models.current.set(sel, spec);
    } catch (x) {
      setGenError(x instanceof GeneratorError ? x.message : "Model sa nepodarilo pripraviť. Skúste to znova.");
      return;
    } finally { setBusy(false); }
    setModel(spec);
    setOpt((o) => ({ ...o, people: spec.figures.length > 1 ? 2 : 1 }));
    setStep(2);
    track("email_confirmed");
  }

  return (
    <div className="wrap pt-6 pb-8 md:pt-10">
      <ol className="flex gap-x-6 gap-y-1 overflow-x-auto text-sm sm:text-base" aria-label="Postup">
        {STEPS.map((t, i) => (
          <li key={t} aria-current={i === step ? "step" : undefined} className={`shrink-0 border-t-4 pt-2 sm:flex-1 ${i <= step ? "border-cyan font-semibold" : "border-line text-slate"}`}>
            {i < step && !(i === 1 && sketches.length === 0) ? <button className="min-h-8 underline underline-offset-4" onClick={() => setStep(i as Step)}>{t}</button> : <span className="inline-block min-h-8">{t}</span>}
          </li>
        ))}
      </ol>
      <h1 ref={head} tabIndex={-1} className="h-lg mt-8 max-w-[20ch] outline-none">
        {["Nahrajte fotku", "Toto je návrh vašej figúrky", "Otočte si figúrku dookola", "Kam ju máme poslať?"][step]}
      </h1>
      {step === 0 && <PhotoStep {...{ photo, setPhoto, hints, setHints, busy, progress, left, genError }} onGo={generate} hasSketch={sketches.length > 0} onBack={() => setStep(1)} />}
      {step === 1 && <SketchStep {...{ sketches, sel, setSel, busy, progress, left, genError, email }} hasPhoto={!!photo} onMore={generate} onPhoto={() => setStep(0)} onNext={toModel} />}
      {step === 2 && model && <ModelStep {...{ model, setModel, opt, setOpt }} onStage={(s) => (stage.current = s)} onNext={() => { setStep(3); track("begin_checkout"); }} />}
      {step === 3 && model && (
        <Checkout {...{ opt, setOpt, email, image: sketches[sel].image }} text={opt.baseText} onDone={(customer, note) => {
          const q2 = quote(prices, opt);
          const o = actions.addOrder({ customer, options: opt, total: q2.total, paid: opt.payment === "card", scene: { ...model, baseText: opt.baseText }, image: sketches[sel].image, note });
          track("purchase", { value: q2.total, currency: "EUR" });
          nav(`/objednavka/${o.id}`);
        }} />
      )}
    </div>
  );
}

/** Generátor je overený len na jednom človeku, ostatné typy pridajte po skúškach */
const SUBJECTS = ([["person", "Jeden človek"], ["couple", "Dvaja ľudia"], ["dog", "Pes"], ["cat", "Mačka"]] as const).filter(([k]) => !LIVE || k === "person");

async function picture(spec: SceneSpec) {
  const { FigureStage } = await import("@/three/stage");
  const s = new FigureStage(document.createElement("canvas"), { preserve: true, yaw: -0.3 });
  s.resize(640, 800, 1);
  await s.setSpec(spec);
  const image = s.snapshot();
  s.dispose();
  return image;
}

/* 1. Fotka */
function PhotoStep({ photo, setPhoto, hints, setHints, busy, progress, left, genError, onGo, hasSketch, onBack }: {
  photo: PhotoInfo | null; setPhoto: (p: PhotoInfo | null) => void; hints: Hints; setHints: (h: Hints) => void; busy: boolean; progress: number; left: number; genError: string; onGo: () => void; hasSketch: boolean; onBack: () => void;
}) {
  const [err, setErr] = useState("");
  const [over, setOver] = useState(false);
  const [rights, setRights] = useState(false);
  const [child, setChild] = useState(false);
  const [parent, setParent] = useState(false);
  const [demo, setDemo] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const human = LIVE || hints.subject === "person" || hints.subject === "couple";
  const take = async (f?: File | null) => {
    if (!f) return;
    setErr("");
    try { setPhoto(await readPhoto(f)); setDemo(false); track("photo_upload"); } catch (e) { setErr((e as Error).message); }
  };
  const real = LIVE && hints.style === "real";
  const ready = demo || (!!photo && rights && (real ? hints.adult && !child : !child || parent));
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <div>
        <input ref={input} id="foto" type="file" accept="image/*" className="sr-only" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
        <label htmlFor="foto" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
          className={`relative flex min-h-[22rem] flex-col items-center justify-center overflow-hidden rounded-[2rem] border-2 border-dashed border-cyan/60 p-8 text-center has-focus-visible:outline-3 md:min-h-[27rem] ${over ? "bg-[#b8ecf4]" : "bg-ice"}`}>
          {photo ? <img src={photo.url} alt="Vaša fotka" className="absolute inset-0 h-full w-full object-contain" /> : (
            <>
              <svg viewBox="0 0 64 64" className="h-16 w-16" aria-hidden fill="none" stroke="currentColor" strokeWidth="3"><rect x="7" y="15" width="50" height="38" rx="5" /><path d="M22 15l4-7h12l4 7" /><circle cx="32" cy="34" r="11" /></svg>
              <span className="btn btn-main mt-6">Vybrať fotku</span>
              <span className="mt-4 max-w-[34ch]">Alebo ju sem pretiahnite. JPG alebo PNG do 25 MB, tvár spredu a pri dobrom svetle.</span>
            </>
          )}
        </label>
        {photo && <p className="mt-3 flex gap-6"><label htmlFor="foto" className="link py-2">Vybrať inú fotku</label><button className="link py-2" onClick={() => setPhoto(null)}>Odstrániť</button></p>}
        <div role="alert">{err && <p className="mt-4 font-semibold text-danger">{err}</p>}</div>
        {photo?.warnings.map((w) => <p key={w} className="mt-3 rounded-2xl bg-[#fff4e5] px-4 py-3">{w}</p>)}
        {!photo && !LIVE && <p className="mt-4">Nemáte fotku poruke? <button className="link min-h-11" aria-pressed={demo} onClick={() => { setDemo(true); setErr(""); }}>Vyskúšajte to s ukážkovou postavičkou</button>{demo && <span className="font-semibold">. Vybraté, pokračujte nižšie.</span>}</p>}
      </div>

      <div className="space-y-8">
        <fieldset>
          <legend className="h-md font-display">Kto je na fotke?</legend>
          <div className="mt-3 grid grid-cols-2 gap-3" role="radiogroup">
            {SUBJECTS.map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={hints.subject === v} className="choice font-semibold" onClick={() => setHints({ ...hints, subject: v })}>{t}</button>)}
          </div>
          <p className="mt-3 text-slate">Kresbu, iné zviera alebo viac ľudí nám <Link to="/kontakt" className="link">pošlite cez kontakt</Link>.</p>
        </fieldset>
        {human && !LIVE && (
          <fieldset>
            <legend className="h-md font-display">Čo si máme všimnúť?</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field id="ucet" label="Vlasy">
                <select id="ucet" className="field" value={hints.hairStyle} onChange={(e) => setHints({ ...hints, hairStyle: e.target.value as Hints["hairStyle"] })}>
                  <option value="short">Krátke</option><option value="long">Dlhé</option><option value="bun">Drdol</option><option value="curly">Kučery</option><option value="bald">Bez vlasov</option>
                </select>
              </Field>
              <div className="flex flex-col justify-end gap-1">
                {([["glasses", "Okuliare"], ["beard", "Brada"], ["skirt", "Šaty alebo sukňa"]] as const).map(([k, t]) => <Check key={k} checked={hints[k]} onChange={(v) => setHints({ ...hints, [k]: v })}>{t}</Check>)}
              </div>
            </div>
          </fieldset>
        )}
        {LIVE && (
          <fieldset>
            <legend className="h-md font-display">Aký štýl chcete?</legend>
            <div role="radiogroup" className="mt-3 grid gap-3 sm:grid-cols-2">
              {([["cute", "Roztomilá", "Veľká hlava, zjednodušená tvár. Pre dospelých aj deti."], ["real", "Realistická", "Bežné proporcie, tvár podľa fotky. Len pre dospelých."]] as const).map(([v, t, d]) => (
                <button key={v} type="button" role="radio" aria-checked={hints.style === v} disabled={v === "real" && child} className="choice disabled:bg-line disabled:text-slate" onClick={() => setHints({ ...hints, style: v })}><span className="block font-bold">{t}</span><span className="text-sm text-slate">{d}</span></button>
              ))}
            </div>
            {real && <div className="mt-3"><Check checked={hints.adult} onChange={(v) => setHints({ ...hints, adult: v })}>Človek na fotke má 18 rokov alebo viac</Check></div>}
          </fieldset>
        )}
        {photo && (
          <div className="space-y-2">
            <Check checked={rights} onChange={setRights}>Fotka je moja alebo mám súhlas človeka, ktorý je na nej. Súhlasím s jej použitím na prípravu modelu podľa <Link className="link" to="/sukromie">ochrany súkromia</Link>.</Check>
            {human && !real && <Check checked={child} onChange={setChild}>Na fotke je dieťa</Check>}
            {human && !real && child && <Check checked={parent} onChange={setParent}>Som rodič dieťaťa alebo mám súhlas rodiča</Check>}
          </div>
        )}
        <div>
          <Generate disabled={!ready || left <= 0} busy={busy} onClick={onGo} label="Vytvoriť náhľad zadarmo" />
          <p className="mt-3 text-slate" aria-live="polite">
            {busy ? (LIVE ? `Pripravujeme náhľad${progress ? `, hotových ${progress} %` : ""}. Nechajte stránku otvorenú.` : "Pripravujeme náhľad, trvá to pár sekúnd.") : left <= 0 ? "Dnešné náhľady ste už použili. Ďalšie budú zajtra." : !ready ? (photo ? (rights && real ? "Ešte potvrďte, že je na fotke dospelý človek." : child && rights ? "Ešte potvrďte súhlas rodiča." : "Ešte potvrďte súhlas s použitím fotky.") : "Najprv vyberte fotku.") : `Dnes máte ešte ${left} z ${FREE_SKETCHES} náhľadov zadarmo.`}
          </p>
          {hasSketch && <button className="link mt-2 min-h-11" onClick={onBack}>Späť na hotové náhľady</button>}
          {genError && <p role="alert" className="mt-3 font-semibold text-danger">{genError}</p>}
        </div>
      </div>
    </div>
  );
}

function Generate({ disabled, busy, onClick, label, quiet }: { disabled: boolean; busy: boolean; onClick: () => void; label: string; quiet?: boolean }) {
  return <button className={`btn ${quiet ? "btn-quiet disabled:opacity-50" : "btn-main"} w-full sm:w-auto`} disabled={disabled || busy} onClick={onClick}>{busy ? <><span className="mr-3 h-5 w-5 animate-spin rounded-full border-3 border-current border-r-transparent" aria-hidden />Pripravujeme…</> : label}</button>;
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return <label className="flex min-h-9 items-start gap-3 py-1"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-teal" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>;
}

/* 2. Náhľad */
function SketchStep({ sketches, sel, setSel, busy, progress, left, genError, email, hasPhoto, onMore, onPhoto, onNext }: {
  sketches: Sketch[]; sel: number; setSel: (n: number) => void; busy: boolean; progress: number; left: number; genError: string; email: string; hasPhoto: boolean; onMore: () => void; onPhoto: () => void; onNext: (e: string) => void;
}) {
  const [mail, setMail] = useState(email);
  const [err, setErr] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!validEmail(mail)) { setErr("Skontrolujte e-mail, napríklad jana@priklad.sk."); return; }
    onNext(mail.trim());
  };
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <div>
        <div className="overflow-hidden rounded-[2rem] bg-ice"><img src={sketches[sel].image} alt={`Náhľad ${sel + 1}`} className="mx-auto h-[24rem] object-contain md:h-[33rem]" /></div>
        {sketches.length > 1 && (
          <div role="radiogroup" aria-label="Náhľady" className="mt-3 flex gap-3">
            {sketches.map((s, i) => <button key={i} role="radio" aria-checked={i === sel} aria-label={`Náhľad ${i + 1}`} onClick={() => setSel(i)} className={`h-24 w-20 overflow-hidden rounded-2xl bg-ice ${i === sel ? "ring-3 ring-navy" : "opacity-75 hover:opacity-100"}`}><img src={s.image} alt="" className="h-full w-full object-contain" /></button>)}
          </div>
        )}
      </div>
      <div className="space-y-9">
        {!LIVE && <p className="rounded-2xl bg-ice px-5 py-4">{hasPhoto ? "V skúšobnej verzii preberáme z fotky len farby. Podobu tváre doplní generátor po ostrom spustení." : "Toto je ukážková postavička. S vlastnou fotkou prevezme vaše farby."}</p>}
        <form onSubmit={submit} noValidate>
          <h2 className="h-md">Páči sa vám? Otočte si ju v 3D</h2>
          <p className="mt-2 mb-5">Z obrázka pripravíme 3D model, ktorý si otočíte zo všetkých strán. Trvá to asi dve minúty.{" "}{LIVE ? "E-mail zatiaľ len uložíme k modelu, správy ešte neposielame." : "V ostrej verzii naň pošleme odkaz e-mailom, aby ste sa k nemu mohli vrátiť."}</p>
          <Field id="mail" label="E-mail" error={err}><input id="mail" type="email" autoComplete="email" inputMode="email" className="field" value={mail} aria-invalid={!!err} aria-describedby={err ? "mail-err" : undefined} onChange={(e) => { setMail(e.target.value); setErr(""); }} /></Field>
          <button className="btn btn-main mt-4 w-full sm:w-auto" disabled={busy}>{busy ? "Pripravujeme…" : "Vytvoriť 3D model"}</button>
          <p role="status" className="mt-3">{busy && LIVE && `Hotových ${progress} %. Model môže trvať niekoľko minút, nechajte stránku otvorenú.`}</p>
        </form>
        <div className="border-t border-navy/30 pt-6">
          <h2 className="h-md">Nesedí to?</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Generate quiet disabled={left <= 0} busy={busy} onClick={onMore} label="Skúsiť iný variant" />
            <button className="btn btn-quiet" onClick={onPhoto}>{LIVE ? "Zmeniť štýl alebo fotku" : "Zmeniť fotku alebo účes"}</button>
          </div>
          <p className="mt-3 text-slate" aria-live="polite">{left > 0 ? `Dnes ostáva ${left} z ${FREE_SKETCHES} náhľadov.` : "Dnešné náhľady ste použili. Ďalšie budú zajtra."}</p>
          {genError && <p role="alert" className="mt-3 font-semibold text-danger">{genError}</p>}
        </div>
      </div>
    </div>
  );
}

/* 3. Model, veľkosť a podstavec */
const PALETTE = ["#b3264a", "#e2a233", "#3f7d6d", "#3b5f8a", "#6b3a22", "#2a211d", "#c08a4a", "#8a8f94", "#f6f1e6", "#e58a9d"];

function ModelStep({ model, setModel, opt, setOpt, onStage, onNext }: { model: SceneSpec; setModel: (s: SceneSpec) => void; opt: OrderOptions; setOpt: (o: OrderOptions) => void; onStage: (s: FigureStage) => void; onNext: () => void }) {
  const { prices } = useStore();
  const [who, setWho] = useState(0);
  const [done, setDone] = useState(false);
  const q = quote(prices, opt);
  const f = model.figures[who];
  const spec = useMemo(() => ({ ...model, baseText: opt.size === "privesok" ? undefined : opt.baseText }), [model, opt.baseText, opt.size]);
  const patch = (p: Partial<FigureSpec>) => setModel({ ...model, figures: model.figures.map((x, i) => (i === who ? { ...x, ...p } : x)) });
  const parts: [keyof FigureSpec, string][] = !f ? [] : f.kind === "person" ? [["hair", "Vlasy"], ["top", f.outfit === "dress" ? "Šaty" : "Tričko"], ...(f.outfit === "dress" ? [] : [["bottom", "Nohavice"] as [keyof FigureSpec, string]])] : [["top", "Srsť"], ["accent", "Škvrny"]];
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <Figure3D spec={spec} print label="Model vašej figúrky" className="h-[25rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(160deg,#cdf0f6,#eefafc)] md:h-[36rem]" onReady={(s) => { onStage(s); track("model_ready"); }} onPrinted={() => setDone(true)} />
        <p className="mt-3 text-slate" aria-live="polite">{done ? "Otočíte ju ťahaním po obrázku." : "Takto bude rásť pri tlači, vrstvu po vrstve."}</p>
      </div>
      <div className="space-y-9">
        <fieldset>
          <legend className="h-md font-display">{"Veľkosť"}</legend>
          <div role="radiogroup" className="mt-3 grid gap-3 sm:grid-cols-2">
            {SIZES.filter((s) => !(s.id === "privesok" && opt.people === 2)).map((s) => (
              <button key={s.id} type="button" role="radio" aria-checked={opt.size === s.id} className="choice" onClick={() => setOpt({ ...opt, size: s.id })}>
                <span className="flex justify-between font-semibold"><span>{s.name}, {s.cm} cm</span><span>{eur(prices[s.id])}</span></span>
                <span className="text-sm text-slate">{s.note}</span>
              </button>
            ))}
          </div>
        </fieldset>
        {opt.size !== "privesok" && (
          <Field id="text" label={`Text na podstavec (+${eur(prices.baseText)})`} hint={`${24 - opt.baseText.length} znakov zostáva. Nechajte prázdne, ak text nechcete.`}>
            <input id="text" className="field" maxLength={24} placeholder="Meno alebo dátum" value={opt.baseText} onChange={(e) => setOpt({ ...opt, baseText: e.target.value })} />
          </Field>
        )}
        {f && <fieldset>
          <legend className="h-md font-display">Doladiť farby</legend>
          {model.figures.length > 1 && <div role="radiogroup" aria-label="Postava" className="mt-2 flex gap-5">{model.figures.map((_, i) => <button key={i} type="button" role="radio" aria-checked={who === i} onClick={() => setWho(i)} className={`min-h-11 ${who === i ? "font-semibold underline decoration-2 underline-offset-6" : ""}`}>{i === 0 ? "Ľavá postava" : "Pravá postava"}</button>)}</div>}
          <div className="mt-2 space-y-1">
            {parts.map(([k, t]) => (
              <div key={k} role="radiogroup" aria-label={t} className="flex flex-wrap items-center">
                <span className="w-full pt-1 sm:w-24 sm:pt-0">{t}</span>
                {PALETTE.map((c) => <button key={c} type="button" role="radio" aria-checked={f[k] === c} aria-label={`${t}: ${c}`} onClick={() => patch({ [k]: c })} className="grid h-10 w-8 place-items-center sm:w-9"><span className={`block h-6 w-6 rounded-full shadow-[inset_0_0_0_1px_rgb(15_23_41/.25)] ${f[k] === c ? "ring-2 ring-navy ring-offset-2 ring-offset-paper" : ""}`} style={{ background: c }} /></button>)}
              </div>
            ))}
          </div>
        </fieldset>}
        <Check checked={opt.express} onChange={(v) => setOpt({ ...opt, express: v })}>Prednostná výroba (+{eur(prices.express)}). Figúrku tlačíme pred ostatnými objednávkami.</Check>
        <div className="shelf flex flex-wrap items-center justify-between gap-4 pt-5">
          <p><span className="block font-display text-4xl font-black tracking-tight">{eur(q.goods)}</span><span className="text-slate">s DPH, bez dopravy</span></p>
          <button className="btn btn-main w-full sm:w-auto" onClick={onNext}>Model sa mi páči, objednať</button>
        </div>
      </div>
    </div>
  );
}

/* 4. Doprava a platba */
const POINTS = ["Bratislava, Ružinov", "Bratislava, Petržalka", "Trnava, centrum", "Nitra, Klokočina", "Žilina, Vlčince", "Banská Bystrica, centrum", "Prešov, Sekčov", "Košice, Staré Mesto"];

function Checkout({ opt, setOpt, email, image, text, onDone }: { opt: OrderOptions; setOpt: (o: OrderOptions) => void; email: string; image: string; text: string; onDone: (c: { name: string; email: string; phone: string; address: string }, note: string) => void }) {
  const { prices } = useStore();
  const [v, setV] = useState({ name: "", email, phone: "", point: "", street: "", city: "", zip: "", note: "" });
  const [ok, setOk] = useState({ model: false, terms: false });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const q = quote(prices, opt);
  const days = prices.daysMax;
  const by = addWorkdays(new Date(), days);
  useEffect(() => { if (opt.payment === "cod" && (!q.codAllowed || opt.delivery === "pickup")) setOpt({ ...opt, payment: "card" }); }, [opt, q.codAllowed, setOpt]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (v.name.trim().length < 3) er.name = "Napíšte meno a priezvisko.";
    if (!validEmail(v.email)) er.email = "Skontrolujte e-mail, napríklad jana@priklad.sk.";
    if (v.phone.replace(/\D/g, "").length < 9) er.phone = "Napíšte telefón, napríklad 0900 123 456. Dopravca naň pošle správu.";
    if (opt.delivery === "packeta" && !v.point) er.point = "Vyberte výdajné miesto.";
    if (opt.delivery === "courier") {
      if (!v.street.trim()) er.street = "Napíšte ulicu a číslo.";
      if (!v.city.trim()) er.city = "Napíšte mesto.";
      if (!/^\d{3}\s?\d{2}$/.test(v.zip.trim())) er.zip = "PSČ má päť číslic, napríklad 811 01.";
    }
    if (!ok.model) er.model = "Potvrďte, že model schvaľujete.";
    if (!ok.terms) er.terms = "Bez súhlasu s podmienkami objednávku neprijmeme.";
    setErrs(er);
    const first = Object.keys(er)[0];
    if (first) { document.getElementById(first)?.focus(); return; }
    const address = opt.delivery === "packeta" ? `Packeta: ${v.point}` : opt.delivery === "courier" ? `${v.street}, ${v.zip} ${v.city}` : "Osobný odber";
    onDone({ name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), address }, v.note.trim());
  };
  const inp = (k: keyof typeof v, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field id={k} label={label} error={errs[k]}><input id={k} className="field" value={v[k]} aria-invalid={!!errs[k]} aria-describedby={errs[k] ? `${k}-err` : undefined} onChange={(e) => { setV({ ...v, [k]: e.target.value }); if (errs[k]) setErrs({ ...errs, [k]: "" }); }} {...extra} /></Field>
  );
  const radio = <T extends string>(name: "delivery" | "payment", val: T, title: string, note: string, price?: string, off?: boolean) => (
    <button type="button" role="radio" aria-checked={opt[name] === val} disabled={off} className="choice disabled:bg-line disabled:text-slate" onClick={() => setOpt({ ...opt, [name]: val as Delivery & Payment })}>
      <span className="flex justify-between gap-4 font-semibold"><span>{title}</span><span className="shrink-0">{price}</span></span><span className="text-sm text-slate">{note}</span>
    </button>
  );
  const pk = q.goods >= prices.freeFrom ? "Zadarmo" : eur(prices.packeta);

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
      <div className="space-y-10">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="h-md mb-3 font-display">Kontakt</legend>
          <div className="sm:col-span-2">{inp("name", "Meno a priezvisko", { autoComplete: "name" })}</div>
          {inp("email", "E-mail", { type: "email", autoComplete: "email" })}
          {inp("phone", "Telefón", { type: "tel", autoComplete: "tel" })}
        </fieldset>
        <fieldset>
          <legend className="h-md font-display">Doprava</legend>
          <div role="radiogroup" className="mt-3 grid gap-3">
            {radio("delivery", "packeta", "Výdajné miesto Packeta", "Príde správa, keď bude balík pripravený", pk)}
            {radio("delivery", "courier", "Kuriér na adresu", "Doručenie v pracovný deň", eur(prices.courier))}
            {radio("delivery", "pickup", "Osobný odber", filled(BRAND.pickup) ? BRAND.pickup : "Adresu doplníme", "Zadarmo")}
          </div>
          {opt.delivery === "packeta" && <div className="mt-4"><Field id="point" label="Výdajné miesto" error={errs.point} hint="Ukážkový zoznam. V ostrej verzii sa otvorí mapa Packety."><select id="point" className="field" value={v.point} aria-invalid={!!errs.point} onChange={(e) => { setV({ ...v, point: e.target.value }); setErrs({ ...errs, point: "" }); }}><option value="">Vyberte miesto</option>{POINTS.map((p) => <option key={p}>{p}</option>)}</select></Field></div>}
          {opt.delivery === "courier" && <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_8rem]"><div className="sm:col-span-2">{inp("street", "Ulica a číslo", { autoComplete: "street-address" })}</div>{inp("city", "Mesto", { autoComplete: "address-level2" })}{inp("zip", "PSČ", { autoComplete: "postal-code", inputMode: "numeric" })}</div>}
        </fieldset>
        <fieldset>
          <legend className="h-md font-display">Platba</legend>
          <div role="radiogroup" className="mt-3 grid gap-3">
            {radio("payment", "card", "Karta, Apple Pay alebo Google Pay", "Do výroby ide hneď po zaplatení")}
            {radio("payment", "transfer", "Bankový prevod", "Tlačíme po pripísaní platby, QR kód pošleme e-mailom")}
            {radio("payment", "cod", "Dobierka", opt.delivery === "pickup" ? "Pri osobnom odbere sa nedá použiť" : q.codAllowed ? "Pred tlačou vám zavoláme" : `Len pri tovare do ${eur(prices.codMax)}, figúrka je vyrobená na mieru`, `+${eur(prices.cod)}`, !q.codAllowed || opt.delivery === "pickup")}
          </div>
        </fieldset>
        <Field id="note" label="Poznámka (nepovinné)" hint="Oblečenie, škvrny na chrbte alebo dátum, dokedy ju potrebujete."><textarea id="note" rows={3} className="field" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></Field>
      </div>

      <aside className="card h-fit overflow-hidden lg:sticky lg:top-24" aria-label="Súhrn objednávky">
        <div className="bg-ice"><img src={image} alt="Vaša figúrka" className="mx-auto h-56" /></div>
        <div className="p-6">
          <p className="font-display text-xl font-extrabold">{SIZES.find((s) => s.id === opt.size)!.name}, {SIZES.find((s) => s.id === opt.size)!.cm} cm{text && opt.size !== "privesok" ? `, „${text}“` : ""}</p>
          <dl className="mt-3 space-y-1">
            {[...q.lines, { label: "Doprava", value: q.shipping }, ...(q.cod ? [{ label: "Dobierka", value: q.cod }] : [])].map((l) => <div key={l.label} className="flex justify-between"><dt>{l.label}</dt><dd>{l.value ? eur(l.value) : "Zadarmo"}</dd></div>)}
            <div className="flex items-baseline justify-between pt-3 font-display text-3xl font-black tracking-tight"><dt>Spolu</dt><dd>{eur(q.total)}</dd></div>
          </dl>
          <p className="mt-2 text-slate">S DPH. Vyrobená najneskôr {longDate(by)}.</p>
          <div className="mt-5 space-y-2">
            <div><Check checked={ok.model} onChange={(x) => { setOk({ ...ok, model: x }); setErrs({ ...errs, model: "" }); }}>Schvaľujem model. Viem, že je vyrobený na mieru a nedá sa vrátiť bez dôvodu.</Check>{errs.model && <p className="pl-8 text-sm font-semibold text-danger">{errs.model}</p>}</div>
            <div><Check checked={ok.terms} onChange={(x) => { setOk({ ...ok, terms: x }); setErrs({ ...errs, terms: "" }); }}>Súhlasím s <Link to="/podmienky" target="_blank" className="link">obchodnými podmienkami</Link>.</Check>{errs.terms && <p className="pl-8 text-sm font-semibold text-danger">{errs.terms}</p>}</div>
          </div>
          <button className="btn btn-main mt-5 w-full text-lg">Objednať s povinnosťou platby</button>
          <div role="alert">{Object.values(errs).some(Boolean) && <p className="mt-3 font-semibold text-danger">Doplňte označené polia.</p>}</div>
          <p className="mt-3 text-sm text-slate">Skúšobná verzia: objednávka sa uloží len vo vašom prehliadači a nič nezaplatíte.</p>
        </div>
      </aside>
    </form>
  );
}
