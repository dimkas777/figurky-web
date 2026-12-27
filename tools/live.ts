// Сайт с настоящей генерацией через Meshy на вашем компьютере.
// Запуск: node drobec-live.mjs      Нужен Node 18 или новее.
// Ключ вводится в терминале, хранится только в памяти программы и уходит только в Meshy.
import http from "node:http";
import { randomUUID, webcrypto } from "node:crypto";
import { exec } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import readline from "node:readline";
import { handle, type Deps, type Row } from "../supabase/functions/generator/core";
import site from "virtual:site";

(globalThis as { crypto?: unknown }).crypto ??= webcrypto;
const PORT = Number(process.env.PORT ?? 5050);
const HOME = `http://localhost:${PORT}`;
const DIR = resolve("drobec-files");
const BASE = process.env.MESHY_BASE;

const hidden = (q: string) => new Promise<string>((ok) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
  rl.question(q, (a) => { rl.close(); process.stdout.write("\n"); ok(a.trim()); });
  (rl as unknown as { _writeToOutput: () => void })._writeToOutput = () => {};
});

const key = process.env.MESHY_API_KEY || (await hidden("Ключ Meshy (при вводе не виден): "));
if (!key.startsWith("msy_")) { console.error("Ключ должен начинаться с msy_"); process.exit(1); }

type Rec = Row & { credits: number; device: string; ip: string };
const rows = new Map<string, Rec>();
const live = (k?: string) => [...rows.values()].filter((r) => r.status !== "failed" && (!k || r.kind === k));
const spent = () => live().reduce((a, r) => a + r.credits, 0);

const deps: Deps = {
  key, origin: HOME, salt: randomUUID(), perDevice: 10,
  dailyCredits: Number(process.env.CREDITS ?? 200),
  fetch: async (u, i) => {
    const url = BASE ? String(u).replace("https://api.meshy.ai", BASE) : String(u);
    const r = await fetch(url, i);
    if (i?.method === "POST" && !r.ok) console.log(`Meshy ответил ${r.status}: ${(await r.clone().text()).slice(0, 200)}`);
    return r;
  },
  async reserve(r) {
    if (live(r.kind).filter((x) => x.device === r.device).length >= r.deviceMax) throw new Error("LIMIT_DEVICE");
    if (spent() + r.credits > r.daily) throw new Error("LIMIT_BUDGET");
    if (r.parent && live("model").some((x) => x.parent === r.parent)) throw new Error("one_model_per_sketch");
    const id = randomUUID();
    rows.set(id, { id, kind: r.kind, parent: r.parent ?? null, meshy_id: null, style: "cute", status: "reserved", error: null, credits: r.credits, device: r.device, ip: r.ip });
    console.log(`${r.kind === "sketch" ? "Эскиз" : "3D-модель"}: отправляю, ${r.credits} кредитов`);
    return id;
  },
  get: async (id) => rows.get(id) ?? null,
  async update(id, p) {
    Object.assign(rows.get(id)!, p);
    if (p.status === "failed") console.log(`Не получилось: ${p.error}`);
    if (p.status === "done") console.log(`Готово. Всего за этот запуск: ${spent()} кредитов`);
  },
  async put(p, b) { const f = join(DIR, p); await mkdir(dirname(f), { recursive: true }); await writeFile(f, b); console.log("Сохранено:", f); },
  read: (p) => readFile(join(DIR, p)).catch(() => null),
};

const TYPES: Record<string, string> = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", svg: "image/svg+xml", webp: "image/webp", jpg: "image/jpeg", woff2: "font/woff2" };

http.createServer(async (q, s) => {
  // Только своя страница: чужой сайт не сможет тратить ваши кредиты
  if (q.headers.host !== `localhost:${PORT}` || (q.headers.origin && q.headers.origin !== HOME)) { s.writeHead(403).end(); return; }
  const url = new URL(q.url ?? "/", HOME);
  try {
    if (url.pathname === "/api") {
      if (q.method === "POST" && !q.headers.origin) { s.writeHead(403).end(); return; }
      const parts: Buffer[] = [];
      let size = 0;
      for await (const c of q) { size += c.length; if (size > 12e6) { s.writeHead(413).end(); return; } parts.push(c as Buffer); }
      const r = await handle(new Request(url, { method: q.method, headers: { "x-forwarded-for": "local" }, body: q.method === "POST" ? Buffer.concat(parts) : undefined }), deps);
      s.writeHead(r.status, Object.fromEntries(r.headers));
      s.end(Buffer.from(await r.arrayBuffer()));
      return;
    }
    const name = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
    const f = Object.hasOwn(site, name) ? site[name] : undefined;
    if (!f) { s.writeHead(404).end(); return; }
    s.writeHead(200, { "Content-Type": TYPES[name.split(".").pop()!] ?? "application/octet-stream" });
    s.end(Buffer.from(f, "base64"));
  } catch (e) { console.error("Ошибка:", (e as Error).message); if (!s.headersSent) s.writeHead(500); s.end(); }
}).on("error", (e: NodeJS.ErrnoException) => {
  console.error(e.code === "EADDRINUSE" ? `Порт ${PORT} занят. Запустите так: PORT=5051 node drobec-live.mjs` : e.message);
  process.exit(1);
}).listen(PORT, "localhost", () => {
  console.log(`\nСайт открыт: ${HOME}/#/vytvorit\nПотолок на запуск: ${deps.dailyCredits} кредитов. Остановить: Ctrl+C\n`);
  if (!process.env.NO_OPEN) exec(`${process.platform === "darwin" ? "open" : process.platform === "win32" ? "start" : "xdg-open"} ${HOME}/#/vytvorit`, () => {});
});
