/* ══════════════════════════════════════════════
   PORTFOLIO – hlavní animační skript
   Závislosti: GSAP 3 + ScrollTrigger
══════════════════════════════════════════════ */

gsap.registerPlugin(ScrollTrigger);


/* ══════════════════════════════════════════════
   LAYOUT: centruj hero-block vertikálně
══════════════════════════════════════════════ */
function layoutHeroBlock() {
  const block = document.getElementById('hero-block');
  const top   = (window.innerHeight - block.offsetHeight) * 0.42;
  block.style.top = top + 'px';
  block.dataset.heroTop = top;
}

/* ══════════════════════════════════════════════
   MAIN INIT
══════════════════════════════════════════════ */
// Loader (common.js) drží fialový overlay, dokud nejsou načtená data,
// stránka (load) a všechny obrázky včetně karet článků
const pageLoaded = new Promise(res =>
  document.readyState === 'complete' ? res() : window.addEventListener('load', res, { once: true }));

document.addEventListener('DOMContentLoaded', () => {
  initFooterMarquee();   // hned – výška stránky musí být hotová před ScrollTriggery
  const ready = (async () => {
    // Články musí být v DOM dřív, než ScrollTrigger spočítá pozice
    await renderArticles();
    await pageLoaded;
    await waitForAssets();
  })();
  runLoader(ready, { onReveal: startPage });
});

// Spustí se na začátku odjezdu overlaye
function startPage() {
  initMenu(ARTICLES, { onNavigate: navigateHome });
  initMagneticButtons();
  initCardTransitions();
  initLogoScrollTop();
  scrollToHashArticle();
  layoutHeroBlock();

  // Při reloadu na odscrollované stránce (nebo návratu z detailu) přeskoč
  // hero animaci, nastav hero-block rovnou do header pozice
  if (window.scrollY > window.innerHeight * 0.3) {
    // Nastav přirozený výchozí stav — scrub si polohu sám dopočítá z scrollY
    gsap.set('#hero-block', { opacity: 1, y: 0, scale: 1, transformOrigin: 'left top' });
    gsap.set('#hero-meta',  { opacity: 1, y: 0 });
    initScrollAnimations();
  } else {
    initHeroAnimations();
  }
}

/* ══════════════════════════════════════════════
   ČLÁNKY – načtení z data/articles.json + render
   Pozn.: fetch nefunguje přes file:// → spouštět
   přes lokální server (viz context.md)
══════════════════════════════════════════════ */
let ARTICLES = [];

async function renderArticles() {
  try {
    const res = await fetch('data/articles.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    ARTICLES = await res.json();
  } catch (err) {
    console.error('[articles] Nepodařilo se načíst data/articles.json:', err);
    return;
  }

  const list = document.getElementById('articles-list');

  ARTICLES.forEach(article => {
    const row = el('article', 'article');
    row.id = `article-${article.id}`;
    row.dataset.semester = article.semester;

    const card = el('div', 'article-card');
    // Obrázek, nadpis i tlačítko vedou na detail (šablona article.html)
    const href = `article.html?id=${encodeURIComponent(article.id)}`;

    // Obrázek – odkaz, z tabového pořadí vyřazený (stejný cíl má nadpis).
    // .article-plane je 3D plocha (náklon řídí initArticleTilt),
    // tint = fialové zabarvení mimo střed, shine = odlesk za kurzorem
    const imgLink = el('a', 'article-image-link');
    imgLink.href = href;
    imgLink.tabIndex = -1;
    imgLink.setAttribute('aria-hidden', 'true');
    const plane = el('div', 'article-plane');
    const img = el('img', 'article-image');
    img.src     = article.image;
    img.alt     = '';   // bez lazy – loader čeká na všechny obrázky
    plane.append(img, el('span', 'article-tint'), el('span', 'article-shine'));
    imgLink.appendChild(plane);

    const body  = el('div', 'article-body');
    const meta  = createArticleMeta(article);   // SEMESTR n ◆ PŘEDMĚT (common.js)
    const title = el('h3', 'article-title');
    const titleLink = el('a', 'article-title-link', article.title);
    titleLink.href = href;
    title.appendChild(titleLink);
    const perex = el('p', 'article-perex', article.perex);
    body.append(meta, title, perex);

    const btn = el('a', 'btn article-btn', 'ŘEKNI MI VÍC');
    btn.href = href;
    btn.dataset.articleId = article.id;

    card.append(imgLink, body, btn);
    row.appendChild(card);
    list.appendChild(row);
  });
}

// Návrat z detailu (index.html#article-<id>): karty vznikají až po fetchi,
// takže prohlížeč na kotvu sám neodskočí → vycentruj kartu ručně.
// Stránka je pak odscrollovaná → load přeskočí intro (viz MAIN INIT).
function scrollToHashArticle() {
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (!target || !target.classList.contains('article')) return;
  history.scrollRestoration = 'manual';
  const r = target.getBoundingClientRect();
  window.scrollTo(0, r.top + window.scrollY - (window.innerHeight - r.height) / 2);
}

// Klik na logo (hero-block, ve zmenšené hlavičce) → plynule úplně nahoru
function initLogoScrollTop() {
  const logo = document.getElementById('hero-block');
  const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  logo.addEventListener('click', toTop);
  logo.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toTop(); }
  });
}

// Menu na homepage – "Návrat domů" a "O mně" jen odscrollují (bez reloadu)
function navigateHome(target) {
  if (target === 'home') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  }
  if (target === 'about') {
    document.getElementById('about').scrollIntoView({ behavior: 'smooth' });
    return true;
  }
  return false;
}

// Patička: text z data-text zopakovaný s kosočtverci. Dvě stejné skupiny
// (druhá jen pro plynulou smyčku → aria-hidden), každá delší než obrazovka.
const MARQUEE_REPEAT = 5;   // skupina musí být delší než nejširší obrazovka

function initFooterMarquee() {
  const box = document.querySelector('#site-footer .marquee');
  if (!box || box.childElementCount) return;
  const text = box.dataset.text;

  const track = el('div', 'marquee-track');
  for (let g = 0; g < 2; g++) {
    const group = el('div', 'marquee-group');
    if (g) group.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < MARQUEE_REPEAT; i++) {
      const t = el('span', 'marquee-text', text);
      // čtečka přečte text jen jednou
      if (g || i) t.setAttribute('aria-hidden', 'true');
      const sep = el('span', 'marquee-sep');
      sep.setAttribute('aria-hidden', 'true');
      group.append(t, sep);
    }
    track.appendChild(group);
  }
  box.appendChild(track);
}

// Malý helper: element s třídou a textem (textContent → bezpečné vůči HTML v datech)
function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

/* ══════════════════════════════════════════════
   2. HERO MICRO-ANIMACE (ihned po intro)
══════════════════════════════════════════════ */
function initHeroAnimations() {
  gsap.set('#hero-block', { x: -55, opacity: 0 });
  gsap.set('#hero-meta',  { y: 14,  opacity: 0 });

  // initScrollAnimations voláme až po dohrání hero animace –
  // jinak GSAP zachytí opacity:0 jako výchozí stav scrub animací
  // a po zpátečním scrollu by kontakty zůstaly skryté.
  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    delay: 0.3,          // startuje během odjezdu loaderu
    onComplete: initScrollAnimations,
  });

  // Hero block slide in + fade (jméno + PORTFOLIO SVG jako celek)
  tl.to('#hero-block', {
    x: 0,
    opacity: 1,
    duration: 0.75,
    ease: 'power4.out',
  });

  // Kontakty + CTA
  tl.to('#hero-meta', {
    y: 0,
    opacity: 1,
    duration: 0.55,
  }, '-=0.4');
}

/* ══════════════════════════════════════════════
   3. SCROLL ANIMACE
══════════════════════════════════════════════ */
function initScrollAnimations() {
  const block = document.getElementById('hero-block');

  // Cílová výška hero-blocku v headeru (~68px: malé jméno + malý SVG)
  const TARGET_H   = 68;
  const TARGET_TOP = 14; // px od vrchu viewportu

  /* ── 3a. Hero-block morph do headeru ── */
  // Funkční hodnoty + invalidateOnRefresh → po resize se přepočítají
  // z nové velikosti bloku (layoutHeroBlock běží v refreshInit)
  gsap.to('#hero-block', {
    y:     () => TARGET_TOP - parseFloat(block.dataset.heroTop),
    scale: () => TARGET_H / block.offsetHeight,
    transformOrigin: 'left top',
    ease: 'none',
    scrollTrigger: {
      trigger: '#about',
      start: 'top 88%',
      end: 'top 42%',   // kratší range = rychlejší
      scrub: 0.6,        // nižší = rychlejší odezva na scroll
      invalidateOnRefresh: true,
    }
  });

  // Tlačítko MENU je vidět pořád: nahoře nad fotkou inverzně (blend difference),
  // jakmile foto vybledne (O mně přijíždí), přepne se na tlumené černé (.is-scrolled)
  // (jen podle startu – konec rozsahu nehraje roli, stav se dorovná i po refreshi)
  const menuWrap = document.getElementById('menu-toggle-wrap');
  const syncMenu = self => menuWrap.classList.toggle('is-scrolled', self.scroll() >= self.start);
  ScrollTrigger.create({
    trigger: '#about',
    start: 'top 55%',
    onEnter: syncMenu,
    onLeaveBack: syncMenu,
    onRefresh: syncMenu,
  });

  // Bílý fade pod headerem naběhne spolu s morphem
  gsap.to('#top-fade', {
    opacity: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: '#about',
      start: 'top 70%',
      end: 'top 42%',
      scrub: 0.6,
    }
  });

  /* ── 3b. Kontakty + CTA zmizí ── */
  gsap.to('#hero-meta', {
    opacity: 0,
    y: -18,
    ease: 'none',
    scrollTrigger: {
      trigger: '#about',
      start: 'top 90%',
      end: 'top 68%',
      scrub: 0.5,
    }
  });

  /* ── 3c. Foto opacity: 1 → 0.08 ── */
  gsap.to('#main-photo', {
    opacity: 0.08,
    ease: 'none',
    scrollTrigger: {
      trigger: '#about',
      start: 'top 80%',
      end: 'top 30%',
      scrub: 1,
    }
  });

  /* ── 3e. About obsah přijede ── */
  // Nadpis se objeví písmeno po písmenu (revealHeading)
  revealHeading(document.getElementById('about-heading'), {
    trigger: '#about-heading',
    start: 'top 65%',
  });

  gsap.from('#about-text', {
    opacity: 0,
    y: 16,
    duration: 0.55,
    ease: 'power2.out',
    scrollTrigger: {
      trigger: '#about',
      start: 'top 44%',
      toggleActions: 'play none none reverse',
    }
  });

  /* ── 4. Články ── */
  initArticleAnimations();

  /* ── 5. Blur-out při odscrollování (mléčné sklo) – O mně + karty článků ── */
  // Karty článků jsou vysoké → začnou se mlžit až výš než O mně
  [['#about-content', 'center 32%'],
   ...[...document.querySelectorAll('.article-card')].map(c => [c, 'center 18%'])
  ].forEach(([content, start]) => {
    gsap.to(content, {
      filter: 'blur(16px)',
      opacity: 0.08,
      ease: 'none',
      scrollTrigger: {
        trigger: content,
        start,
        end:   'top -10%',
        scrub: 1.4,
      }
    });
  });
}

/* ══════════════════════════════════════════════
   REVEAL HEADING – písmeno po písmenu
   Rozdělí text na .ch spany, ty postupně
   (zleva) spadnou shora a zviditelní se.
   Reusable pro jakýkoli nadpis.

   @param el      – DOM element s textem nadpisu
   @param trigger – objekt { trigger, start } pro ScrollTrigger
══════════════════════════════════════════════ */
function revealHeading(el, { trigger, start = 'top 42%' } = {}) {
  // Rozděl text na <span> na každý znak
  el.innerHTML = [...el.textContent].map(ch =>
    ch === ' ' ? '<span class="ch">&nbsp;</span>' : `<span class="ch">${ch}</span>`
  ).join('');

  gsap.from(el.querySelectorAll('.ch'), {
    opacity: 0,
    y: '-0.3em',
    duration: 0.25,
    stagger: 0.04,
    ease: 'power3.out',
    scrollTrigger: {
      trigger,
      start,
      toggleActions: 'play none none reverse',
    },
  });
}

/* ══════════════════════════════════════════════
   ČLÁNKY – scroll animace
   - karta přijede zespodu
   - 3D náklon obrázku (initArticleTilt)
══════════════════════════════════════════════ */
function initArticleAnimations() {
  const rows = [...document.querySelectorAll('.article')];

  rows.forEach(row => {
    // Reveal – animuje se celý řádek, opacity karty patří blur-outu (sekce 5)
    gsap.from(row, {
      opacity: 0,
      y: 40,
      duration: 0.6,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: row,
        start: 'top 85%',
        toggleActions: 'play none none reverse',
      }
    });

  });

  initArticleTilt(rows);
}

/* ══════════════════════════════════════════════
   3D KARTY ČLÁNKŮ (inspirace robin-noguier.com,
   tam WebGL – tady čisté CSS 3D transformace)
   Každý snímek se pro kartu spočítá vzdálenost
   středu od středu viewportu d ∈ ⟨-1.4, 1.4⟩
   a plynule (lerp) se dotáhne. CSS z proměnných
   skládá náklon, zmenšení, odbarvení a tint:
     --d   znaménková vzdálenost (náklon rotateX)
     --ad  |d| oříznuté na 0–1 (odbarvení, tint)
     --mx/--my  kurzor nad obrázkem (−1…1)
     --h   hover 0–1 (natočení k myši + odlesk)
   Plochy jsou rovné s ostrými rohy (bez prohnutí).
══════════════════════════════════════════════ */
const TILT_LERP     = 0.09;  // dojezd (nižší = líněji)
const TILT_RANGE    = 0.75;  // d = 1 ve vzdálenosti 0.75 × výšky viewportu

function initArticleTilt(rows) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const items = rows.map(row => {
    const card  = row.querySelector('.article-card');
    const media = row.querySelector('.article-image-link');
    const it = {
      card,
      d: 0, mx: 0, my: 0, h: 0,      // aktuální (vyhlazené) hodnoty
      tmx: 0, tmy: 0, th: 0,          // cílové hodnoty z kurzoru
      init: false,
    };

    // Kurzor nad obrázkem → natočení k myši + odlesk
    media.addEventListener('pointermove', e => {
      const r = media.getBoundingClientRect();
      it.tmx = ((e.clientX - r.left) / r.width)  * 2 - 1;
      it.tmy = ((e.clientY - r.top)  / r.height) * 2 - 1;
      it.th  = 1;
    });
    media.addEventListener('pointerleave', () => { it.tmx = it.tmy = it.th = 0; });
    return it;
  });

  const lerp = (a, b, t) => a + (b - a) * t;

  gsap.ticker.add(() => {
    const vh = window.innerHeight;

    items.forEach(it => {
      const r = it.card.getBoundingClientRect();
      // Mimo dosah obrazovky nepočítat (karta je tam stejně schovaná)
      if (it.init && (r.bottom < -vh * 0.5 || r.top > vh * 1.5)) return;

      const target = gsap.utils.clamp(-1.4, 1.4,
        (r.top + r.height / 2 - vh / 2) / (vh * TILT_RANGE));

      // První snímek bez dojezdu, ať karty "nenaskočí" z nuly
      const t = it.init ? TILT_LERP : 1;
      it.d  = lerp(it.d,  target, t);
      it.mx = lerp(it.mx, it.tmx, 0.12);
      it.my = lerp(it.my, it.tmy, 0.12);
      it.h  = lerp(it.h,  it.th,  0.1);
      it.init = true;

      const ad = Math.min(1, Math.abs(it.d));
      const s  = it.card.style;
      s.setProperty('--d',  it.d.toFixed(4));
      s.setProperty('--ad', ad.toFixed(4));
      s.setProperty('--mx', it.mx.toFixed(4));
      s.setProperty('--my', it.my.toFixed(4));
      s.setProperty('--h',  it.h.toFixed(4));
    });
  });
}

/* ══════════════════════════════════════════════
   RESIZE
   ScrollTrigger při resize sám volá refresh();
   hero-block přecentrujeme ještě před ním, aby
   morph (3a) četl nové heroTop
══════════════════════════════════════════════ */
ScrollTrigger.addEventListener('refreshInit', layoutHeroBlock);
