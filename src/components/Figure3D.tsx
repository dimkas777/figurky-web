import { useEffect, useRef, useState } from "react";
import type { FigureStage } from "@/three/stage";
import type { SceneSpec } from "@/three/spec";

interface Props { spec: SceneSpec; print?: boolean; className?: string; poster?: string; label: string; onReady?: (s: FigureStage) => void; onPrinted?: () => void }

/** Otočná figúrka. 3D časť sa sťahuje až tu, dovtedy je vidno obrázok. */
export default function Figure3D({ spec, print, className = "", poster, label, onReady, onPrinted }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<FigureStage | null>(null);
  const [state, setState] = useState<"wait" | "on" | "fail">("wait");
  const latest = useRef({ spec, onReady, onPrinted });
  latest.current = { spec, onReady, onPrinted };

  useEffect(() => {
    let dead = false;
    let off = () => {};
    (async () => {
      try {
        const [{ FigureStage }] = await Promise.all([
          import("@/three/stage"),
          document.fonts?.load('700 40px "Bricolage Grotesque Variable"', "áčďéľšťž").catch(() => undefined),
        ]);
        if (dead || !canvas.current) return;
        const s = new FigureStage(canvas.current, { interactive: true, preserve: true });
        stage.current = s;
        const box = canvas.current.parentElement!;
        const size = () => s.resize(box.clientWidth, box.clientHeight);
        size();
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        s.onPrinted = () => latest.current.onPrinted?.();
        await s.setSpec(latest.current.spec, !!print && !calm);
        if (dead) { s.dispose(); return; }
        if (print && calm) latest.current.onPrinted?.();
        const ro = new ResizeObserver(size);
        ro.observe(box);
        const io = new IntersectionObserver(([e]) => s.setVisible(e.isIntersecting));
        io.observe(box);
        off = () => { ro.disconnect(); io.disconnect(); s.dispose(); stage.current = null; };
        setState("on");
        latest.current.onReady?.(s);
      } catch {
        if (!dead) { setState("fail"); latest.current.onPrinted?.(); }
      }
    })();
    return () => { dead = true; off(); };
    // Scéna vzniká raz, ďalšie zmeny rieši efekt nižšie
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const first = useRef(true);
  const key = JSON.stringify(spec);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    stage.current?.setSpec(latest.current.spec).catch(() => setState("fail"));
  }, [key]);

  return (
    <div className={`relative ${className}`}>
      <canvas ref={canvas} className={`figure absolute inset-0 h-full w-full ${state === "on" ? "" : "invisible"}`} tabIndex={0} role="img" aria-label={`${label}. Otočíte ju ťahaním alebo šípkami.`} />
      {state !== "on" && poster && <img src={poster} alt={label} className={`absolute inset-0 h-full w-full object-contain ${state === "wait" && print ? "opacity-0" : ""}`} />}
      {state === "fail" && !poster && <p className="absolute inset-0 grid place-items-center p-8 text-center">Model sa nepodarilo zobraziť. Obnovte stránku alebo skúste novší prehliadač.</p>}
    </div>
  );
}
