/** Všetko, čo sa pri ostrom spustení mení na jednom mieste. */
export const BRAND = {
  /** Pracovný názov, kým sa nevyberie značka */
  name: "3D figúrky",
  company: "[obchodné meno]",
  address: "[ulica, PSČ, mesto]",
  ico: "[IČO]",
  email: "[e-mail]",
  phone: "[telefón]",
  pickup: "[adresa osobného odberu]",
};

/** Údaj v hranatých zátvorkách ešte nie je doplnený */
export const filled = (v: string) => !v.startsWith("[");

/** Skúšobný režim: bez platieb, bez odosielania fotiek, objednávky len v prehliadači. */
export const DEMO = true;

export type SizeId = "privesok" | "s" | "m" | "l";

export interface Prices {
  privesok: number;
  s: number;
  m: number;
  l: number;
  secondPct: number;
  baseText: number;
  express: number;
  packeta: number;
  courier: number;
  freeFrom: number;
  cod: number;
  codMax: number;
  daysMin: number;
  daysMax: number;
}

export const DEFAULT_PRICES: Prices = {
  privesok: 24, s: 39, m: 59, l: 89,
  secondPct: 70, baseText: 7, express: 15,
  packeta: 3.5, courier: 5.9, freeFrom: 60,
  cod: 2, codMax: 60,
  daysMin: 7, daysMax: 10,
};

export const SIZES: { id: SizeId; name: string; cm: number; note: string }[] = [
  { id: "privesok", name: "Prívesok", cm: 6, note: "Na kľúče alebo na batoh" },
  { id: "s", name: "Malá", cm: 10, note: "Na pracovný stôl" },
  { id: "m", name: "Stredná", cm: 15, note: "Najlepší pomer ceny a detailov" },
  { id: "l", name: "Veľká", cm: 20, note: "Na tortu alebo do vitríny" },
];

export const FREE_SKETCHES = Number(import.meta.env.VITE_FREE_SKETCHES ?? 3);

/** Skutočné recenzie. Sekcia sa na webe ukáže až od piatich. */
export const REVIEWS: { name: string; text: string }[] = [];

/** Skutočné dvojice fotka a figúrka. Sekcia sa ukáže, keď tu bude aspoň jedna. */
export const REAL_PAIRS: { photo: string; figure: string; label: string }[] = [];
