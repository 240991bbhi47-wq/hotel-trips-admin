import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const RM = '';
async function page(w, h) { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log('PAGEERROR', e.message)); await p.addInitScript(() => localStorage.setItem('lang', 'ar')); return p; }
async function login(p) { await p.goto('http://localhost:3000/'); await p.fill('input[name=email]', 'admin@example.com'); await p.fill('input[name=password]', 'Demo@12345'); await p.click('button.btn'); await p.waitForSelector('.sidebar'); }
// login screens
let p = await page(1280, 900); await p.goto('http://localhost:3000/'); await p.waitForTimeout(1500); await p.screenshot({ path: '/downloads/v2-login-desktop.png' }); await p.close();
p = await page(390, 844); await p.goto('http://localhost:3000/'); await p.waitForTimeout(1500); await p.screenshot({ path: '/downloads/v2-login-mobile.png' });
// dashboard mobile
await login(p); await p.waitForTimeout(1800); await p.screenshot({ path: '/downloads/v2-dash-mobile.png', fullPage: true }); await p.close();
// dashboard desktop
p = await page(1280, 900); await login(p); await p.waitForTimeout(1800); await p.screenshot({ path: '/downloads/v2-dash-desktop.png', fullPage: true });
// booking detail with check-in + charges
await p.goto('http://localhost:3000/#/bookings'); await p.reload(); await p.waitForSelector('tbody tr'); await p.locator('tbody tr').first().click(); await p.waitForSelector('.modal'); await p.waitForTimeout(700); await p.screenshot({ path: '/downloads/v2-booking-detail.png' });
await p.keyboard.press('Escape'); await p.mouse.click(10, 10); await p.waitForTimeout(300);
// hotels + housekeeping
await p.goto('http://localhost:3000/#/hotels'); await p.reload(); await p.waitForSelector('.hotel-cards .card'); await p.locator('[data-a=rooms]').first().click(); await p.waitForSelector('#rm table'); await p.waitForTimeout(500); await p.screenshot({ path: '/downloads/v2-hk.png' });
await p.close();
// site mobile + desktop
p = await page(390, 844); await p.goto('http://localhost:3000/site/'); await p.waitForSelector('[data-h]'); await p.waitForTimeout(1600); await p.screenshot({ path: '/downloads/v2-site-mobile.png', fullPage: true });
await p.fill('#sb input[name=check_out]', new Date(Date.now() + 3*864e5).toISOString().slice(0,10)); await p.click('#sbtn'); await p.waitForTimeout(1400); await p.screenshot({ path: '/downloads/v2-site-search.png' });
await p.close();
p = await page(1280, 900); await p.goto('http://localhost:3000/site/'); await p.waitForSelector('[data-h]'); await p.waitForTimeout(1600); await p.screenshot({ path: '/downloads/v2-site-desktop.png', fullPage: true });
await p.close(); await b.close(); console.log('DONE');
