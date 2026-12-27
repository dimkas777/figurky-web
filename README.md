# Figúrky z fotky

Skúšobný web na 3D figúrky na mieru: React 19, TypeScript, Vite, Tailwind 4, three.js.

```
npm install
npm run dev          # vývoj
npm run build        # čisté adresy (/cennik), pre bežný hosting
npm run build:pages  # adresy s #, pre GitHub Pages
npm run live:pack    # drobec-live.mjs: web so skutočným generátorom na vlastnom počítači
```

| Čo zmeniť | Kde |
| --- | --- |
| Názov, firma, IČO, telefón, e-mail | `src/lib/config.ts` |
| Ceny, dni výroby, limity | `src/lib/config.ts`, dočasne aj v `/admin` |
| Texty stránok pre skupiny, otázky | `src/lib/content.ts` |
| Generátor: web a serverová časť pre Meshy | `src/lib/generator.ts`, `supabase/functions/generator` |
| Objednávky a správy (teraz v prehliadači) | `src/lib/store.ts` |
| Ukážkové figúrky | `src/three/samples.ts`, obrázky vyrobí `tools/render.py`. Realistických ľudí a psov skladá `tools/real/build.py` z knižnice [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT, licencia je v `public/figurky3d/LICENSE.txt` a musí tam zostať) |

Bez `VITE_GENERATOR_URL` web beží v skúšobnom režime: neplatí sa, fotky ostávajú v prehliadači, `/admin` nemá prihlásenie a stránka má `noindex`.
Postup prenosu do Lovable je v `LOVABLE.md`.
