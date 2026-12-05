import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const mk = async (w, h, lang='ar') => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.addInitScript(l => localStorage.setItem('lang', l), lang);
  return p;
};
let p = await mk(1366, 860);
await p.goto('http://localhost:3000/'); await p.waitForSelector('.login-hero'); await p.waitForTimeout(700);
await p.screenshot({ path: '/downloads/brand-login-desktop.png' });
await p.close();
p = await mk(1366, 900);
await p.goto('http://localhost:3000/');
await p.fill('input[name=email]', 'admin@example.com'); await p.fill('input[name=password]', 'Demo@12345');
await p.click('button.btn'); await p.waitForSelector('.sidebar'); await p.waitForTimeout(1800);
await p.screenshot({ path: '/downloads/brand-admin-desktop.png' });
await p.close();
p = await mk(1366, 900, 'en');
await p.goto('http://localhost:3000/');
await p.fill('input[name=email]', 'admin@example.com'); await p.fill('input[name=password]', 'Demo@12345');
await p.click('button.btn'); await p.waitForSelector('.sidebar'); await p.waitForTimeout(1600);
await p.screenshot({ path: '/downloads/brand-admin-en.png' });
await p.close();
p = await mk(390, 844);
await p.goto('http://localhost:3000/');
await p.fill('input[name=email]', 'admin@example.com'); await p.fill('input[name=password]', 'Demo@12345');
await p.click('button.btn'); await p.waitForSelector('.sidebar'); await p.waitForTimeout(1600);
await p.screenshot({ path: '/downloads/brand-admin-mobile.png' });
await p.close();
for (const [w, h, f] of [[1366, 900, 'brand-site-desktop.png'], [390, 844, 'brand-site-mobile.png']]) {
  p = await mk(w, h);
  await p.goto('http://localhost:3000/site/'); await p.waitForSelector('.brand2 .logo'); await p.waitForTimeout(1400);
  await p.screenshot({ path: '/downloads/' + f });
  await p.close();
}
await b.close(); console.log('shots done');
