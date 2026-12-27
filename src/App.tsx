import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Segment from "@/pages/Segment";
import { Cennik, Faq, Galeria, Kontakt, NotFound } from "@/pages/Info";
import { Odstupenie, Podmienky, Reklamacie, Sukromie } from "@/pages/Legal";
import { SEGMENTS } from "@/lib/content";

const Vytvorit = lazy(() => import("@/pages/Vytvorit"));
const Objednavka = lazy(() => import("@/pages/Objednavka"));
const Admin = lazy(() => import("@/pages/Admin"));

export default function App() {
  return (
    <Suspense fallback={<p className="wrap py-24" role="status">Načítavam…</p>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="vytvorit" element={<Vytvorit />} />
          <Route path="objednavka/:id" element={<Objednavka />} />
          <Route path="galeria" element={<Galeria />} />
          <Route path="cennik" element={<Cennik />} />
          {SEGMENTS.map((s) => <Route key={s.slug} path={s.slug} element={<Segment key={s.slug} seg={s} />} />)}
          <Route path="faq" element={<Faq />} />
          <Route path="kontakt" element={<Kontakt />} />
          <Route path="podmienky" element={<Podmienky />} />
          <Route path="sukromie" element={<Sukromie />} />
          <Route path="reklamacie" element={<Reklamacie />} />
          <Route path="odstupenie" element={<Odstupenie />} />
          <Route path="admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
