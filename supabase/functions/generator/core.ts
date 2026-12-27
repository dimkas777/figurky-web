/**
 * Generátor figúrok cez Meshy: štýl cute ide cez Creative Lab Figure, real cez Image to Image a Image to 3D.
 *   POST {action:"sketch", image, device, style, adult} -> {job}
 *   POST {action:"model", job, email, device}     -> {job}
 *   GET  ?job=<id>                                -> {status, progress, error?}
 *   GET  ?file=<id>                               -> obrázok náhľadu alebo GLB
 * Kľúč k Meshy ostáva na serveri. Fotku neukladáme, posiela sa priamo generátoru.
 */
export type Style = "cute" | "real";
export interface Row { id: string; kind: "sketch" | "model"; parent: string | null; meshy_id: string | null; style: Style; status: "reserved" | "running" | "done" | "failed"; error: string | null }
export interface Reserve { kind: Row["kind"]; device: string; ip: string; credits: number; deviceMax: number; ipMax: number; daily: number; parent?: string; email?: string }
export interface Deps {
  key: string;
  origin: string;
  dailyCredits: number;
  /** Pokusy na zariadenie za deň, predvolene 3 */
  perDevice?: number;
  salt: string;
  fetch: typeof fetch;
  reserve(r: Reserve): Promise<string>;
  get(id: string): Promise<Row | null>;
  update(id: string, patch: Partial<Row>): Promise<void>;
  put(path: string, bytes: Uint8Array, type: string): Promise<void>;
  read(path: string): Promise<Uint8Array | null>;
}

const HOST = "https://api.meshy.ai/openapi";
const LAB = `${HOST}/creative-lab/figure/v1`;
const COST = { cute: { sketch: 6, model: 30 }, real: { sketch: 9, model: 30 } };
/** Zadanie je pevné, návštevník doň nevie nič dopísať */
const REAL_PROMPT = [
  "Turn the adult person in this photo into a realistic collectible 3D printed figurine of the same person.",
  "Keep the likeness: face shape, facial features, age, hairstyle and hair color, facial hair, glasses, body build.",
  "Keep the same clothes and colors from the photo, fully clothed. If part of the body is not visible, complete it with plain everyday trousers and shoes that match.",
  "Natural human proportions, head not enlarged, not a cartoon, not chibi.",
  "One single figure, whole body from head to shoes, standing straight, relaxed arms slightly away from the body, front view.",
  "Matte painted plastic look, crisp but sturdy shapes with no thin loose strands, even studio light, no base, no text, no other objects.",
].join(" ");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const path = (r: Pick<Row, "id" | "kind">) => (r.kind === "sketch" ? `sketch/${r.id}.png` : `model/${r.id}.glb`);

const MSG = {
  photo: "Z tejto fotky sa náhľad nedá pripraviť. Skúste ostrejšiu, na ktorej je jeden človek a dobre vidno tvár.",
  credits: "Generátor má na dnes vyčerpanú kapacitu. Skúste to neskôr, pokus sme vám nezapočítali.",
  adult: "Realistický štýl je len pre dospelých. Pre dieťa vyberte roztomilý.",
  limit: "Dnešné náhľady zadarmo ste už použili. Ďalšie budú zajtra.",
  budget: "Dnes sme pripravili maximum náhľadov. Skúste to zajtra alebo nám fotku pošlite cez kontakt.",
  busy: "Generátor je práve vyťažený. Skúste to o minútu, pokus sme vám nezapočítali.",
  down: "Generátor je dočasne nedostupný. Skúste to neskôr, pokus sme vám nezapočítali.",
  bad: "Požiadavka nie je platná. Obnovte stránku a skúste to znova.",
  failed: "Generovanie sa nepodarilo a pokus sme vám nezapočítali. Skúste inú fotku.",
};

class Fail extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export async function handle(req: Request, d: Deps): Promise<Response> {
  const cors = { "Access-Control-Allow-Origin": d.origin, "Access-Control-Allow-Headers": "content-type, authorization, apikey", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", Vary: "Origin" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  try {
    if (req.method === "GET") {
      const q = new URL(req.url).searchParams;
      const file = q.get("file");
      const row = await load(d, file ?? q.get("job"));
      if (!file) return json(await refresh(d, row));
      const bytes = row.status === "done" ? await d.read(path(row)) : null;
      if (!bytes) throw new Fail(404, "Súbor sme nenašli.");
      return new Response(bytes as BodyInit, { headers: { ...cors, "Content-Type": row.kind === "sketch" ? "image/png" : "model/gltf-binary", "Cache-Control": "private, max-age=86400" } });
    }
    if (req.method !== "POST") throw new Fail(405, MSG.bad);
    const b = await req.json().catch(() => { throw new Fail(400, MSG.bad); });
    if (typeof b?.device !== "string" || !UUID.test(b.device)) throw new Fail(400, MSG.bad);
    const ip = await hash(d.salt + (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim());

    if (b.action === "sketch") {
      if (typeof b.image !== "string" || b.image.length > 9_000_000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.image)) throw new Fail(400, MSG.photo);
      const style: Style = b.style === "real" ? "real" : "cute";
      if (style === "real" && b.adult !== true) throw new Fail(400, MSG.adult);
      const body = style === "real" ? { ai_model: "nano-banana-pro", prompt: REAL_PROMPT, reference_image_urls: [b.image], aspect_ratio: "3:4", background: "opaque" } : { image_url: b.image };
      return json({ job: await start(d, "sketch", style, body, { kind: "sketch", device: b.device, ip, credits: COST[style].sketch, deviceMax: d.perDevice ?? 3, ipMax: Math.max(12, d.perDevice ?? 0), daily: d.dailyCredits }) });
    }
    if (b.action === "model") {
      if (typeof b.email !== "string" || b.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(b.email)) throw new Fail(400, "Skontrolujte e-mail.");
      const sketch = await load(d, b.job);
      if (sketch.kind !== "sketch" || sketch.status !== "done") throw new Fail(400, MSG.bad);
      const body = { input_task_id: sketch.meshy_id, ...(sketch.style === "real" && { texture_model: "meshy-7", target_formats: ["glb"], moderation: true }) };
      return json({ job: await start(d, "model", sketch.style, body, { kind: "model", device: b.device, ip, credits: COST[sketch.style].model, deviceMax: d.perDevice ?? 3, ipMax: Math.max(8, d.perDevice ?? 0), daily: d.dailyCredits, parent: sketch.id, email: b.email }) });
    }
    throw new Fail(400, MSG.bad);
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.error("generator", e);
    return json({ error: MSG.down }, 500);
  }
}

async function load(d: Deps, id: unknown) {
  if (typeof id !== "string" || !UUID.test(id)) throw new Fail(400, MSG.bad);
  const row = await d.get(id);
  if (!row) throw new Fail(404, "Náhľad sme nenašli.");
  return row;
}

async function start(d: Deps, kind: Row["kind"], style: Style, body: Record<string, unknown>, r: Reserve) {
  let id: string;
  try { id = await d.reserve(r); } catch (e) {
    const m = String((e as Error)?.message ?? e);
    if (m.includes("LIMIT_DEVICE")) throw new Fail(429, MSG.limit);
    if (m.includes("LIMIT_BUDGET")) throw new Fail(429, MSG.budget);
    if (m.includes("one_model_per_sketch")) throw new Fail(409, "Z tohto náhľadu sa už model pripravuje.");
    throw e;
  }
  const url = style === "real" ? `${HOST}/v2/${kind === "sketch" ? "image-to-image" : "image-to-3d"}` : `${LAB}/${kind === "sketch" ? "prototype" : "build"}`;
  let res: Response;
  try { res = await d.fetch(url, { method: "POST", headers: { Authorization: `Bearer ${d.key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) }); } catch (e) {
    // Nevieme, či úloha vznikla, preto kredity ostávajú započítané a nič neopakujeme
    console.error("Meshy: odoslanie zlyhalo", e);
    await d.update(id, { error: "neznámy výsledok odoslania" });
    throw new Fail(502, "Spojenie s generátorom zlyhalo. Skúste to o niekoľko minút.");
  }
  const out = await res.json().catch(() => null);
  const task = out?.result ?? out?.id; // staršie API vracia result, v2 celú úlohu
  if (!res.ok || typeof task !== "string") {
    await d.update(id, { status: "failed", error: `meshy ${res.status}: ${String(out?.message ?? "").slice(0, 200)}` });
    if (res.status === 401 || res.status === 402) console.error("Meshy: skontrolujte kľúč, plán a kredity", res.status);
    if (res.status === 400 || res.status === 403) throw new Fail(422, MSG.photo);
    if (res.status === 402) throw new Fail(503, MSG.credits);
    throw res.status === 429 ? new Fail(503, MSG.busy) : new Fail(503, MSG.down);
  }
  await d.update(id, { status: "running", meshy_id: task, style });
  return id;
}

/** Zistí stav v Meshy a hotový výsledok skopíruje k nám, v Meshy vyprší po troch dňoch */
async function refresh(d: Deps, row: Row) {
  if (row.status === "done") return { status: "done", progress: 100 };
  if (row.status === "failed") return { status: "failed", progress: 0, error: MSG.failed };
  if (!row.meshy_id) return { status: "running", progress: 0 };
  const id = encodeURIComponent(row.meshy_id);
  const res = await d.fetch(row.style === "real" ? `${HOST}/v2/tasks/${id}` : `${LAB}/${row.kind === "sketch" ? "prototype" : "build"}/${id}`, { headers: { Authorization: `Bearer ${d.key}` } });
  if (!res.ok) {
    if (res.status === 404) { await d.update(row.id, { status: "failed", error: "meshy 404" }); return { status: "failed", progress: 0, error: MSG.failed }; }
    return { status: "running", progress: 0 }; // prechodná chyba, web sa opýta znova
  }
  const t = await res.json();
  if (t.status === "FAILED" || t.status === "CANCELED") {
    await d.update(row.id, { status: "failed", error: String(t.task_error?.message ?? t.status).slice(0, 200) });
    return { status: "failed", progress: 0, error: MSG.failed };
  }
  if (t.status !== "SUCCEEDED") return { status: "running", progress: Number(t.progress) || 0 };
  const o = t.output ?? t;
  const src = row.kind === "sketch" ? o.image_urls?.[0] : o.model_urls?.glb;
  const file = src ? await d.fetch(src) : null;
  if (!file?.ok) return { status: "running", progress: 99 };
  await d.put(path(row), new Uint8Array(await file.arrayBuffer()), row.kind === "sketch" ? "image/png" : "model/gltf-binary");
  await d.update(row.id, { status: "done" });
  return { status: "done", progress: 100 };
}

async function hash(s: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
