import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
p.on('pageerror', e => console.log('PAGEERROR', e.message));
p.on('console', m => m.type() === 'error' && !/401|404/.test(m.text()) && console.log('CONSOLE', m.text()));
await p.addInitScript(() => localStorage.setItem('lang', 'ar'));
await p.goto('http://localhost:3000/');
await p.fill('input[name=email]', 'admin@example.com'); await p.fill('input[name=password]', 'Demo@12345'); await p.click('button.btn');
await p.waitForSelector('.sidebar');
for (const [h, f] of [['calendar', 'cal'], ['pricing', 'pricing'], ['operations', 'ops'], ['reviews', 'reviews'], ['users', 'users']]) {
  await p.evaluate(h => location.hash = '#/' + h, h); await p.waitForTimeout(900);
  await p.screenshot({ path: `/downloads/x-${f}.png`, fullPage: false });
}
await p.click('#al'); await p.waitForTimeout(300); await p.screenshot({ path: '/downloads/x-alerts.png' }); await p.click('.modal [data-close]');
await p.click('#th'); await p.evaluate(() => location.hash = '#/dashboard'); await p.waitForTimeout(1000); await p.screenshot({ path: '/downloads/x-dark.png' });
await b.close();
