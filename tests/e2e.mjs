// End-to-end check of the built site. Run: npm run build && node tests/e2e.mjs
import { createRequire } from 'node:module';
// Playwright is preinstalled globally in CI images / dev containers; fall back to a local install.
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = 4173;
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe', detached: true });
const stop = () => { try { process.kill(-server.pid); } catch { /* already gone */ } };
server.stderr.on('data', (d) => process.stderr.write(d));
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('Local') && r()));
const base = `http://localhost:${PORT}/`;
const shots = process.env.SHOTS_DIR ?? 'test-results';
mkdirSync(shots, { recursive: true });
let failed = 0;
const check = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failed++; };

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await page.waitForSelector('#list .item');
  const total = await page.locator('#list .item').count();
  check(total > 0, `list renders (${total} venues)`);
  await page.waitForSelector('.leaflet-marker-icon, .marker-cluster');
  check(await page.locator('.leaflet-marker-icon, .marker-cluster').count() > 0, 'map shows markers');
  check((await page.getAttribute('html', 'dir')) === 'rtl', 'page is RTL');

  // Filter: 300 guests in the south
  await page.fill('#event input[name=guests]', '300');
  await page.click('#filters summary');
  await page.click('#f-regions label:has(input[value=south])');
  await page.waitForTimeout(400);
  const south = await page.locator('#list .item').count();
  check(south > 0 && south < total, `south + 300 guests narrows the list (${south})`);
  check(page.url().includes('regions=south') && page.url().includes('guests=300'), 'filters are in the URL');

  // Shared link restores the same view
  const shared = page.url();
  const p2 = await browser.newPage();
  await p2.goto(shared);
  await p2.waitForSelector('#list .item');
  check(await p2.locator('#list .item').count() === south, 'shared link restores the same results');
  await p2.close();

  // Venue dialog
  await page.locator('#list .item').first().click();
  await page.waitForSelector('#venue-dialog[open] .vd');
  check(await page.locator('#venue-dialog h2').innerText() !== '', 'venue dialog opens');
  await page.locator('#venue-dialog [data-act=fav]').click();
  await page.locator('#venue-dialog [data-act=compare]').click();
  await page.locator('#venue-dialog [data-act=close]').click();
  check((await page.locator('#compare-count').innerText()) === '1', 'compare counter updates');

  // Personal weights change the score
  await page.click('[data-view=mine]');
  await page.waitForSelector('#prefs');
  check(await page.locator('text=הרשימה שלי').count() > 0, 'mine view renders');
  await page.click('[data-view=compare]');
  check(await page.locator('.compare-table').count() === 1, 'compare view renders');
  await page.click('[data-view=explore]');
  await page.screenshot({ path: `${shots}/desktop.png` });

  // Mobile
  const mobile = await browser.newContext({ ...devices['iPhone 13'] });
  const m = await mobile.newPage();
  await m.goto(base);
  await m.waitForSelector('#list .item');
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(overflow <= 0, 'no horizontal scroll on mobile');
  await m.screenshot({ path: `${shots}/mobile-list.png` });
  await m.click('#toggle-map');
  await m.waitForTimeout(500);
  await m.screenshot({ path: `${shots}/mobile-map.png` });
  await mobile.close();

  check(errors.length === 0, `no page errors ${errors.join('; ')}`);
} finally {
  await browser.close();
  stop();
}
process.exit(failed ? 1 : 0);
