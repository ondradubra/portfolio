/* ══════════════════════════════════════════════
   DETAIL ČLÁNKU – šablona article.html?id=<id>
   Závislosti: GSAP 3 + ScrollTrigger, common.js
══════════════════════════════════════════════ */

gsap.registerPlugin(ScrollTrigger);

// Za kolik s od začátku odjezdu loaderu se rozjede úvodní animace detailu
const INTRO_DELAY = 0.15;

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pageLoaded = new Promise(res =>
  document.readyState === 'complete' ? res() : window.addEventListener('load', res, { once: true }));

window.addEventListener('DOMContentLoaded', () => {
  const id = new URLSearchParams(location.search).get('id');
  let articles = [];

  // Loader (common.js) drží overlay, dokud není článek vykreslený
  // a nenačtou se všechny obrázky (hero + obrázky v obsahu)
  const ready = (async () => {
    try {
      const res = await fetch('data/articles.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      articles = await res.json();
      const article = articles.find(a => a.id === id);
      if (!article) {
        const notFound = new Error(`Článek "${id}" neexistuje`);
        notFound.notFound = true;
        throw notFound;
      }

      await renderArticle(article);
    } catch (err) {
      console.error('[article]', err);
      // Neexistující id ≠ chyba při načítání (síť, zastaralý skript v cache…)
      renderMissing(err.notFound === true);
    }
    await pageLoaded;
    await waitForAssets();
  })();

  // Výchozí stavy animací se nastaví už pod overlayem (pozastavená timeline),
  // obsah se pak rozjede ještě během odjezdu overlaye (wipe trvá 0.95 s)
  runLoader(ready, {
    onReveal: () => {
      initMenu(articles, { currentId: id });
      initMagneticButtons();
      const intro = initArticleAnimations();
      if (intro) gsap.delayedCall(INTRO_DELAY, () => intro.play());
    },
  });
});

/* ══════════════════════════════════════════════
   RENDER
══════════════════════════════════════════════ */
async function renderArticle(article) {
  document.title = `${article.title} – Ondřej Dúbravčík`;

  // ZPĚT vrací přímo na kartu článku na homepage
  document.getElementById('back-btn').href = `index.html#article-${encodeURIComponent(article.id)}`;

  const img = document.getElementById('article-hero-img');
  img.src = article.image;
  img.alt = '';

  document.getElementById('article-detail-title').textContent = article.title;

  // Podnadpis SEMESTR n ◆ PŘEDMĚT – stejný jako na kartě (common.js)
  const meta = createArticleMeta(article, 'p');
  meta.id = 'article-meta';
  document.getElementById('article-meta').replaceWith(meta);

  // Obsah = vlastní HTML fragment (autorský obsah repozitáře, ne uživatelský vstup)
  if (article.content) {
    const res = await fetch(article.content);
    if (!res.ok) throw new Error(`Obsah ${article.content}: HTTP ${res.status}`);
    document.getElementById('article-content').innerHTML = await res.text();
  }
}

function renderMissing(notFound = true) {
  const heading = notFound ? 'Článek nenalezen' : 'Článek se nepodařilo načíst';
  document.title = `${heading} – Ondřej Dúbravčík`;
  document.getElementById('article-hero').remove();
  document.getElementById('article-meta')?.remove();
  document.getElementById('article-detail-title').textContent = heading;
  const p = document.createElement('p');
  p.className = 'article-missing';
  p.textContent = notFound
    ? 'Tenhle článek tu není. Zkus se vrátit na přehled.'
    : 'Něco se pokazilo při načítání. Zkus stránku obnovit.';
  document.getElementById('article-content').replaceChildren(p);
}

/* ══════════════════════════════════════════════
   ANIMACE – decentní, sekce naskakují postupně
   1. obrázek se odkryje zespodu nahoru + lehký zoom-out
   2. podnadpis (semestr ◆ předmět) a nadpis vyjedou krátce za ním
   3. bloky obsahu (odstavce, nadpisy, seznamy)
      naskakují po dávkách, jak přicházejí do viewportu
   4. ZPĚT vyjede zleva
══════════════════════════════════════════════ */
function initArticleAnimations() {
  const hero    = document.getElementById('article-hero');
  const heroImg = document.getElementById('article-hero-img');
  const title   = document.getElementById('article-detail-title');
  const meta    = document.querySelector('#article-meta.article-meta');
  const blocks  = [...document.querySelectorAll('#article-content > *')];
  const back    = document.getElementById('back-btn');

  if (REDUCED_MOTION) return null;

  if (blocks.length) gsap.set(blocks, { opacity: 0, y: 24 });

  // Pozastavená – from/fromTo hned nastaví výchozí stavy (skryté pod overlayem),
  // přehraje se po odjetí loaderu
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });

  if (hero) {
    tl.fromTo(hero,
      { clipPath: 'inset(100% 0 0 0)' },
      { clipPath: 'inset(0% 0 0 0)', duration: 1.0, ease: 'power3.out' })  // rozjede se hned (navazuje na wipe)
      .from(heroImg, { scale: 1.08, duration: 1.6, ease: 'power3.out' }, '<');
  }

  // Podnadpis (SEMESTR ◆ PŘEDMĚT) těsně před nadpisem
  if (meta) tl.from(meta, { opacity: 0, y: 12, duration: 0.5 }, hero ? '-=0.6' : 0);
  tl.from(title, { opacity: 0, y: 30, duration: 0.7 }, meta ? '-=0.4' : (hero ? '-=0.55' : 0));
  tl.from(back,  { opacity: 0, x: -30, duration: 0.6 }, '-=0.3')
    .from('#menu-toggle-wrap', { autoAlpha: 0, y: -12, duration: 0.6 }, '<')
    // Obsah až po úvodu – jinak by první odstavce naskočily dřív než nadpis
    .add(() => revealBlocks(blocks), '-=0.35');

  return tl;
}

function revealBlocks(blocks) {
  if (!blocks.length) return;
  // Stagger max ~0.45 s na dávku – po skoku (End, reload odscrollované stránky)
  // padne do jedné dávky i 30 bloků a konec by se odkryl až po několika sekundách
  const reveal = batch => gsap.to(batch, {
    opacity: 1,
    y: 0,
    duration: 0.6,
    ease: 'power3.out',
    stagger: Math.min(0.09, 0.45 / batch.length),
    overwrite: true,
  });
  ScrollTrigger.batch(blocks, {
    start: 'top 92%',
    once: true,
    onEnter: reveal,
    // přeskočené bloky (už nad viewportem) se jen zobrazí
    onLeave: batch => gsap.set(batch, { opacity: 1, y: 0, overwrite: true }),
  });
}
