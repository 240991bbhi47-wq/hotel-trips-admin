import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
await p.goto('http://localhost:3000/');
await p.fill('input[name=email]', 'admin@example.com'); await p.fill('input[name=password]', 'Demo@12345');
await p.click('button.btn'); await p.waitForSelector('.sidebar'); await p.waitForTimeout(800);
const out = await p.evaluate(async () => {
  const list = await fetch('/api/bookings').then(r => r.json());
  const arr = Array.isArray(list) ? list : (list.items || list.bookings || []);
  const id = arr[0] && arr[0].id;
  const html = await fetch('/api/bookings/' + id + '/invoice').then(r => r.text());
  return { id, html };
});
await p.setContent(out.html);
await p.waitForTimeout(500);
await p.screenshot({ path: '/downloads/brand-invoice.png', fullPage: true });
console.log('invoice for', out.id);
await b.close();
