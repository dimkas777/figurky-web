import { createClient } from "npm:@supabase/supabase-js@2";
import { handle, type Deps, type Row } from "./core.ts";

const env = (k: string) => { const v = Deno.env.get(k); if (!v) throw new Error(`Chýba ${k}`); return v; };
/** Staršie projekty majú service_role, novšie zoznam tajných kľúčov */
const adminKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default as string | undefined);
if (!adminKey) throw new Error("Chýba tajný kľúč projektu Supabase");
const db = createClient(env("SUPABASE_URL"), adminKey);
const files = db.storage.from("generations");

const deps: Deps = {
  key: env("MESHY_API_KEY"),
  origin: env("SITE_ORIGIN"), // napríklad https://drobec.sk
  salt: env("IP_SALT"), // ľubovoľný dlhý náhodný text
  dailyCredits: Number(Deno.env.get("DAILY_CREDITS") ?? "200"),
  fetch,
  async reserve(r) {
    const { data, error } = await db.rpc("reserve_generation", { p_kind: r.kind, p_device: r.device, p_ip: r.ip, p_credits: r.credits, p_device_max: r.deviceMax, p_ip_max: r.ipMax, p_daily_credits: r.daily, p_parent: r.parent ?? null, p_email: r.email ?? null });
    if (error) throw new Error(error.message);
    return data as string;
  },
  async get(id) {
    const { data, error } = await db.from("generations").select("id, kind, parent, meshy_id, style, status, error").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data as Row | null;
  },
  async update(id, patch) {
    const { error } = await db.from("generations").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
  },
  async put(path, bytes, contentType) {
    const { error } = await files.upload(path, bytes, { contentType, upsert: true });
    if (error) throw new Error(error.message);
  },
  async read(path) {
    const { data } = await files.download(path);
    return data ? new Uint8Array(await data.arrayBuffer()) : null;
  },
};

Deno.serve((req) => handle(req, deps));
