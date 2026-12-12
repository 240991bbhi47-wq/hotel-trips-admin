import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const D = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await p.addInitScript(() => localStorage.setItem('lang', 'ar'));
await p.goto('http://localhost:3000/site/');
await p.waitForSelector('.hotel-cards .card', { timeout: 15000 });
await p.fill('input[name=check_in]', D(30)); await p.fill('input[name=check_out]', D(33)); await p.fill('input[name=guests]', '2');
await p.click('#sbtn'); await p.waitForTimeout(1600);
await p.evaluate(() => { const el = document.querySelector('#t1'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 78); });
await p.waitForTimeout(900);
await p.screenshot({ path: '/downloads/wadi-site-2-results.png' });
await p.close();
// invoice in both languages
const login = async (pg) => { await pg.goto('http://localhost:3000/'); await pg.fill('input[name=email]','admin@example.com'); await pg.fill('input[name=password]','Demo@12345'); await pg.click('button.btn'); await pg.waitForSelector('.sidebar'); await pg.waitForTimeout(1200); };
const q = await b.newPage({ viewport: { width: 1000, height: 700 } });
await login(q);
for (const [lang, file] of [['ar','/downloads/wadi-invoice-ar.png'],['en','/downloads/wadi-invoice-en.png']]) {
  const html = await q.evaluate(async (l) => {
    const list = await fetch('/api/bookings').then(r => r.json());
    const arr = Array.isArray(list) ? list : (list.items || list.bookings || []);
    return fetch('/api/bookings/' + arr[0].id + '/invoice?lang=' + l).then(r => r.text());
  }, lang);
  await q.setContent(html); await q.waitForTimeout(700);
  await q.screenshot({ path: file, fullPage: true });
}
await q.close(); console.log('done'); await b.close();
