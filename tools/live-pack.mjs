// Собирает сайт и сервер в один файл: npm run live:pack
import { build } from "esbuild";
import { execSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
execSync("npx vite build --mode pages --outDir dist-live --emptyOutDir", { stdio: "inherit", env: { ...process.env, VITE_GENERATOR_URL: "/api", VITE_FREE_SKETCHES: "10" } });
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const site = Object.fromEntries(walk("dist-live").filter((f) => !/vietnamese|extra/.test(f)).map((f) => [relative("dist-live", f).replaceAll("\\", "/"), readFileSync(f).toString("base64")]));
await build({
  entryPoints: ["tools/live.ts"], outfile: "drobec-live.mjs", bundle: true, platform: "node", format: "esm", target: "node18",
  plugins: [{ name: "site", setup(b) { b.onResolve({ filter: /^virtual:site$/ }, (a) => ({ path: a.path, namespace: "site" })); b.onLoad({ filter: /.*/, namespace: "site" }, () => ({ contents: `export default ${JSON.stringify(site)}` })); } }],
});
