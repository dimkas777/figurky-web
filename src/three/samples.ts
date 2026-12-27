import type { SceneSpec } from "./spec";
import { asset } from "@/lib/content";

const real = (file: string, baseText: string): SceneSpec => ({ figures: [], glb: asset(`figurky3d/${file}.glb`), baseText });

/** Ukážkové figúrky. Ľudia a psy: Microsoft Rocketbox (MIT), postup v tools/real. Po odfotení skutočných vzoriek ich nahraďte fotografiami. */
export const SAMPLES: Record<string, SceneSpec> = {
  hero: real("martin", "Najlepší brat"),
  svadba: real("svadba", "Eva a Marek"),
  rytier: real("rytier", "Tomáš Nebojsa"),
  dedko: real("dedko", "Dedko Jano"),
  lucia: real("lucia", "Lucia"),
  pes: real("pes", "Bruno"),
  ovciak: real("ovciak", "Rex"),
  kresba: { figures: [{ kind: "monster", top: "#4d9a8b", accent: "#f0b63d" }], baseText: "Bublák" },
  maskot: { figures: [{ kind: "house", top: "#f7ecd2", accent: "#f68a1e" }], baseText: "Stavbár" },
};
