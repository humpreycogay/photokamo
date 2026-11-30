// Retakes the tutorial's pictures (images/tutorial/*.webp) by driving the real app in headless Chromium. Guide: docs/TUTORIAL.md
//   node tools/tutorial-shots.mjs --check                     no browser: steps, recipes and pictures agree
//   PLAYWRIGHT=/tmp/pw/node_modules/playwright/index.mjs node tools/tutorial-shots.mjs [edit|collage|edit-surprise …]
// Dev-only; Playwright is NOT a repo dependency: mkdir /tmp/pw && (cd /tmp/pw && npm i playwright && npx playwright install chromium)
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const repo = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, ''), base = 'http://localhost:8080/', folder = `${repo}/images/tutorial`;
const { pictureName, tours } = await import(new URL('../js/tutorial-steps.js', import.meta.url));

// ---------- Recipes: one per step. `target` = what the outline goes round (the first visible match); `before` sets the app up. ----------
const openTab = id => page => page.click(`#${id}`);
const toTop = page => page.evaluate(() => { for (const box of document.querySelectorAll('#collagePanel, #collagePanel *')) if (box.scrollTop) box.scrollTop = 0; });
const recipes = {
  'edit-looks': { target: '.look-grid-scroll' },
  'edit-surprise': { target: '#surpriseButton', before: page => page.evaluate(() => document.querySelector('[data-preset="golden-hour"]').click()) },
  'edit-film-settings': { target: '[data-film-settings]', film: true },
  'edit-tools': { target: '.control-tabs', before: openTab('adjustTab') },
  'edit-compare': { target: '#holdButton' },
  'edit-photos': { target: '#stripAdd' },
  'edit-collage': { target: '#collageButton' },
  'edit-save': { target: '#exportButton, #saveButton' },
  'collage-layouts': { target: '#collageLayoutPanel', before: page => toTop(page) },
  'collage-photo': { target: '#collageSlots [role=option]', before: page => page.locator('#collageSlots [role=option]').first().click() },
  'collage-paper': { target: '#collagePaperTab', before: async page => { await openTab('collagePaperTab')(page); await toTop(page); } },
  'collage-stickers': { target: '#collageStickersTab', before: async page => { await openTab('collageStickersTab')(page); await toTop(page); } },
  'collage-save': { target: '#exportButton, #saveButton' }
};
const layouts = {
  desktop: { viewport: { width: 1280, height: 800 }, clip: [800, 500], out: [1440, 900] }, // .tutorial-picture shapes: 8 / 5 and 1
  phone: { viewport: { width: 390, height: 844 }, clip: [390, 390], out: [780, 780], isMobile: true, hasTouch: true }
};
const themes = ['dark', 'light'], looks = ['golden-hour', 'silver-mono', 'cinema-teal', 'rose-memory'];
const steps = Object.entries(tours).flatMap(([tour, { steps }]) => steps.map(step => ({ tour, id: step.id, key: `${tour}-${step.id}` })));

// ---------- Check ----------
const wanted = steps.flatMap(({ tour, id }) => Object.keys(layouts).flatMap(layout => themes.map(theme => pictureName(tour, id, layout, theme))));
function check() {
  const problems = [];
  for (const { key } of steps) if (!recipes[key]) problems.push(`no recipe for step ${key}`);
  for (const key of Object.keys(recipes)) if (!steps.some(step => step.key === key)) problems.push(`recipe ${key} has no step`);
  for (const file of wanted) if (!existsSync(`${repo}/${file}`)) problems.push(`missing ${file}`);
  for (const file of existsSync(folder) ? readdirSync(folder) : []) if (file.endsWith('.webp') && !wanted.includes(`images/tutorial/${file}`)) problems.push(`unused images/tutorial/${file}`);
  for (const problem of problems) console.error(problem);
  console.log(problems.length ? `${problems.length} problems` : `ok: ${steps.length} steps, ${wanted.length} pictures`);
  if (problems.length) process.exitCode = 1;
}
if (process.argv.includes('--check')) { check(); process.exit(); }

// ---------- Capture ----------
const only = process.argv.slice(2);
const chosen = steps.filter(step => !only.length || only.some(name => step.key === name || step.tour === name));
if (!chosen.length) { console.error(`No step matches. Steps: ${steps.map(step => step.key).join(', ')}`); process.exit(1); }
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const types = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm',
  jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', wav: 'audio/wav' };
const browser = await chromium.launch({ executablePath: process.env.PKCHROME || undefined });
mkdirSync(folder, { recursive: true });

/** The app with four photos, each in its own look, in the given layout and theme. */
async function openApp(layout, theme) {
  const { viewport, isMobile, hasTouch } = layouts[layout];
  const context = await browser.newContext({ viewport, isMobile, hasTouch, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await context.route(`${base}**`, route => { // the repo's own files; no server needed
    let path = decodeURIComponent(new URL(route.request().url()).pathname); if (path.endsWith('/')) path += 'index.html';
    const file = repo + path;
    if (!existsSync(file) || !statSync(file).isFile()) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, body: readFileSync(file), contentType: types[file.split('.').pop()] || 'application/octet-stream' });
  });
  await context.addInitScript(theme => { localStorage.setItem('photokamo:theme', theme); localStorage.setItem('photokamo:tutorial-seen', 'edit,collage'); localStorage.setItem('photokamo:recovery', 'off'); }, theme);
  const page = await context.newPage();
  page.on('pageerror', error => { console.error('page error:', error.message); process.exitCode = 1; });
  await page.goto(`${base}?dev`); await page.waitForSelector('#splash', { state: 'detached', timeout: 30000 });
  const buffer = readFileSync(`${repo}/images/model.jpg`);
  await page.setInputFiles('#fileInput', looks.map((_, index) => ({ name: `portrait-${index + 1}.jpg`, mimeType: 'image/jpeg', buffer })));
  await page.waitForFunction(count => document.querySelectorAll('#stripList [role=option]').length === count, looks.length);
  for (let index = looks.length - 1; index >= 0; index--) { // ends on the first photo
    await page.locator('#stripList [role=option]').nth(index).click(); await page.waitForTimeout(700);
    await page.evaluate(id => document.querySelector(`[data-preset="${id}"]`).click(), looks[index]); await page.waitForTimeout(900);
  }
  await page.waitForFunction(() => [...document.querySelectorAll('[data-preset] .look-thumb')].every(thumb => thumb.classList.contains('has-preview')), null, { timeout: 30000 });
  return { context, page };
}
/** Outlines the target, then takes the part of the screen around it, as WebP. */
async function shoot(page, layout, target) {
  const { viewport, clip: [width, height], out } = layouts[layout];
  const rect = await page.evaluate(selector => {
    const shown = [...document.querySelectorAll(selector)].find(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
    if (!shown) return null;
    const own = shown.getBoundingClientRect(), box = { left: own.left, top: own.top, right: own.right, bottom: own.bottom };
    const trim = (l, t, r, b) => { box.left = Math.max(box.left, l); box.top = Math.max(box.top, t); box.right = Math.min(box.right, r); box.bottom = Math.min(box.bottom, b); };
    for (let node = shown.parentElement; node; node = node.parentElement) if (getComputedStyle(node).overflow !== 'visible') { const r = node.getBoundingClientRect(); trim(r.left, r.top, r.right, r.bottom); } // only what can be seen
    box.left -= 4; box.top -= 4; box.right += 4; box.bottom += 4; trim(3, 3, innerWidth - 3, innerHeight - 3);
    if (box.right - box.left < 8 || box.bottom - box.top < 8) return null;
    const ring = document.createElement('div'); ring.id = 'tutorialRing';
    const edge = document.documentElement.dataset.theme === 'light' ? '#fff' : '#000';
    ring.style.cssText = `position:fixed;z-index:99999;pointer-events:none;left:${box.left}px;top:${box.top}px;width:${box.right - box.left}px;height:${box.bottom - box.top}px;border:3px solid var(--stamp);border-radius:12px;box-shadow:0 0 0 2px ${edge}`;
    document.body.append(ring);
    document.querySelector('#toast')?.classList.remove('show');
    return box;
  }, target);
  if (!rect) throw new Error(`nothing visible matches ${target}`);
  const place = (from, to, size, limit) => Math.round(Math.max(0, Math.min(limit - size, (from + to) / 2 - size / 2)));
  const png = await page.screenshot({ clip: { x: place(rect.left, rect.right, width, viewport.width), y: place(rect.top, rect.bottom, height, viewport.height), width, height } });
  await page.evaluate(() => document.querySelector('#tutorialRing').remove());
  const webp = await page.evaluate(async ([b64, w, h]) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()), canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bitmap, 0, 0, w, h);
    return canvas.toDataURL('image/webp', .72).split(',')[1];
  }, [png.toString('base64'), ...out]);
  return Buffer.from(webp, 'base64');
}
let bytes = 0;
// A fresh app per picture: no recipe depends on the one before it. Three at a time.
const jobs = Object.keys(layouts).flatMap(layout => themes.flatMap(theme => chosen.map(step => ({ ...step, layout, theme }))));
async function work() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { tour, id, key, layout, theme } = job, recipe = recipes[key], file = pictureName(tour, id, layout, theme);
    let context;
    try {
      if (!recipe) throw new Error(`no recipe for step ${key}`);
      const app = await openApp(layout, theme), { page } = app; context = app.context;
      if (tour === 'collage') { await page.click('#collageButton'); await page.waitForTimeout(5000); }
      if (recipe.film) { await page.evaluate(() => window.pickFilmLook('film:kodak-portra-400')); await page.waitForTimeout(10000); }
      await recipe.before?.(page, layout);
      await page.mouse.move(2, 2); await page.evaluate(() => document.activeElement?.blur());
      await page.waitForTimeout(3500); // renders settle, the toast leaves
      const data = await shoot(page, layout, recipe.target);
      writeFileSync(`${repo}/${file}`, data); bytes += data.length;
      console.log(`${file} ${Math.round(data.length / 1024)} KB`);
    } catch (error) { console.error(`${file}: ${error.message}`); process.exitCode = 1; }
    await context?.close();
  }
}
await Promise.all([work(), work(), work()]);
await browser.close();
console.log(`${Math.round(bytes / 1024)} KB written`);
check();
