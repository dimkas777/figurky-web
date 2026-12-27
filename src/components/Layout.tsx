import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { BRAND, DEMO, filled } from "@/lib/config";
import { SEGMENTS, asset } from "@/lib/content";
import { LIVE } from "@/lib/generator";

const NAV = [["/galeria", "Galéria"], ["/cennik", "Cenník"], ["/firmy", "Pre firmy"], ["/faq", "Otázky"], ["/kontakt", "Kontakt"]] as const;
const LEGAL = [["/podmienky", "Obchodné podmienky"], ["/sukromie", "Ochrana súkromia"], ["/reklamacie", "Reklamácie"], ["/odstupenie", "Odstúpiť od zmluvy tu"], ["/admin", "Administrácia"]] as const;

export default function Layout() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); setOpen(false); }, [pathname]);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 620);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  const quiet = pathname.startsWith("/vytvorit") || pathname.startsWith("/admin") || pathname.startsWith("/objednavka");
  const firm = pathname === "/firmy";

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#obsah" onClick={(e) => { e.preventDefault(); document.getElementById("obsah")?.focus(); }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Preskočiť na obsah</a>
      {DEMO && <p className="bg-navy px-5 py-1.5 text-center text-sm text-white">Skúšobná verzia. Nič sa neplatí{LIVE ? ", fotku pošleme generátoru modelov Meshy." : " a fotky neopustia váš prehliadač."}</p>}
      <header className="sticky top-3 z-30 mx-auto mt-3 w-[min(1240px,100%-1.25rem)]">
        <div className="flex h-17 items-center gap-5 rounded-[2rem] border border-line/60 bg-white/95 pr-3 pl-4 shadow-soft md:pl-6">
          <Link to="/" className="flex items-center gap-3" aria-label={`${BRAND.name}, 3D figúrky, úvodná stránka`}>
            <img src={asset("logo.webp")} alt="" width={56} height={40} className="h-10 w-14 rounded-lg object-cover" />
            <span className="leading-tight"><span className="block font-display text-lg font-black tracking-tight">{BRAND.name}</span><span className="block text-sm font-medium text-teal">3D figúrky</span></span>
          </Link>
          <nav aria-label="Hlavné menu" className="ml-auto hidden items-center gap-6 lg:flex">
            {NAV.map(([to, t]) => <NavLink key={to} to={to} className={({ isActive }) => `py-2 font-semibold hover:text-teal ${isActive ? "text-teal" : ""}`}>{t}</NavLink>)}
            {!quiet && <Link to="/vytvorit" className="btn btn-main btn-small">Vytvoriť náhľad</Link>}
          </nav>
          <button className="ml-auto grid h-12 w-12 place-items-center rounded-2xl bg-sky lg:hidden" aria-label={open ? "Zavrieť menu" : "Otvoriť menu"} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}</svg>
          </button>
        </div>
        {open && (
          <nav id="menu" aria-label="Menu" className="absolute inset-x-0 top-full mt-2 rounded-[2rem] bg-white p-4 shadow-lift lg:hidden">
            <ul className="font-display text-xl font-extrabold">{[["/vytvorit", "Vytvoriť náhľad"], ...NAV].map(([to, t]) => <li key={to}><Link className="block rounded-2xl px-4 py-3 hover:bg-sky" to={to}>{t}</Link></li>)}</ul>
          </nav>
        )}
      </header>

      <main id="obsah" tabIndex={-1} className={`flex-1 outline-none ${pathname === "/" ? "-mt-20" : ""}`}><Outlet /></main>

      <footer className={`mt-24 rounded-t-[3rem] bg-navy text-center text-[#d3dce8] ${quiet ? "" : "pb-24 lg:pb-0"}`}>
        <div className="wrap py-14">
          <div className="inline-flex items-center gap-4 text-left">
            <img src={asset("logo.webp")} alt="" width={76} height={54} className="rounded-2xl" />
            <div><p className="font-display text-xl font-black text-white">{BRAND.name}</p><p>3D figúrky z vašich fotiek</p></div>
          </div>
          {[SEGMENTS.map((s) => [`/${s.slug}`, s.nav]), NAV.filter(([to]) => to !== "/firmy"), LEGAL].map((list, i) => (
            <ul key={i} className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-1 font-semibold">{list.map(([to, t]) => <li key={to}><Link to={to} className="inline-block py-1.5 underline-offset-4 hover:text-white hover:underline">{t}</Link></li>)}</ul>
          ))}
          <p className="mt-8 border-t border-white/15 pt-6 text-sm">
            {filled(BRAND.company) && <>{BRAND.company}, {BRAND.address}, IČO {BRAND.ico}<br /></>}
            <a href="https://www.techlabkids.sk" className="underline underline-offset-4 hover:text-white">techlabkids.sk</a>
          </p>
        </div>
      </footer>

      {!quiet && scrolled && (
        <div className="fixed inset-x-0 bottom-0 z-20 rounded-t-3xl bg-white p-3 shadow-[0_-10px_30px_-14px_rgb(15_23_41/.4)] lg:hidden">
          <Link to={firm ? "/kontakt?typ=firma" : "/vytvorit"} className="btn btn-main w-full">{firm ? "Poslať dopyt" : "Vytvoriť náhľad zadarmo"}</Link>
        </div>
      )}
    </div>
  );
}
