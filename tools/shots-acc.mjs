import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
async function run(w, h, tag) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.addInitScript(() => localStorage.setItem('lang', 'ar'));
  await p.goto('http://localhost:3000/site/'); await p.waitForSelector('[data-h]'); await p.waitForTimeout(900);
  // open account -> register
  await p.click('#acc'); await p.waitForTimeout(300);
  await p.click('[data-tab=register]'); await p.waitForTimeout(200);
  await p.screenshot({ path: `/downloads/acc-${tag}-register.png`, fullPage: false });
  await p.fill('#af input[name=name]', 'منى عادل');
  await p.fill('#af input[name=phone]', '+201001234567');
  await p.fill('#af input[name=email]', `mona${tag}@example.com`);
  await p.fill('#af input[name=password]', 'Mona@12345');
  await p.click('#af button.btn'); await p.waitForTimeout(1200);
  // make two bookings through the public API inside the signed-in session
  await p.evaluate(async () => {
    const hs = await fetch('/api/public/hotels').then(r => r.json());
    const h = hs[0], r1 = h.rooms[0], r2 = h.rooms[1] || h.rooms[0];
    const d = (n) => { const x = new Date(Date.now() + n * 864e5); return x.toISOString().slice(0, 10); };
    await fetch('/api/public/bookings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'hotel', room_type_id: r1.id, check_in: d(14), check_out: d(17), quantity: 1, customer: { name: 'منى عادل', phone: '+201001234567', email: 'x@y.io' } }) });
    await fetch('/api/public/bookings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'hotel', room_type_id: r2.id, check_in: d(30), check_out: d(32), quantity: 2, customer: { name: 'منى عادل', phone: '+201001234567', email: 'x@y.io' } }) });
  });
  await p.reload(); await p.waitForSelector('[data-h]'); await p.waitForTimeout(800);
  await p.click('#acc'); await p.waitForTimeout(900);
  await p.screenshot({ path: `/downloads/acc-${tag}-bookings.png`, fullPage: tag === 'mobile' });
  await p.close();
}
await run(390, 844, 'mobile');
await run(1280, 900, 'desktop');
await b.close(); console.log('DONE');
