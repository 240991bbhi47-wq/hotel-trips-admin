import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const mk = async (w, h, lang='ar') => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.addInitScript(l => localStorage.setItem('lang', l), lang);
  return p;
};
let p = await mk(390, 844);
await p.goto('http://localhost:3000/');
await p.fill('input[name=email]', 'admin@example.com'); await p.fill('input[name=password]', 'Demo@12345');
await p.click('button.btn'); await p.waitForSelector('.sidebar'); await p.waitForTimeout(1500);
await p.screenshot({ path: '/downloads/brand-admin-mobile.png' });
await p.click('#bg'); await p.waitForTimeout(600);
await p.screenshot({ path: '/downloads/brand-admin-mobile-drawer.png' });
await p.close();
await b.close(); console.log('ok');
