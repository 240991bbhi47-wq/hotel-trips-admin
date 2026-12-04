import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
async function run(w, h, tag) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.addInitScript(() => localStorage.setItem('lang', 'ar'));
  await p.goto('http://localhost:3000/site/'); await p.waitForSelector('[data-h]'); await p.waitForTimeout(900);
  await p.click('.chat-fab'); await p.waitForTimeout(1200);
  await p.fill('#cf input[name=m]', 'عايز فندق في الغردقة');
  await p.click('#cf button'); await p.waitForTimeout(1200);
  await p.fill('#cf input[name=m]', 'متاح الليلة؟');
  await p.click('#cf button'); await p.waitForTimeout(1300);
  await p.screenshot({ path: `/downloads/chat-${tag}.png` });
  await p.close();
}
await run(390, 844, 'mobile');
await run(1280, 900, 'desktop');
await b.close(); console.log('DONE');
