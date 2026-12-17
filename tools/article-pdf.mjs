/* ══════════════════════════════════════════════
   PDF článku ve stylu detailu (bez loaderu, úvodního obrázku, menu, ZPĚT)

   node tools/article-pdf.mjs <id> <výstup.pdf> [UČO]

   - potřebuje běžící server na :8080 (python3 -m http.server 8080)
   - puppeteer-core se načítá z aktuální složky (cwd) – spouštět ze složky,
     kde je nainstalovaný (npm i puppeteer-core), ne v repu
   - podnadpis: JMÉNO ◆ SEMESTR n ◆ PŘEDMĚT; šedá hlavička: jméno (+ UČO) | název článku
   - UČO se předává parametrem, v repu není
══════════════════════════════════════════════ */
import { createRequire } from 'module';
const puppeteer = createRequire(process.cwd() + '/')('puppeteer-core');

const [id, out, uco] = process.argv.slice(2);
if (!id || !out) {
  console.error('Použití: node tools/article-pdf.mjs <id> <výstup.pdf> [UČO]');
  process.exit(1);
}

const AUTHOR = 'Ondřej Dúbravčík';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
const p = await b.newPage();
await p.setViewport({ width: 1100, height: 1400 });
// reduced-motion → bez animací, loader jen zmizí
await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await p.goto(`http://localhost:8080/article.html?id=${encodeURIComponent(id)}`, { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 3000));

await p.addStyleTag({ content: `
  #intro-overlay, #article-hero, #back-btn, #menu-toggle-wrap, .menu-overlay, #site-footer, .card-transition { display:none !important; }
  html, body { background:#fff !important; }
  #article-main { padding: 0 !important; }
  #article-content > * { opacity:1 !important; transform:none !important; }
  /* block místo flexu – ve flexu Chrome ignoruje break-after */
  #article-content { display:block !important; }
  #article-content > * + * { margin-top: 18px; }
  #article-content > h2:not(:first-child) { margin-top: 48px; }
  #article-content blockquote { margin: 18px 0 0 !important; }
  #article-content h2, #article-content blockquote, #article-content ul, #article-content p { break-inside: avoid; }
  #article-content h2 { break-after: avoid; }
` });

const title = await p.evaluate(author => {
  const meta = document.querySelector('#article-meta');
  const sep = document.createElement('span');
  sep.className = 'article-meta-sep';
  meta.prepend(author, sep);
  return document.getElementById('article-detail-title').textContent;
}, AUTHOR);

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const left = uco ? `${AUTHOR}, UČO ${uco}` : AUTHOR;
const small = 'font-size:8px;font-family:-apple-system,Helvetica,sans-serif;color:#999';

await p.emulateMediaType('screen');
await p.pdf({
  path: out,
  format: 'A4',
  printBackground: true,
  margin: { top: '22mm', bottom: '22mm', left: '18mm', right: '18mm' },
  displayHeaderFooter: true,
  headerTemplate: `<div style="width:100%;padding:0 18mm;${small};display:flex;justify-content:space-between"><span>${esc(left)}</span><span>${esc(title)}</span></div>`,
  footerTemplate: `<div style="width:100%;${small};text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
});
await b.close();
console.log(out);
