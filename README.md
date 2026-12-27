# Figúrky z fotky

Skúšobný web na 3D figúrky na mieru: React 19, TypeScript, Vite, Tailwind 4, three.js.

```
npm install
npm run dev          # vývoj
npm run build        # čisté adresy (/cennik), pre bežný hosting
npm run build:pages  # adresy s #, pre GitHub Pages
```

| Čo zmeniť | Kde |
| --- | --- |
| Názov, firma, IČO, telefón, e-mail | `src/lib/config.ts` |
| Ceny, dni výroby, limity | `src/lib/config.ts`, dočasne aj v `/admin` |
| Texty stránok pre skupiny, otázky | `src/lib/content.ts` |
| Napojenie generátora | `src/lib/generator.ts` |
| Objednávky a správy (teraz v prehliadači) | `src/lib/store.ts` |
| Ukážkové figúrky | `src/three/samples.ts`, obrázky vyrobí `tools/render.py` |

Web beží v skúšobnom režime: neplatí sa, fotky ostávajú v prehliadači, `/admin` nemá prihlásenie a stránka má `noindex`.
Postup prenosu do Lovable je v `LOVABLE.md`.
