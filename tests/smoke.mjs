// Смоук-тест: обходит все экраны в Chromium, проверяет отсутствие JS-ошибок и ключевые сценарии.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = new URL('..', import.meta.url).pathname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  try { const f = join(root, p.endsWith('/') ? p + 'index.html' : p); res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(await readFile(f)); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('dialog', d => d.accept('')); // confirm/prompt

const routes = ['/', '/rup', '/topics', '/topic/t1.1', '/topic/t5.5', '/topic/f4.6', '/srsp', '/trainers', '/tests', '/test/t8.5', '/test/s5', '/test/random', '/exam', '/cards', '/norms', '/progress', '/settings', '/about', '/search?q=азимут',
  '/trainer/ak', '/trainer/mils', '/trainer/compass', '/trainer/range', '/trainer/signs', '/trainer/pdd', '/trainer/firstaid', '/trainer/scenarios', '/trainer/signals', '/trainer/drill', '/trainer/robot', '/trainer/brake',
  '/journal', '/ktp', '/analytics', '/plan', '/plan/t5.7'];
await page.goto(base);
await page.evaluate(() => { localStorage.clear(); });
await page.goto(base + '#/');
await page.selectOption('#role', 'teacher');
for (const r of routes) {
  await page.goto(base + '#' + r);
  await page.waitForTimeout(120);
  const txt = await page.locator('#view').innerText();
  if (!txt.trim() || /не найдена/.test(txt)) errors.push(`Пустой экран или 404: ${r}`);
}
// Сценарий: пройти тест по теме
await page.goto(base + '#/test/t1.1');
for (let i = 0; i < 6; i++) await page.locator('.opt').first().click();
await page.click('#fin');
await page.waitForSelector('text=Оценка:');
// Разборка АК в верном порядке
await page.goto(base + '#/trainer/ak');
const steps = await page.evaluate(() => ['Отделить магазин', 'Проверить, нет ли патрона в патроннике', 'Вынуть пенал с принадлежностью', 'Отделить шомпол', 'Отделить крышку ствольной коробки', 'Отделить возвратный механизм', 'Отделить затворную раму с затвором', 'Отделить затвор от затворной рамы', 'Отделить газовую трубку со ствольной накладкой']);
for (const s of steps) await page.click(`.part[data-s="${s}"]`);
await page.waitForSelector('text=Оценка: 5');
// Робот: первый уровень
await page.goto(base + '#/trainer/robot');
for (let i = 0; i < 4; i++) await page.click('[data-c="F"]');
await page.click('#run');
await page.waitForSelector('text=Цель достигнута', { timeout: 5000 });
// КТП и журнал
await page.goto(base + '#/ktp');
await page.click('#gen');
await page.waitForSelector('text=Итого');
const ktpRows = await page.locator('#out table tr').count();
if (ktpRows < 51) errors.push('КТП: мало строк ' + ktpRows);
await page.goto(base + '#/journal');
await page.click('#add');
await page.fill('#names', 'Иванов Иван\nПетров Пётр');
await page.click('#ok');
await page.locator('input[data-c]').first().fill('5');
await page.waitForTimeout(300);
const st = await page.evaluate(() => JSON.parse(localStorage.getItem('nvp.rup.v1')));
if (!st.progress['t1.1']?.attempts) errors.push('Результат теста не сохранён');
if (st.journal.groups['ТМ-26-3'].students.length !== 2) errors.push('Журнал: студенты не добавлены');

await browser.close(); srv.close();
if (errors.length) { console.error('ОШИБКИ:\n' + errors.join('\n')); process.exit(1); }
console.log(`OK: ${routes.length} экранов, сценарии пройдены`);
