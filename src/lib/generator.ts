import type { FigureSpec, HairStyle, SceneSpec } from "@/three/spec";
import { DEFAULT_PERSON } from "@/three/spec";

/**
 * Jediné miesto, kde web hovorí s generátorom.
 * S premennou VITE_GENERATOR_URL volá serverovú funkciu supabase/functions/generator (Meshy).
 * Bez nej beží skúšobný režim: farby z fotky vyberie prehliadač a poskladá ukážkovú postavičku.
 */
const URL_ = (import.meta.env.VITE_GENERATOR_URL as string | undefined)?.replace(/\/$/, "");
export const LIVE = !!URL_;

export interface Sketch { spec: SceneSpec; image?: string; job?: string }

function device() {
  const k = "drobec-device";
  try {
    const old = localStorage.getItem(k);
    if (old) return old;
    const id = crypto.randomUUID();
    localStorage.setItem(k, id);
    return id;
  } catch { return crypto.randomUUID(); }
}

/** Chyba s vetou, ktorú môžeme ukázať zákazníkovi */
export class GeneratorError extends Error {}

async function call(init: { body?: object; job?: string }): Promise<{ job: string; status: string; progress: number; error?: string }> {
  let r: Response;
  try {
    r = init.body
      ? await fetch(URL_!, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...init.body, device: device() }) })
      : await fetch(`${URL_}?job=${init.job}`);
  } catch { throw new GeneratorError("Spojenie sa prerušilo. Skontrolujte internet a skúste to znova."); }
  const b = await r.json().catch(() => ({}));
  if (!r.ok) throw new GeneratorError(b.error ?? "Generátor je dočasne nedostupný. Skúste to neskôr.");
  return b;
}

async function wait(job: string, onProgress: (p: number) => void) {
  const end = Date.now() + 15 * 60_000;
  let misses = 0;
  while (Date.now() < end) {
    try {
      const s = await call({ job });
      misses = 0;
      if (s.status === "done") return;
      if (s.status === "failed") throw Object.assign(new GeneratorError(s.error), { final: true });
      onProgress(s.progress);
    } catch (e) { if ((e as { final?: boolean }).final || ++misses > 4) throw e; }
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new GeneratorError("Trvá to dlhšie než zvyčajne. Skúste to o chvíľu znova.");
}

const fileUrl = (job: string) => `${URL_}?file=${job}`;

/** Zmenší fotku a uloží ju nanovo, čím zmizne poloha a ostatné údaje z EXIF */
async function shrink(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const cv = document.createElement("canvas");
  cv.width = Math.round(img.naturalWidth * k);
  cv.height = Math.round(img.naturalHeight * k);
  cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.9);
}

/** 3D model z vybraného náhľadu. V skúšobnom režime je hotový hneď. */
export async function createModel(s: Sketch, email: string, onProgress: (p: number) => void): Promise<SceneSpec> {
  if (!LIVE || !s.job) return structuredClone(s.spec);
  const { job } = await call({ body: { action: "model", job: s.job, email } });
  await wait(job, onProgress);
  return { figures: [], baseText: "", glb: fileUrl(job) };
}
export interface Hints { subject: "person" | "couple" | "dog" | "cat"; hairStyle: HairStyle; glasses: boolean; beard: boolean; skirt: boolean; style: "cute" | "real"; adult: boolean }
export interface PhotoInfo { url: string; warnings: string[]; palette: Palette | null }
interface Palette { hair: string; skin: string; top: string; bottom: string }

export async function readPhoto(file: File): Promise<PhotoInfo> {
  if (file.size > 25 * 1024 * 1024) throw new Error("Fotka má viac ako 25 MB. Vyberte menšiu alebo ju pošlite ako snímku obrazovky.");
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try { await img.decode(); } catch {
    URL.revokeObjectURL(url);
    throw new Error("Tento súbor sa v prehliadači nedá otvoriť. Skúste JPG alebo PNG. Fotky HEIC z iPhonu najprv uložte ako JPG.");
  }
  const warnings: string[] = [];
  if (Math.min(img.naturalWidth, img.naturalHeight) < 500) warnings.push("Fotka je malá. Väčšia prinesie presnejšiu tvár.");
  const w = 96, h = Math.max(32, Math.round((96 * img.naturalHeight) / img.naturalWidth));
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(img, 0, 0, w, h);
  const d = c.getImageData(0, 0, w, h).data;
  let sum = 0;
  const lum = (i: number) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
  for (let i = 0; i < d.length; i += 4) sum += lum(i);
  const n = d.length / 4;
  if (sum / n < 60) warnings.push("Fotka je tmavá. Skúste snímku pri okne alebo vonku.");
  if (sum / n > 225) warnings.push("Fotka je presvetlená, tvár môže stratiť črty.");
  if (sharpness(img) < 12) warnings.push("Fotka vyzerá rozmazane. Ostrejšia bude lepšia.");

  // Stredná farba výrezu, mediánom, aby pozadie menej prekážalo
  const pick = (x0: number, x1: number, y0: number, y1: number, ok: (r: number, g: number, b: number) => boolean = () => true) => {
    const R: number[] = [], G: number[] = [], B: number[] = [];
    for (let y = Math.floor(y0 * h); y < y1 * h; y++) for (let x = Math.floor(x0 * w); x < x1 * w; x++) {
      const i = (y * w + x) * 4;
      if (ok(d[i], d[i + 1], d[i + 2])) { R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]); }
    }
    if (R.length < 12) return null;
    const m = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1];
    return "#" + [m(R), m(G), m(B)].map((v) => v.toString(16).padStart(2, "0")).join("");
  };
  const skinLike = (r: number, g: number, b: number) => r > 70 && r > g && g > b * 0.9 && r - b > 18 && r - b < 130;
  const palette: Palette = {
    skin: pick(0.25, 0.75, 0.15, 0.65, skinLike) ?? "#e3b08a",
    hair: pick(0.3, 0.7, 0.04, 0.4, (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b < 95 && !(b > r + 12)) ?? "#6b4630",
    top: pick(0.3, 0.7, 0.68, 0.98) ?? "#b3264a",
    bottom: "#31506a",
  };
  return { url, warnings, palette };
}

/** Rozptyl Laplaciánu na zmenšenej fotke: nízke číslo znamená, že chýbajú ostré hrany */
function sharpness(img: HTMLImageElement) {
  const w = Math.min(480, img.naturalWidth), h = Math.round((w * img.naturalHeight) / img.naturalWidth);
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(img, 0, 0, w, h);
  const d = c.getImageData(0, 0, w, h).data;
  const g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
  let a = 0, b = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const v = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
    a += v; b += v * v; n++;
  }
  return b / n - (a / n) ** 2;
}

const SAMPLE: Palette[] = [
  { hair: "#5a3423", skin: "#ecbd98", top: "#3f7d6d", bottom: "#31506a" },
  { hair: "#2a1c17", skin: "#c98f68", top: "#e2a233", bottom: "#3d3f4a" },
  { hair: "#b8743a", skin: "#f3cbab", top: "#b3264a", bottom: "#4a5a48" },
];

export async function createSketch(photo: PhotoInfo | null, h: Hints, attempt: number, onProgress: (p: number) => void): Promise<Sketch> {
  if (LIVE) {
    if (!photo) throw new GeneratorError("Najprv vyberte fotku.");
    const { job } = await call({ body: { action: "sketch", image: await shrink(photo.url), style: h.style, adult: h.adult } });
    await wait(job, onProgress);
    return { spec: { figures: [], baseText: "" }, image: fileUrl(job), job };
  }
  return { spec: await demoSketch(photo, h, attempt) };
}

async function demoSketch(photo: PhotoInfo | null, h: Hints, attempt: number): Promise<SceneSpec> {
  await new Promise((r) => setTimeout(r, 1700));
  const p = photo?.palette ?? SAMPLE[attempt % SAMPLE.length];
  const pose = (["wave", "hips", "stand"] as const)[attempt % 3];
  if (h.subject === "dog" || h.subject === "cat") {
    const c = photo?.palette ? photo.palette.hair : h.subject === "dog" ? "#c4803f" : "#8a8f94";
    return { figures: [{ kind: h.subject, top: c, accent: attempt % 2 ? "#e9dcc6" : "#fbf6ec" }], baseText: "" };
  }
  const main: FigureSpec = { ...DEFAULT_PERSON, ...p, hairStyle: h.hairStyle, glasses: h.glasses, beard: h.beard, outfit: h.skirt ? "dress" : "tee", pose };
  if (h.subject === "couple") {
    const second: FigureSpec = { ...DEFAULT_PERSON, skin: p.skin, hair: "#7a4a2b", hairStyle: h.hairStyle === "long" ? "short" : "long", top: "#e2a233", bottom: "#3d3f4a", outfit: h.skirt ? "tee" : "dress", pose: "stand" };
    return { figures: [{ ...main, pose: "stand" }, second], baseText: "" };
  }
  return { figures: [main], baseText: "" };
}
