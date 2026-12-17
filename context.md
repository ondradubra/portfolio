# Portfolio – kontext projektu

## Stav: IN PROGRESS

## Figma
- Soubor: https://www.figma.com/design/WmPBYvCFg4Sy18V6cqtbtK/Portfolio

## Technologie
- Čistý HTML + CSS + JavaScript (bez frameworků)
- GSAP 3 + ScrollTrigger plugin pro animace
- Google Fonts: Syne (ExtraBold 800) + Plus Jakarta Sans (Regular 400, Medium 500, SemiBold 600)

## Design tokeny
- `--purple: #B200FF`
- `--black: #0A0A0A`
- `--white: #FFFFFF`
- `--side-pad: 55px`

## Struktura souborů
```
portfolio/
├── index.html
├── favicon.ico         (16/32/48 PNG v ICO – fialový kosočtverec)
├── article.html        (šablona detailu článku – article.html?id=<id>)
├── context.md
├── tools/
│   └── article-pdf.mjs (PDF článku ve stylu detailu – viz „Export do PDF“)
├── data/
│   ├── articles.json   (články – id, semester, course, title, perex, image, content)
│   └── articles/<id>.html (obsah článku – HTML fragment: p, h2–h4, ul, a, img)
├── assets/
│   ├── articles/<id>.jpg (obrázky článků – z Obsidianu převedené na JPG q82)
│   ├── icons/          (menu, close, home, about – SVG z Figmy)
│   ├── me.png          (B&W foto – fixní vpravo)
│   ├── favicon.svg     (fialový kosočtverec; + apple-touch-icon.png 180px, bílé pozadí)
│   ├── logo.svg        (PF monogram – černý s fialovým gradientem)
│   └── PORTFOLIO.svg   (hlavní nadpis – 901×254 viewBox)
├── css/
│   ├── style.css       (homepage + základ: reset, tokeny, .btn)
│   ├── article.css     (detail článku)
│   └── menu.css        (tlačítko MENU + overlay menu)
└── js/
    ├── common.js       (sdílené: initMagneticButtons, initMenu)
    ├── main.js         (homepage)
    └── article.js      (detail článku)
```

## Sekce webu
1. **Loader overlay** (`#intro-overlay`) – fialová obrazovka, PF logo uprostřed; na homepage i v detailu (`runLoader`, common.js)
2. **Hero** – PORTFOLIO SVG + jméno (hero-block), foto vpravo, kontakty + CTA
3. **O mně** (`#about`) – 85vh, obsah vlevo
4. **Články** (`#articles`) – 3D karty střídavě vlevo/vpravo, generuje JS z `data/articles.json`
   (Figma screen „List articles“, node 21:2). Sekce Zkušenosti byla odstraněna.

4b. **Patička** (`#site-footer`) – fialový pruh s běžícím textem (marquee) „Vyrobeno s láskou v Brně“
   (text v `data-text` v index.html), oddělovač = bílý kosočtverec. `initFooterMarquee` (main.js, hned na DOMContentLoaded)
   vytvoří 2 stejné skupiny × `MARQUEE_REPEAT` (5), CSS `@keyframes marquee` translateX 0 → −50 % za 60 s (~70 px/s),
   hover = pauza, reduced-motion = stojí. `#articles` má spodní padding 18vh.

5. **Detail článku** (`article.html?id=<id>`, Figma „Article detail“ node 19:2) – samostatná šablona:
   obrázek přes celou šířku (1512/535 = Figma výška −30 %, max 55vh; mobil 40/21, max 38vh), sloupec 823px, H1 48px, nad ním podnadpis SEMESTR n ◆ PŘEDMĚT
   (`createArticleMeta` v common.js, stejný jako na kartách, 15px; nahradil dřívější štítky – pole `tags` zrušeno), obsah z fragmentu `content` (h2 32 / h3 26 / h4 18, odkazy bold fialové podtržené,
   odrážky = fialový kosočtverec, citace `blockquote` = fialová linka vlevo + `cite` šedě 14px,
   `blockquote.question` = hlavní otázka fialově 26/600; h2 má nad sebou +30px).
   - Obsah se píše v Obsidianu: `👲 dubra/Areas/👨‍🏫 Design informacnich sluzeb/Portfolio/Obsah`
     (vault na disku: `~/Library/Mobile Documents/iCloud~md~obsidian/Documents/👲 dubra/`, obrázky v `📎 Přílohy`)
     → ručně převést do `data/articles/<id>.html` + záznam v `articles.json`. Soubory: `Článek - <název>.md`, `O mně.md`.
     Řádek „Předmět: …“ → `course`; perex a semestr v Obsidianu nejsou (doplnit, zeptat se / Semestr 1).
     Při úpravě článku v Obsidianu: porovnat text s HTML (diff po větách) a převzít změny doslova. Vault needitovat.
     Fotky → JPG q82; screenshoty s textem nechat PNG a vložit je celé i do obsahu (hero je ořízne).
     Mapování: `###` principy → h2, `##` shrnutí → h2, `> citace` + zdroj → blockquote/cite, `*kniha*` → em. ZPĚT = černé kolečko fixní vlevo dole (desktop 100px 41/55,
   mobil 72px 16/16), vede na `index.html#article-<id>`.
   - Animace (po loaderu, `onReveal`): obrázek se odkryje zespodu (clip-path) + zoom-out → podnadpis → nadpis → ZPĚT zleva →
     bloky obsahu po dávkách (`ScrollTrigger.batch`, once; stagger max 0.45 s na dávku – po skoku/End padne do dávky
     i 30 bloků; přeskočené bloky `onLeave` jen zobrazí). `prefers-reduced-motion` → bez animací.
   - Neznámé id → „Článek nenalezen“; jiná chyba při načítání (síť, zastaralý JS v cache) → „Článek se nepodařilo načíst“
     (+ detail v konzoli `[article]`). Pozor: `python3 -m http.server` neposílá Cache-Control → po změnách JS tvrdý reload.
   - Návrat na homepage: `scrollToHashArticle()` vycentruje kartu (karty vznikají až po fetchi);
     stránka je odscrollovaná → intro se přeskočí.

6. **Menu** (Figma „Menu button“ 22:164, „Overlay menu“ 22:48) – generuje `initMenu()` v common.js,
   na obou stránkách:
   - Tlačítko MENU fixní vpravo nahoře (top 47, right 61), opacity 0.2 → hover 1.
     Homepage: vidět pořád. Nahoře nad fotkou inverzně – bílé + `mix-blend-mode: difference` (nad vlasy světlé,
     nad světlou fotkou tmavé); od `#about top 55%` třída `.is-scrolled` (ScrollTrigger toggleClass) → běžné tlumené černé.
     Detail: naběhne v úvodní animaci.
   - Overlay: 6 sloupců semestrů (otevřený 374px s nadpisem a odkazy na články, sbalené 105px se
     svislým „SEMESTR n“ opacity 0.2; barvy `MENU_COLORS` od #B200FF po #3A0053) + černý panel
     (Návrat domů, O mně, Zavřít). Počet semestrů = `MENU_SEMESTERS`.
   - Bez podtržení (ani MENU / Zavřít). Odkazy na články = řádky `.menu-link` (padding 22px, jemná linka
     rgba bílá 0.22 mezi řádky) s názvem a samotnou šipkou (`MENU_ARROW_SVG`, 22px, bez kroužku – vše je ostré);
     hover → text i šipka +6px, šipka opacity 0.6 → 1. Aktuální článek: plná šipka + štítek „Právě čteš“.
   - Černý panel: Návrat domů / O mně velké (Syne 800 uppercase `clamp(20px, 6.5cqi, 28px)` – podle šířky panelu (container query), v úzkém se zalomí; ikony 52px,
     mezera 34px, padding 150/56); hover → fialová + posun
   - Otevření = harmonika: sloupce se rozvinou zleva (clip-path, stagger 0.07), zavření opačně.
     Přepnutí semestru = CSS transition `flex-basis`. Esc zavírá, scroll stránky je zamčený.
   - Mobil: sloupce pod sebou, semestr se rozbaluje dolů (`grid-template-rows` 0fr → 1fr).
   - Detail: otevře se semestr aktuálního článku, článek je označený (`aria-current`).
   - Homepage: Návrat domů / O mně jen odscrollují (`navigateHome`), bez reloadu.
   - Ikony MENU i Zavřít mají 44×44 px (desktop i mobil); Zavřít se na hover otočí o 90°.
   - Pozor: obsah semestru má při otevření `visibility: inherit`, ne `visible` – jinak by
     přebil skrytý overlay a texty by po zavření menu zůstaly viset.
- Texty: všude „SEMESTR“ (ne „SEMESTER“).

## Animační flow

### Fáze 1 – Loader (`runLoader(ready, { onReveal })` v common.js – homepage i detail)
- Overlay je v HTML viditelný od prvního vykreslení (žádný probliknutí obsahu)
- PF logo fade in. Z přechodu karty (flag `pf-card-transition` v sessionStorage) se logo nezobrazí: inline skript
  v `<head>` hned přidá `html.from-transition` (fialové pozadí html, `#intro-logo` skryté) → žádné probliknutí
- Čeká na `ready`: data (fetch) + `load` + `waitForAssets()` (fonty + všechny `<img>`, lazy → eager, timeout 8 s),
  minimálně `LOADER_MIN_HOLD` 0.8 s (z přechodu 0.25 s)
- Šikmý wipe doleva: `clip-path` + `x: -10vw`, ease: power3.inOut; `onReveal` na začátku wipe, `onDone` po odjetí
  - homepage: `startPage()` (menu, karty, přechody, hash, hero/scroll animace); hero timeline má `delay: 0.3`
  - detail: `onReveal` = menu + `initArticleAnimations()` (pozastavená timeline → výchozí stavy se nastaví pod overlayem),
    timeline se spustí `INTRO_DELAY` 0.15 s po začátku wipe (odkrytí obrázku ease power3.out, 1 s) → obsah naskakuje už během odjezdu overlaye
- Obrázky karet nemají `loading="lazy"` – loader čeká i na ně
- reduced-motion: overlay jen fade out

### Přechod karta → detail (`initCardTransitions` + `playCardTransition`, common.js)
- Klik na obrázek / nadpis / tlačítko karty (bez modifikátorů; Cmd/Ctrl-klik = normální nový tab)
- Nad obrázek se položí `.card-transition` (fixed, perspective 1100px) s klonem `.article-plane`, kopírují se
  CSS proměnné náklonu → stejný vzhled; originál `visibility: hidden`
- Klon se zalije fialovou (`.card-transition-fill`, 380 ms), pak WAAPI: plocha `matrix3d → none` a scéna
  → fullscreen (900 ms, delay 180, cubic-bezier(0.76,0,0.24,1))
- Hned po roztažení: flag + `html` pozadí fialové + `location.href`; fialová scéna zůstává až do vykreslení detailu
- Detail začne celý fialový bez loga (`html.from-transition`) → plynulé navázání, loader odjede po načtení
  (ověřeno záznamem snímků: žádný bílý snímek mezi stránkami)
- `pageshow` (bfcache, tlačítko Zpět prohlížeče) uklidí scénu a overlay
- reduced-motion: přechod vypnutý (normální navigace)

### Fáze 2 – Hero micro-animace
- `#hero-block` (jméno + PORTFOLIO SVG jako jeden celek): slide in zleva + fade
- `#hero-meta` (kontakty + CTA): fade up
- Po dokončení: `initScrollAnimations()` — KRITICKY zde, ne v loaderu
  (důvod: GSAP musí zachytit opacity:1 jako výchozí stav scrub animací)

### Fáze 3 – Scroll animace (ScrollTrigger)

**Hero-block morph do headeru:**
- Klik na logo (`#hero-block`, role=link, tabindex 0) → plynule nahoru (`initLogoScrollTop`)
- trigger: `#about`, start: `top 88%`, end: `top 42%`, scrub: 0.6
- `y: deltaY` (= 14px - heroTop), `scale` (= 68px / block.offsetHeight)
- `transformOrigin: left top`

**Kontakty zmizí:**
- trigger: `#about`, start: `top 90%`, end: `top 68%`, scrub: 0.5

**Foto opacity 1→0.08:**
- trigger: `#about`, start: `top 80%`, end: `top 30%`, scrub: 1

**Články:**
- Timeline (linka, magnetická tečka, kotvy, spojnice) byla odstraněna – layout je vzdušnější
- Rozložení: liché karty u levého okraje, sudé vpravo (`--right-gap` 14vw – volný pruh vpravo, je vidět obličej; tablet 10vw);
  šířka `min(660px, 46vw)` (tablet `min(560px, 52vw)`), karty se svisle překrývají: desktop −8vh, tablet −2vh, mobil +6vh
  (tlačítko vlevo dole se nesrazí s obrázkem další karty vpravo) → po doscrollování na kartu vykukuje začátek další.
  Reveal karty startuje `top 97%`, aby vykukující karta nebyla ještě skrytá.
  `#articles` padding 0 / 18vh + margin-top −10vh (menší mezera po O mně; mobil bez margin). Mobil: pod sebou
- Karta bez rámečku: meta „SEMESTR n ◆ PŘEDMĚT“ (fialová, uppercase; oddělovač = kosočtverec `.article-meta-sep`, předmět z pole `course`, volitelné), nadpis 34px, perex 17/500 šedý, tlačítko
- **3D obrázek** (`initArticleTilt`, inspirace robin-noguier.com – tam WebGL/OGL, tady CSS 3D):
  - `.article-image-link` (perspective 1100px) > `.article-plane` > `img` + `.article-tint` + `.article-shine`
  - JS v `gsap.ticker` počítá pro každou kartu vzdálenost od středu viewportu `d` (lerp 0.09) a nastaví
    CSS proměnné `--d`, `--ad` (|d| ≤ 1), `--mx/--my` (kurzor), `--h` (hover); CSS z nich skládá
    rotateY (dle `--side`: vlevo −1, vpravo 1 → natočené ke středu) + rotateX (scroll) + rotateZ + scale, paralaxu obrázku,
    odbarvení (filter jen na img) a fialový tint (`mix-blend-mode: color`)
  - plochy jsou rovné s ostrými rohy (prohnutí přes clip-path bylo zkoušeno a zrušeno)
  - kurzor: rotateY ±12°, rotateX ±10°; na hover scroll náklon slábne na polovinu
  - mobil (<768px): obrázky bez transformací (`--tilt: 0`, `transform: none` na plane i img), zůstává jen odbarvení/tint; `prefers-reduced-motion` → efekt vypnutý (rovná barevná karta)
- Text karty (`.article-body` + tlačítko) je odsazený o `--inset` (9 % × `--tilt`) na straně, kde se natočený obrázek zužuje → nepřesahuje obrázek
- Obrázek, nadpis i tlačítko karty vedou na `article.html?id=<id>`; hover obrázku/nadpisu → nadpis fialový, plocha se natočí za kurzorem + odlesk
- Nadpis karty: line-height 1.04
- Blur-out karet stejně jako O mně (filter blur 16px + opacity 0.08), ale start `center 18%` (karty jsou vysoké);
  proto reveal animuje celý řádek `.article`, ne kartu (jinak by se tweeny praly o opacity)
- Všechna `.btn` mají magnetický hover (`initMagneticButtons`, volá se po renderu článků)
- Karta přijede zespodu (toggle reverse)
- Svislý popisek semestru vpravo byl odstraněn (redukce)
- `#top-fade`: bílý přechod pod zmenšeným headerem (Figma Frame 10), naběhne s morphem

**Nadpisy (letter-by-letter reveal):**
- `revealHeading(el, { trigger, start })` — rozdělí text na `.ch` spany
- GSAP from: opacity 0, y: -0.3em, stagger: 0.04, toggleActions reverse

**Blur-out při odscrollování (mléčné sklo):**
- animuje `#about-content` a `.article-card`
- trigger na content elementu: start `center 32%` (karty `center 18%`), end `top -10%`, scrub: 1.4
- blur: 0→16px, opacity: 1→0.08

## Reload na odscrollované stránce
```js
if (window.scrollY > window.innerHeight * 0.3) {
  // loader proběhne normálně, přeskočí se jen hero animace
  gsap.set('#hero-block', { opacity: 1, y: 0, scale: 1, transformOrigin: 'left top' });
  gsap.set('#hero-meta',  { opacity: 1, y: 0 });
  initScrollAnimations(); // scrub si sám dopočítá pozici z scrollY
}
```

## Klíčová rozhodnutí
- `#hero-block` a `#photo-container` jsou `position: fixed` — JS centruje block opticky (×0.42)
- `initScrollAnimations()` se volá z `onComplete` hero timeline, ne z intro — jinak GSAP zachytí opacity:0
- Sekce `#about` je `height: 85vh` (ne 100vh)
- Články se načítají `fetch`em ještě před `layoutHeroBlock` / ScrollTriggery → nutný lokální server (file:// nefunguje)
- Blur animuje content elementy přes `filter: blur()` + opacity
- Resize: `ScrollTrigger.addEventListener('refreshInit', layoutHeroBlock)` — hero-block se přecentruje před každým refreshem;
  morph používá funkční hodnoty `y`/`scale` + `invalidateOnRefresh`

## Responsivita
- Desktop: 1280px+ (referenční)
- Tablet 768–1279px: menší padding, menší SVG
- Mobile <768px: foto 100% opacity 0.2, about-content a karty full width bez cik-caku
- Na výšku: foto se řídí výškou okna (`height: 100%; width: auto; max-width: 100%`, zarovnané vpravo dole),
  PORTFOLIO SVG má strop `min(…, 100vh)`, `@media (max-height: 700px)` zmenší mezery v hero-meta a u nadpisů

## TODO
- [x] Text O mně a první článek (`principy-ideo`, Semestr 1, Základy psychologie pro designery) z Obsidianu
- [x] Druhý článek `edventure-canvas` (Studijní seminář I) – screenshot z Mira (PNG kvůli textu) + odkaz na board
- [ ] Další články
- [ ] Spodní bílý fade (Figma Frame 3) zatím není implementovaný
- [ ] Fine-tuning blur start hodnoty (center 32% — lze upravit)
- [ ] Mobil: fixní ZPĚT na detailu může překrývat text – zatím nerozhodnuto
- [ ] Ve Figmě (List articles) ještě přepsat „SEMESTER 1“ na „SEMESTR 1“

## Export do PDF
```bash
# ze složky s nainstalovaným puppeteer-core (npm i puppeteer-core), server na :8080 musí běžet
node ~/projects/portfolio/tools/article-pdf.mjs principy-ideo ~/Downloads/clanek.pdf [UČO]
```
- Styl detailu bez loaderu, úvodního obrázku, menu, ZPĚT a patičky; A4, zalomení bez trhání citací/seznamů, nadpis drží s obsahem
- Podnadpis „ONDŘEJ DÚBRAVČÍK ◆ SEMESTR n ◆ PŘEDMĚT“, šedá hlavička „jméno, UČO | název“, dole číslo strany
- UČO jen v PDF (parametr), na webu ani v repu není. PDF se dělá jen na vyžádání (Edventure Canvas PDF nechce)

## Spuštění lokálně
```bash
cd /Users/dubra/projects/portfolio
python3 -m http.server 8080
# otevřít http://localhost:8080
```
