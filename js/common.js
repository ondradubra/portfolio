/* ══════════════════════════════════════════════
   SPOLEČNÉ – sdílí index.html i article.html
   Závislosti: GSAP 3
══════════════════════════════════════════════ */

/* MICRO: magnetický hover na všech .btn
   (CTA v hero, "Řekni mi víc" v kartách, ZPĚT v detailu)
   Volat po vykreslení dynamických tlačítek; opakované
   volání je bezpečné (data-magnetic). */
function initMagneticButtons() {
  document.querySelectorAll('.btn').forEach(btn => {
    if (btn.dataset.magnetic) return;
    btn.dataset.magnetic = '1';

    btn.addEventListener('mousemove', (e) => {
      const r  = btn.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width  / 2) * 0.28;
      const dy = (e.clientY - r.top  - r.height / 2) * 0.28;
      gsap.to(btn, { x: dx, y: dy, duration: 0.3, ease: 'power2.out' });
    });

    btn.addEventListener('mouseleave', () => {
      gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.45)' });
    });
  });
}

/* PODNADPIS ČLÁNKU – „SEMESTR n ◆ NÁZEV PŘEDMĚTU“
   Stejný na kartě (homepage) i v detailu. Předmět
   (pole `course`) je volitelný. Styl: .article-meta */
function createArticleMeta(article, tag = 'span') {
  const meta = document.createElement(tag);
  meta.className = 'article-meta';
  meta.textContent = `SEMESTR ${article.semester}`;
  if (article.course) {
    const sep = document.createElement('span');
    sep.className = 'article-meta-sep';
    sep.setAttribute('aria-hidden', 'true');
    meta.append(sep, article.course);
  }
  return meta;
}

/* ══════════════════════════════════════════════
   MENU – tlačítko MENU + overlay "harmonika"
   Figma: "Menu button" (22:164), "Overlay menu" (22:48)

   initMenu(articles, { currentId, onNavigate })
   - articles   … pole z data/articles.json
   - currentId  … id právě otevřeného článku (detail)
   - onNavigate … volitelný handler pro odkazy na
                  homepage (vrací true = zpracováno)

   Sloupce: 6 semestrů (otevřený 374 px, sbalené
   105 px se svislým popiskem) + černý panel s
   výchozím menu. Otevření: sloupce se rozvinou
   zleva doprava (clip-path, stagger) jako harmonika.
   Přepnutí semestru: CSS transition flex-basis.
══════════════════════════════════════════════ */
const MENU_SEMESTERS = 6;
// Barvy sloupců dle Figmy – od nejsvětlejšího
// Šipka u odkazů na články v menu (barvu dědí z currentColor)
const MENU_ARROW_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
const MENU_COLORS = ['#B200FF', '#A203E7', '#8600C0', '#650190', '#4D046C', '#3A0053'];

function initMenu(articles = [], { currentId = null, onNavigate = null } = {}) {
  const current = articles.find(a => a.id === currentId);
  const startSemester = current ? Number(current.semester) : 1;

  /* ── Tlačítko MENU ── */
  const wrap = document.createElement('div');
  wrap.id = 'menu-toggle-wrap';
  wrap.innerHTML = `
    <button id="menu-toggle" type="button" aria-expanded="false" aria-controls="menu-overlay">
      <img src="assets/icons/menu.svg" alt="" />
      <span class="menu-label">MENU</span>
    </button>`;
  document.body.appendChild(wrap);
  const toggle = wrap.querySelector('#menu-toggle');

  /* ── Overlay ── */
  const overlay = document.createElement('div');
  overlay.id = 'menu-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Menu');
  overlay.setAttribute('aria-hidden', 'true');

  const columns = [];

  for (let n = 1; n <= MENU_SEMESTERS; n++) {
    const sem = document.createElement('section');
    sem.className = 'menu-sem';
    sem.dataset.semester = n;
    sem.style.setProperty('--sem-bg', MENU_COLORS[n - 1] || MENU_COLORS[MENU_COLORS.length - 1]);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'menu-sem-toggle';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = `<span class="menu-sem-vertical">SEMESTR ${n}</span>`;

    const body = document.createElement('div');
    body.className = 'menu-sem-body';
    const heading = document.createElement('p');
    heading.className = 'menu-sem-heading';
    heading.textContent = `SEMESTR ${n}`;
    body.appendChild(heading);

    const semArticles = articles.filter(a => Number(a.semester) === n);
    if (semArticles.length) {
      const ul = document.createElement('ul');
      ul.className = 'menu-links';
      semArticles.forEach(a => {
        const li = document.createElement('li');
        // Řádek odkazu: název + šipka v kroužku (místo podtržení)
        const link = document.createElement('a');
        link.className = 'menu-link';
        link.href = `article.html?id=${encodeURIComponent(a.id)}`;
        const title = document.createElement('span');
        title.className = 'menu-link-title';
        title.textContent = a.title;
        const arrow = document.createElement('span');
        arrow.className = 'menu-link-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.innerHTML = MENU_ARROW_SVG;
        link.append(title, arrow);
        if (a.id === currentId) {
          link.setAttribute('aria-current', 'page');
          const now = document.createElement('span');
          now.className = 'menu-link-now';
          now.textContent = 'Právě čteš';
          title.prepend(now);
        }
        li.appendChild(link);
        ul.appendChild(li);
      });
      body.appendChild(ul);
    } else {
      const empty = document.createElement('p');
      empty.className = 'menu-empty';
      empty.textContent = 'Články přibudou.';
      body.appendChild(empty);
    }

    btn.addEventListener('click', () => openSemester(n));
    sem.append(btn, body);
    overlay.appendChild(sem);
    columns.push(sem);
  }

  const main = document.createElement('div');
  main.className = 'menu-main';
  main.innerHTML = `
    <button id="menu-close" type="button">
      <img src="assets/icons/close.svg" alt="" />
      <span class="menu-label">Zavřít</span>
    </button>
    <nav aria-label="Hlavní">
      <ul class="menu-nav">
        <li><a href="index.html" data-nav="home"><img src="assets/icons/home.svg" alt="" /><span class="menu-label">Návrat domů</span></a></li>
        <li><a href="index.html#about" data-nav="about"><img src="assets/icons/about.svg" alt="" /><span class="menu-label">O mně</span></a></li>
      </ul>
    </nav>`;
  overlay.appendChild(main);
  columns.push(main);
  document.body.appendChild(overlay);

  const closeBtn = main.querySelector('#menu-close');
  const isMobile = () => window.matchMedia('(max-width: 768px)').matches;

  /* ── Přepnutí semestru (harmonika) ── */
  function openSemester(n) {
    columns.slice(0, MENU_SEMESTERS).forEach(sem => {
      const open = Number(sem.dataset.semester) === n;
      sem.classList.toggle('is-open', open);
      sem.querySelector('.menu-sem-toggle').setAttribute('aria-expanded', String(open));
    });
    // Odkazy nově otevřeného semestru naskočí postupně
    const items = overlay.querySelectorAll(`.menu-sem[data-semester="${n}"] .menu-links li, .menu-sem[data-semester="${n}"] .menu-empty`);
    if (items.length) {
      gsap.fromTo(items, { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.06, delay: 0.3, ease: 'power2.out', overwrite: true });
    }
  }

  /* ── Otevřít / zavřít overlay ── */
  let isOpen = false;
  let tl = null;

  function open() {
    if (isOpen) return;
    isOpen = true;
    openSemester(startSemester);
    overlay.classList.add('is-visible');
    overlay.setAttribute('aria-hidden', 'false');
    toggle.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';

    // Harmonika: sloupce se rozvinou jeden po druhém
    // (desktop zleva doprava, mobil shora dolů)
    const hidden = isMobile() ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)';
    tl?.kill();
    tl = gsap.timeline()
      .fromTo(columns, { clipPath: hidden }, {
        clipPath: 'inset(0 0% 0% 0)',
        duration: 0.6,
        ease: 'power3.inOut',
        stagger: 0.07,
        clearProps: 'clipPath',
      })
      .fromTo(main.querySelectorAll('.menu-nav li, #menu-close'), { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.07, ease: 'power2.out' }, '-=0.25');

    closeBtn.focus({ preventScroll: true });
  }

  function close({ instant = false } = {}) {
    if (!isOpen) return;
    isOpen = false;
    toggle.setAttribute('aria-expanded', 'false');
    overlay.setAttribute('aria-hidden', 'true');

    const finish = () => {
      overlay.classList.remove('is-visible');
      gsap.set(columns, { clearProps: 'clipPath' });
      document.documentElement.style.overflow = '';
    };

    tl?.kill();
    if (instant) { finish(); return; }

    // Složení harmoniky v opačném pořadí
    const hidden = isMobile() ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)';
    tl = gsap.timeline({ onComplete: finish })
      .to(columns, {
        clipPath: hidden,
        duration: 0.45,
        ease: 'power3.inOut',
        stagger: { each: 0.05, from: 'end' },
      });
    toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen) close();
  });

  // Navigace – stránka může odkazy obsloužit sama (homepage: scroll místo reloadu)
  main.querySelectorAll('[data-nav]').forEach(link => {
    link.addEventListener('click', e => {
      if (onNavigate && onNavigate(link.dataset.nav)) {
        e.preventDefault();
        close({ instant: true });
      }
    });
  });

  return { open, close, toggle: wrap };
}

/* ══════════════════════════════════════════════
   LOADER – fialový overlay s PF logem
   Sdílený pro homepage i detail článku.
   runLoader(ready) → Promise (resolve po odjetí)
   1. logo naběhne (pokud stránka nepřišla z
      přechodu karty – tam už logo svítí)
   2. čeká na `ready` (data + všechny obrázky +
      fonty), minimálně LOADER_MIN_HOLD
   3. šikmý wipe doleva (clip-path + x −10vw)
   onReveal se zavolá na začátku wipe → obsah
   stránky může naskakovat už během odjezdu.
══════════════════════════════════════════════ */
const LOADER_MIN_HOLD  = 0.8;   // s – logo je vidět aspoň takhle dlouho
const ASSETS_TIMEOUT   = 8000;  // ms – pomalé obrázky nesmí loader zablokovat navždy
const TRANSITION_FLAG  = 'pf-card-transition';

// Přišla stránka z přechodu karty? Flag nastaví playCardTransition,
// inline skript v <head> podle něj hned přidá html.from-transition
// (fialové pozadí, overlay bez loga – ještě před prvním vykreslením)
function cameFromTransition() {
  try { sessionStorage.removeItem(TRANSITION_FLAG); } catch {}
  return document.documentElement.classList.contains('from-transition');
}

// Počká na fonty a na všechny <img> v dokumentu (i chybové = hotové)
function waitForAssets() {
  const imgs = [...document.images].map(img => {
    // lazy obrázek mimo viewport by se nenačetl nikdy → loader by visel do timeoutu
    if (img.loading === 'lazy') img.loading = 'eager';
    if (img.complete) return Promise.resolve();
    return new Promise(res => {
      img.addEventListener('load',  res, { once: true });
      img.addEventListener('error', res, { once: true });
    });
  });
  const all = Promise.all([document.fonts?.ready, ...imgs]);
  const timeout = new Promise(res => setTimeout(res, ASSETS_TIMEOUT));
  return Promise.race([all, timeout]);
}

function runLoader(ready, { onReveal, onDone } = {}) {
  const overlay = document.getElementById('intro-overlay');
  const logo    = document.getElementById('intro-logo');
  const fromTransition = cameFromTransition();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  return new Promise(resolve => {
    const intro = gsap.timeline();
    if (!fromTransition) {
      intro.from(logo, { scale: 0.88, opacity: 0, duration: 0.6, ease: 'power2.out' });
    }
    // Z přechodu karty: fialová už svítí, jen počkat na načtení (krátký hold)
    const minHold = new Promise(res =>
      setTimeout(res, (fromTransition ? 0.25 : LOADER_MIN_HOLD) * 1000));

    Promise.all([ready, minHold, intro.then()]).then(() => {
      const finish = () => {
        overlay.style.display = 'none';
        document.documentElement.classList.remove('from-transition');
        onDone?.();
        resolve();
      };
      onReveal?.();

      if (reduced) {
        gsap.to(overlay, { opacity: 0, duration: 0.3, onComplete: finish });
        return;
      }
      // Šikmý wipe doleva: horní hrana zmizí dřív než spodní
      gsap.to(overlay, {
        clipPath: 'polygon(0 0, 0% 0, -25% 100%, 0 100%)',
        x: '-10vw',
        duration: 0.95,
        ease: 'power3.inOut',
        onComplete: finish,
      });
    });
  });
}

/* ══════════════════════════════════════════════
   PŘECHOD KARTA → DETAIL
   Klik na obrázek / nadpis / tlačítko karty:
   1. nad obrázek se položí kopie natočené plochy
      (stejné CSS proměnné → stejný 3D náklon)
   2. obrázek se zalije fialovou
   3. plocha se narovná a roztáhne na celou
      obrazovku (WAAPI: matrix3d → none)
   4. hned navigace – fialová plocha zůstává až
      do vykreslení detailu; ten začne celý
      fialový (flag v sessionStorage → třída
      html.from-transition z <head>), overlay pak
      odjede a teprve potom naskočí obsah
══════════════════════════════════════════════ */
const TILT_VARS = ['--d', '--ad', '--mx', '--my', '--h', '--side', '--tilt'];

function initCardTransitions() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('.article-card').forEach(card => {
    card.addEventListener('click', e => {
      const link = e.target.closest('a[href]');
      if (!link || !card.contains(link)) return;
      // Nové okno / tab / stažení → nechat prohlížeči
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      playCardTransition(card, link.href);
    });
  });

  // Návrat tlačítkem Zpět z bfcache → uklidit po přechodu
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    document.querySelectorAll('.card-transition').forEach(n => n.remove());
    document.querySelectorAll('.article-plane').forEach(p => (p.style.visibility = ''));
    document.documentElement.classList.remove('is-transitioning');
    document.documentElement.style.background = '';
    const overlay = document.getElementById('intro-overlay');
    if (overlay) overlay.style.display = 'none';
  });
}

function playCardTransition(card, href) {
  if (document.documentElement.classList.contains('is-transitioning')) return;
  document.documentElement.classList.add('is-transitioning');

  const media = card.querySelector('.article-image-link');
  const plane = card.querySelector('.article-plane');
  const r     = media.getBoundingClientRect();   // netransformovaný box plochy
  const cs    = getComputedStyle(card);
  const matrix = getComputedStyle(plane).transform;

  // Scéna = stejný box a perspektiva jako .article-image-link
  const stage = document.createElement('div');
  stage.className = 'card-transition';
  TILT_VARS.forEach(v => stage.style.setProperty(v, cs.getPropertyValue(v)));
  Object.assign(stage.style, {
    left: r.left + 'px', top: r.top + 'px',
    width: r.width + 'px', height: r.height + 'px',
  });

  const clone = plane.cloneNode(true);
  clone.style.transform = matrix;               // zmrazit aktuální náklon
  const fill = document.createElement('span');
  fill.className = 'card-transition-fill';
  clone.appendChild(fill);
  stage.appendChild(clone);
  document.body.appendChild(stage);
  plane.style.visibility = 'hidden';

  const ease = 'cubic-bezier(0.76, 0, 0.24, 1)';

  // 1) zalití fialovou
  fill.animate([{ opacity: 0 }, { opacity: 1 }],
    { duration: 380, easing: 'ease-out', fill: 'forwards' });

  // 2) narovnání + roztažení na fullscreen (začne během zalévání)
  const grow = { duration: 900, delay: 180, easing: ease, fill: 'forwards' };
  clone.animate([{ transform: matrix }, { transform: 'none' }], grow);
  const growStage = stage.animate([
    { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' },
    { left: '0px', top: '0px', width: '100vw', height: '100vh' },
  ], grow);

  // 3) z fullscreen plochy se stane loader overlay (logo naběhne), pak navigace
  // Scéna zůstává fialová přes celou obrazovku až do vykreslení detailu
  // (html pozadí fialové pro jistotu, aby nikde neprosvitla bílá)
  growStage.finished.then(() => {
    document.documentElement.style.background = 'var(--purple)';
    try { sessionStorage.setItem(TRANSITION_FLAG, '1'); } catch {}
    location.href = href;
  });
}
