export type HairStyle = "short" | "long" | "bun" | "curly" | "bald";
export type Outfit = "tee" | "dress" | "suit" | "wedding" | "knight";
export type Pose = "wave" | "stand" | "hips";
export type FigureKind = "person" | "dog" | "cat" | "monster" | "house";

export interface FigureSpec {
  kind: FigureKind;
  skin?: string;
  hair?: string;
  hairStyle?: HairStyle;
  top?: string;
  bottom?: string;
  shoes?: string;
  outfit?: Outfit;
  pose?: Pose;
  beard?: boolean;
  glasses?: boolean;
  /** Druhá farba: škvrny psa, detaily postavičky */
  accent?: string;
}

export interface SceneSpec {
  figures: FigureSpec[];
  /** Text na podstavci; prázdny reťazec = čistý podstavec */
  baseText?: string;
  baseColor?: string;
  /** Adresa hotového modelu GLB z generátora; má prednosť pred figures */
  glb?: string;
}

export const DEFAULT_PERSON: FigureSpec = {
  kind: "person",
  skin: "#e9b996",
  hair: "#5a3423",
  hairStyle: "short",
  top: "#b3264a",
  bottom: "#2f4a5e",
  shoes: "#f4f1ea",
  outfit: "tee",
  pose: "wave",
};
