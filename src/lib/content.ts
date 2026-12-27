export const asset = (p: string) => import.meta.env.BASE_URL + p;
export const fig = (n: string) => asset(`figurky/${n}.webp`);

export interface Segment {
  slug: string; color: string; nav: string; img: string; alt: string; shelf: string; shelfNote: string;
  title: string; lead: string; points: [string, string][]; faq: [string, string][]; cta: string; preset?: string;
}

export const SEGMENTS: Segment[] = [
  {
    slug: "svadba", color: "#e23b74", nav: "Svadba", img: "svadba", alt: "Realistická figúrka ženícha v modrom obleku a nevesty so závojom na spoločnom podstavci",
    shelf: "Svadobný pár", shelfNote: "Na tortu aj na poličku po nej",
    title: "Vy dvaja na svadobnej torte",
    lead: "Figúrka podľa fotky, s vašimi vlasmi, šatami a oblekom. Po svadbe zostane doma, nie v krabici od torty.",
    points: [
      ["Objednajte aspoň štyri týždne vopred", "Zostane čas na úpravu modelu, tlač aj dopravu. Ak máte menej, napíšte nám dátum a povieme, či to stihneme."],
      ["Mená a dátum na podstavci", "Text je súčasťou podstavca, nedá sa odlepiť."],
      ["Na torte patrí na podložku", "Plast sa nemá dotýkať krému. Pod podstavec dajte cukrársku kartičku."],
    ],
    faq: [
      ["Máme len fotky v bežnom oblečení. Stačia?", "Áno. Tvár a vlasy prevezmeme z fotky a k objednávke napíšte, ako budú vyzerať šaty a oblek."],
      ["Aká veľkosť sa hodí na tortu?", "Na bežnú trojposchodovú tortu 15 cm. Veľkých 20 cm vyzerá dobre samostatne na stole s darmi."],
    ],
    cta: "Vytvoriť náhľad páru zadarmo", preset: "couple",
  },
  {
    slug: "deti", color: "#27a567", nav: "Deti a kresby", img: "kresba", alt: "Zelená príšerka s tromi očami podľa detskej kresby",
    shelf: "Detská kresba", shelfNote: "Príšerka z papiera do ruky",
    title: "Kresba z chladničky, ktorá stojí na vlastných nohách",
    lead: "Vytlačíme dieťa ako figúrku alebo postavičku, ktorú nakreslilo. Aj s tromi očami a rukami rôznej dĺžky.",
    points: [
      ["Krivé zostane krivé", "Kresbu neopravujeme. Ak má príšerka jednu nohu kratšiu, bude ju mať aj figúrka."],
      ["Fotku dieťaťa posiela rodič", "Pri nahrávaní potvrdíte, že ste rodič alebo máte jeho súhlas. Fotky bez objednávky mažeme po 7 dňoch."],
      ["Je to ozdoba, nie hračka", "Figúrka má drobné časti, ktoré sa môžu odlomiť. Nie je vhodná pre deti do 3 rokov."],
    ],
    faq: [
      ["Ako odfotiť kresbu?", "Zhora, pri okne a bez tieňa ruky. Celý papier má byť v zábere."],
      ["Dá sa vyrobiť figúrka z kresby cez náhľad na webe?", "Zatiaľ nie. Kresbu nám pošlite cez kontakt, model pripravíme ručne a pošleme na schválenie."],
    ],
    cta: "Vytvoriť náhľad dieťaťa zadarmo",
  },
  {
    slug: "zvierata", color: "#f68a1e", nav: "Zvieratá", img: "pes", alt: "Realistická figúrka hnedo-bieleho bígla",
    shelf: "Pes alebo mačka", shelfNote: "Aj so škvrnou na správnom mieste",
    title: "Váš pes. Vydrží sedieť, kým ho odfotíte",
    lead: "Prenesieme farbu srsti, škvrny aj uši. Stačí fotka, na ktorej sa pozerá približne do objektívu.",
    points: [
      ["Foťte z výšky jeho očí", "Zhora vyzerá hlava väčšia a nohy zmiznú. Kľaknite si."],
      ["Pošlite aj fotku z boku", "Škvrny na chrbte a chvost spredu nevidno. Druhú fotku pridáte v poznámke k objednávke."],
      ["Srsť bude hladká", "Jednotlivé chlpy sa v tejto veľkosti nedajú vytlačiť. Tvar a farby áno."],
    ],
    faq: [
      ["Robíte aj iné zvieratá?", "Papagáj, králik aj kôň sa dajú, len nie cez automatický náhľad. Napíšte nám cez kontakt."],
      ["Mám len staré fotky.", "Pošlite všetky, ktoré máte. Pozrieme sa a povieme rovno, či z nich vyjde dobrý model."],
    ],
    cta: "Vytvoriť náhľad zvieraťa zadarmo", preset: "dog",
  },
  {
    slug: "postavy", color: "#964fd8", nav: "Hrdinovia", img: "rytier", alt: "Realistická figúrka bojovníka s prilbou, fialovým plášťom a sekerou",
    shelf: "Vaša postava z hry", shelfNote: "Sekera, plášť a vaša tvár",
    title: "Vaša postava konečne mimo tabuľky so štatistikami",
    lead: "Rytier, čarodejnica alebo kapitánka vesmírnej lode s vašou tvárou. Vymyslíte ju vy, my ju vytlačíme.",
    points: [
      ["Popíšte výbavu", "Meč, plášť, farba brnenia. Tenké časti zosilníme, aby sa pri prevoze nezlomili."],
      ["Vlastné postavy áno, filmové nie", "Postavy z filmov, hier a komiksov patria ich autorom, preto ich nevyrábame."],
      ["Na hernú dosku je to veľké", "Najmenšia figúrka má 6 cm. Miniatúry v mierke 28 mm nerobíme."],
    ],
    faq: [
      ["Dá sa figúrka domaľovať?", "Áno, akrylovými farbami. Povrch najprv jemne prebrúste."],
      ["Vyrobíte celú družinu?", "Áno. Od troch postáv pripravíme cenu na mieru."],
    ],
    cta: "Vytvoriť náhľad hrdinu zadarmo",
  },
  {
    slug: "firmy", color: "#10b5cb", nav: "Firmy", img: "maskot", alt: "Firemný maskot v tvare usmiateho domčeka s červenou strechou",
    shelf: "Firemný maskot", shelfNote: "Od jedného kusa po sériu",
    title: "Maskot, ktorý sa dá postaviť na stôl",
    lead: "Z loga, kresby alebo fotky kolegu pripravíme model a vytlačíme jeden kus aj sériu.",
    points: [
      ["Najprv jeden vzorový kus", "Sériu tlačíme, až keď schválite skutočnú figúrku v ruke."],
      ["Cena podľa počtu", "Od 10 kusov pripravíme cenovú ponuku. Závisí od veľkosti a počtu farieb."],
      ["Faktúra a termín písomne", "V ponuke dostanete cenu, dátum dodania aj spôsob balenia."],
    ],
    faq: [
      ["Čo od nás potrebujete?", "Obrázok maskota alebo logo, počet kusov, výšku a dátum, dokedy to má byť hotové."],
      ["Komu patrí model?", "Dohodneme to v ponuke. Ak chcete dostať aj súbor na tlač, napíšte to do správy."],
    ],
    cta: "Poslať dopyt",
  },
];

export const FAQ: [string, string][] = [
  ["Bude sa figúrka naozaj podobať?", "Vyberiete si štýl. Roztomilá má veľkú hlavu a zjednodušenú tvár, realistická má bežné proporcie a drží sa fotky. Ani jedna nie je presná kópia. Celý model uvidíte pred zaplatením a môžete ho odmietnuť."],
  ["Dá sa vyrobiť realistická figúrka dieťaťa?", "Nie. Deti vyrábame len v roztomilom štýle, realistický je pre dospelých."],
  ["Koľko to trvá?", "Výroba zaberie {dni} pracovných dní od zaplatenia, potom počítajte 1 až 2 dni na dopravu. Prednostná výroba sa dá pridať v objednávke."],
  ["Môžem poslať fotku dieťaťa?", "Áno, ak ste jeho rodič alebo máte súhlas rodiča. Fotku použijeme len na výrobu modelu. Bez objednávky ju zmažeme po 7 dňoch, s objednávkou 60 dní po doručení."],
  ["Čo ak ma na fotke nie je celého vidno?", "Dôležitá je tvár a vlasy. Zvyšok postavy doplníme a oblečenie môžete opísať v poznámke."],
  ["Dá sa figúrka vrátiť?", "Je vyrobená na mieru, preto pri nej neplatí 14-dňové vrátenie bez dôvodu. Ak príde poškodená alebo iná, než ste schválili, vytlačíme novú alebo vrátime peniaze."],
  ["Z čoho je?", "Z farebného plastu PLA alebo PETG. Farba je priamo v materiáli, takže sa neošúpe. Nenechávajte ju v lete v aute, PLA pri vysokej teplote mäkne."],
  ["Koľko postáv môže byť na jednom podstavci?", "Cez web dve. Pri troch a viac napíšte, pripravíme cenu na mieru."],
  ["Čo ak sa mi náhľad nepáči?", "Zadarmo máte tri náhľady denne. Ak nesedí ani jeden, pošlite nám fotku a pozrie sa na ňu človek."],
];
