import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { BRAND, DEMO } from "@/lib/config";
import { SEGMENTS } from "@/lib/content";
import { LIVE } from "@/lib/generator";

const NAV = [["/galeria", "Galéria"], ["/cennik", "Cenník"], ["/firmy", "Pre firmy"], ["/faq", "Otázky"]] as const;

export default function Layout() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); setOpen(false); }, [pathname]);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 520);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  const quiet = pathname.startsWith("/vytvorit") || pathname.startsWith("/admin") || pathname.startsWith("/objednavka");

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#obsah" onClick={(e) => { e.preventDefault(); document.getElementById("obsah")?.focus(); }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Preskočiť na obsah</a>
      {DEMO && (
        <p className="bg-pine px-5 py-1.5 text-center text-sm text-mist">
          Skúšobná verzia. Nič sa neplatí{LIVE ? ", fotku pošleme generátoru modelov Meshy." : " a fotky neopustia váš prehliadač."} <Link to="/admin" className="underline underline-offset-2">Administrácia</Link>
        </p>
      )}
      <header className="relative z-30 bg-mist">
        <div className="wrap flex h-18 items-center gap-8">
          <Link to="/" className="font-display text-[1.7rem] font-[760] tracking-[-0.05em]" aria-label={`${BRAND.name}, úvodná stránka`}>{BRAND.name}</Link>
          <nav aria-label="Hlavné menu" className="ml-auto hidden items-center gap-7 md:flex">
            {NAV.map(([to, t]) => <NavLink key={to} to={to} className={({ isActive }) => `py-2 font-medium hover:text-berry ${isActive ? "underline decoration-2 underline-offset-8" : ""}`}>{t}</NavLink>)}
            {!quiet && <Link to="/vytvorit" className="btn btn-main min-h-11 px-5 py-2">Vytvoriť náhľad</Link>}
          </nav>
          <button className="ml-auto min-h-11 px-2 font-semibold md:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? "Zavrieť" : "Menu"}</button>
        </div>
        {open && (
          <nav id="menu" aria-label="Menu" className="absolute inset-x-0 top-full border-t-3 border-pine bg-mist pb-6 shadow-[0_24px_30px_-20px_rgb(31_59_52/.5)] md:hidden">
            <ul className="wrap pt-3 font-display text-2xl font-semibold tracking-tight">
              {[["/vytvorit", "Vytvoriť náhľad"], ...NAV, ["/kontakt", "Kontakt"]].map(([to, t]) => <li key={to}><Link className="block py-2.5" to={to}>{t}</Link></li>)}
            </ul>
          </nav>
        )}
      </header>

      <main id="obsah" tabIndex={-1} className="flex-1 outline-none"><Outlet /></main>

      <footer className={`mt-24 bg-pine text-mist ${quiet ? "" : "pb-20 md:pb-0"}`}>
        <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <p className="font-display text-3xl font-[760] tracking-[-0.05em]">{BRAND.name}</p>
            <p className="mt-3 max-w-[30ch] text-mist/85">3D figúrky z vašich fotiek. Tlačíme na Slovensku, prevádzkuje {BRAND.operator}.</p>
          </div>
          <FooterList title="Figúrky" items={SEGMENTS.map((s) => [`/${s.slug}`, s.nav])} />
          <FooterList title="Pomoc" items={[["/faq", "Časté otázky"], ["/kontakt", "Kontakt"], ["/reklamacie", "Reklamácie"], ["/odstupenie", "Odstúpiť od zmluvy tu"]]} />
          <FooterList title="Podmienky" items={[["/podmienky", "Obchodné podmienky"], ["/sukromie", "Ochrana súkromia"], ["/cennik", "Cenník a doprava"]]} />
        </div>
        <p className="wrap border-t border-mist/25 py-5 text-sm text-mist/80">{BRAND.company}, {BRAND.address}, IČO {BRAND.ico}</p>
      </footer>

      {!quiet && scrolled && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-mist/95 p-3 shadow-[0_-10px_24px_-14px_rgb(31_59_52/.6)] md:hidden">
          <Link to={pathname === "/firmy" ? "/kontakt?typ=firma" : "/vytvorit"} className="btn btn-main w-full">{pathname === "/firmy" ? "Poslať dopyt" : "Vytvoriť náhľad zadarmo"}</Link>
        </div>
      )}
    </div>
  );
}

function FooterList({ title, items }: { title: string; items: string[][] }) {
  return (
    <div>
      <p className="font-semibold">{title}</p>
      <ul className="mt-2">{items.map(([to, t]) => <li key={to}><Link to={to} className="inline-block py-1 text-mist/85 underline-offset-4 hover:text-mist hover:underline">{t}</Link></li>)}</ul>
    </div>
  );
}
