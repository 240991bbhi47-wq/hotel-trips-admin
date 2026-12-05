import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const login = async (p) => {
  await p.goto('http://localhost:3000/');
  await p.fill('input[name=email]', 'admin@example.com'); await p.fill('input[name=password]', 'Demo@12345');
  await p.click('button.btn'); await p.waitForSelector('.sidebar'); await p.waitForTimeout(1600);
};
// login screen, english
let p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
await p.addInitScript(() => localStorage.setItem('lang','en'));
await p.goto('http://localhost:3000/'); await p.waitForTimeout(1200);
await p.screenshot({ path: '/downloads/nilo2-login.png' }); await p.close();
// admin desktop english
p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.addInitScript(() => localStorage.setItem('lang','en'));
await login(p);
await p.screenshot({ path: '/downloads/nilo2-admin-desktop.png' });
// sidebar close-up
await p.locator('.sidebar .brand').screenshot({ path: '/downloads/nilo2-sidebar.png' });
await p.close();
// admin desktop arabic (name stays latin)
p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.addInitScript(() => localStorage.setItem('lang','ar'));
await login(p);
await p.screenshot({ path: '/downloads/nilo2-admin-ar.png' }); await p.close();
// admin mobile
p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.addInitScript(() => localStorage.setItem('lang','ar'));
await login(p);
await p.screenshot({ path: '/downloads/nilo2-admin-mobile.png' });
await p.click('#bg'); await p.waitForTimeout(600);
await p.screenshot({ path: '/downloads/nilo2-admin-drawer.png' }); await p.close();
// customer site
p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.addInitScript(() => localStorage.setItem('lang','en'));
await p.goto('http://localhost:3000/site/'); await p.waitForTimeout(1500);
await p.screenshot({ path: '/downloads/nilo2-site.png' });
await p.locator('.sh .brand2').screenshot({ path: '/downloads/nilo2-site-brand.png' });
await p.close();
p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.addInitScript(() => localStorage.setItem('lang','en'));
await p.goto('http://localhost:3000/site/'); await p.waitForTimeout(1500);
await p.screenshot({ path: '/downloads/nilo2-site-mobile.png' }); await p.close();
// invoice
p = await b.newPage({ viewport: { width: 1000, height: 700 } });
await login(p);
const html = await p.evaluate(async () => {
  const list = await fetch('/api/bookings').then(r => r.json());
  const arr = Array.isArray(list) ? list : (list.items || list.bookings || []);
  return fetch('/api/bookings/' + arr[0].id + '/invoice').then(r => r.text());
});
await p.setContent(html); await p.waitForTimeout(600);
await p.screenshot({ path: '/downloads/nilo2-invoice.png', fullPage: true });
await p.close();
console.log('done'); await b.close();
