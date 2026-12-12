import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const D = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const CI = D(30), CO = D(33);

// ---------- customer site journey (mobile, Arabic)
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await p.addInitScript(() => localStorage.setItem('lang', 'ar'));
await p.goto('http://localhost:3000/site/');
await p.waitForSelector('.hotel-cards .card', { timeout: 15000 });
await p.waitForTimeout(1400);
await p.screenshot({ path: '/downloads/wadi-site-1-home.png' });

await p.fill('input[name=check_in]', CI);
await p.fill('input[name=check_out]', CO);
await p.fill('input[name=guests]', '2');
await p.click('#sbtn');
await p.waitForTimeout(1600);
await p.evaluate(() => document.querySelector('#t1').scrollIntoView({ block: 'start' }));
await p.waitForTimeout(900);
await p.screenshot({ path: '/downloads/wadi-site-2-results.png' });
const results = await p.evaluate(() => ({ title: document.querySelector('#t1').textContent, cards: document.querySelectorAll('#hotels .card').length, empty: !!document.querySelector('#hotels .empty') }));
console.log('results', JSON.stringify(results));

await p.click('[data-h]');
await p.waitForSelector('.modal-bg .modal', { timeout: 8000 });
await p.waitForTimeout(900);
await p.locator('.modal-bg .modal').screenshot({ path: '/downloads/wadi-site-3-hotel.png' });
await p.fill('.modal input[name=name]', 'Mohamed Hamed');
await p.fill('.modal input[name=phone]', '01000000000');
await p.fill('.modal input[name=email]', 'guest@example.com');
await p.waitForTimeout(900);
await p.locator('.modal-bg .modal').screenshot({ path: '/downloads/wadi-site-4-form.png' });
const total = await p.textContent('.modal #qt');
await p.click('.modal #sv');
await p.waitForSelector('.ok-box', { timeout: 10000 });
await p.waitForTimeout(700);
await p.locator('.modal-bg .modal').screenshot({ path: '/downloads/wadi-site-5-done.png' });
console.log('total shown', total.trim());
await p.close();

// ---------- admin (Arabic and English)
const login = async (pg) => {
  await pg.goto('http://localhost:3000/');
  await pg.fill('input[name=email]', 'admin@example.com'); await pg.fill('input[name=password]', 'Demo@12345');
  await pg.click('button.btn'); await pg.waitForSelector('.sidebar'); await pg.waitForTimeout(1600);
};
let a = await b.newPage({ viewport: { width: 1280, height: 800 } });
await a.addInitScript(() => localStorage.setItem('lang', 'ar'));
await a.goto('http://localhost:3000/'); await a.waitForTimeout(1200);
await a.screenshot({ path: '/downloads/wadi-login-ar.png' });
await a.close();
a = await b.newPage({ viewport: { width: 1440, height: 900 } });
await a.addInitScript(() => localStorage.setItem('lang', 'ar'));
await login(a);
await a.screenshot({ path: '/downloads/wadi-admin-ar.png' });
await a.locator('.sidebar .brand').screenshot({ path: '/downloads/wadi-sidebar-ar.png' });
await a.close();
a = await b.newPage({ viewport: { width: 1440, height: 900 } });
await a.addInitScript(() => localStorage.setItem('lang', 'en'));
await login(a);
await a.screenshot({ path: '/downloads/wadi-admin-en.png' });
await a.locator('.sidebar .brand').screenshot({ path: '/downloads/wadi-sidebar-en.png' });
await a.close();
console.log('done'); await b.close();
