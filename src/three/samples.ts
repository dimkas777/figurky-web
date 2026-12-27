import type { SceneSpec } from "./spec";

/** Ukážkové figúrky. Po odfotení skutočných vzoriek ich nahraďte fotografiami. */
export const SAMPLES: Record<string, SceneSpec> = {
  hero: { figures: [{ kind: "person", skin: "#efc19d", hair: "#6b3a22", hairStyle: "curly", top: "#10b5cb", bottom: "#24365f", shoes: "#f4f1ea", outfit: "tee", pose: "wave", glasses: true }], baseText: "Najlepší brat" },
  svadba: { figures: [
    { kind: "person", skin: "#e8b48e", hair: "#33241d", hairStyle: "short", top: "#24365f", bottom: "#24365f", outfit: "suit", pose: "stand", beard: true },
    { kind: "person", skin: "#f1c7a6", hair: "#a8642f", hairStyle: "bun", top: "#fbf8f1", outfit: "wedding", pose: "stand" },
  ], baseText: "Eva a Marek" },
  kresba: { figures: [{ kind: "monster", top: "#4d9a8b", accent: "#f0b63d" }], baseText: "Bublák" },
  pes: { figures: [{ kind: "dog", top: "#c4803f", accent: "#fdf6ea" }], baseText: "Bruno" },
  macka: { figures: [{ kind: "cat", top: "#8a8f94", accent: "#fbf8f2" }], baseText: "Micka" },
  rytier: { figures: [{ kind: "person", skin: "#dca27a", hair: "#2f211b", hairStyle: "long", bottom: "#5b6466", shoes: "#6b4a2f", outfit: "knight", pose: "wave", accent: "#964fd8" }], baseText: "Sir Tomáš" },
  maskot: { figures: [{ kind: "house", top: "#f7ecd2", accent: "#f68a1e" }], baseText: "Stavbár" },
  dedko: { figures: [{ kind: "person", skin: "#eebd9b", hair: "#e9e6df", hairStyle: "bald", top: "#2b7bd6", bottom: "#6f5a44", shoes: "#3b2d25", outfit: "tee", pose: "hips", beard: true, glasses: true }], baseText: "Dedko Jano" },
  dievca: { figures: [{ kind: "person", skin: "#c98f68", hair: "#241814", hairStyle: "long", top: "#f2b81f", shoes: "#e23b74", outfit: "dress", pose: "wave" }], baseText: "Nela, 6 rokov" },
};
