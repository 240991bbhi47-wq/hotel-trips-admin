import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const login = async (p, email) => {
  await p.goto('http://localhost:3000/');
  await p.fill('input[name=email]', email); await p.fill('input[name=password]', 'Demo@12345');
  await p.click('button.btn'); await p.waitForSelector('.sidebar');
};
async function page(w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.addInitScript(() => localStorage.setItem('lang', 'ar'));
  return p;
}
// 1) admin: all tasks
let p = await page(1366, 950);
await login(p, 'admin@example.com');
await p.waitForTimeout(1500);
await p.screenshot({ path: '/downloads/tasks-dash-desktop.png', fullPage: true });
await p.goto('http://localhost:3000/#/tasks'); await p.waitForSelector('.task'); await p.waitForTimeout(1100);
await p.screenshot({ path: '/downloads/tasks-desktop.png', fullPage: true });
// 2) team board
await p.click('[data-tab="team"]'); await p.waitForSelector('.team-card'); await p.waitForTimeout(800);
await p.screenshot({ path: '/downloads/tasks-team-desktop.png', fullPage: true });
// 3) new task modal
await p.click('[data-tab="all"]'); await p.waitForSelector('.task'); await p.waitForTimeout(600);
await p.click('#newt'); await p.waitForTimeout(900);
await p.screenshot({ path: '/downloads/tasks-new-desktop.png' });
await p.keyboard.press('Escape');
// 4) staff page + permission editor
await p.goto('http://localhost:3000/#/users'); await p.reload(); await p.waitForSelector('[data-p]'); await p.waitForTimeout(800);
await p.screenshot({ path: '/downloads/tasks-staff-desktop.png', fullPage: true });
await p.click('tr:nth-child(4) [data-p]'); await p.waitForTimeout(900);
await p.screenshot({ path: '/downloads/tasks-perms-desktop.png' });
await p.close();
// 5) housekeeping user: only their own tasks
p = await page(1366, 900);
await login(p, 'housekeeping@example.com');
await p.waitForTimeout(1400);
await p.screenshot({ path: '/downloads/tasks-housekeeping-desktop.png', fullPage: true });
await p.goto('http://localhost:3000/#/tasks'); await p.waitForSelector('.task'); await p.waitForTimeout(900);
await p.screenshot({ path: '/downloads/tasks-mine-desktop.png', fullPage: true });
await p.close();
// 6) mobile
p = await page(390, 844);
await login(p, 'admin@example.com');
await p.goto('http://localhost:3000/#/tasks'); await p.waitForSelector('.task'); await p.waitForTimeout(1100);
await p.screenshot({ path: '/downloads/tasks-mobile.png', fullPage: true });
await p.click('[data-tab="team"]'); await p.waitForSelector('.team-card'); await p.waitForTimeout(700);
await p.screenshot({ path: '/downloads/tasks-team-mobile.png', fullPage: true });
await p.goto('http://localhost:3000/#/users'); await p.reload(); await p.waitForSelector('[data-p]'); await p.waitForTimeout(700);
await p.click('tr:nth-child(2) [data-p]'); await p.waitForTimeout(900);
await p.screenshot({ path: '/downloads/tasks-perms-mobile.png' });
await p.close();
await b.close(); console.log('DONE');
