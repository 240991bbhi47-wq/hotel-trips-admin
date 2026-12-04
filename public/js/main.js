'use strict';
// Pages register themselves: PAGES[route] = { title: key, perm: resource, render(el) }
const root = $('#app');
const ICONS = {"dashboard": "<path d=\"M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10\"/>", "hotels": "<path d=\"M3 21V7l9-4 9 4v14M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01\"/>", "trips": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M15.5 8.5l-2 5-5 2 2-5z\"/>", "bookings": "<path d=\"M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6\"/>", "customers": "<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M17 11a3 3 0 100-6M18 14c2.5.5 3.5 2.5 3.5 6\"/>", "finance": "<rect x=\"2.5\" y=\"5\" width=\"19\" height=\"14\" rx=\"2\"/><path d=\"M2.5 10h19M6 15h4\"/>", "users": "<path d=\"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z\"/><path d=\"M9 12l2 2 4-4\"/>", "money": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v10M15 9.5c-.6-1-1.7-1.5-3-1.5-1.8 0-3 .9-3 2.2 0 2.9 6 1.6 6 4.3 0 1.4-1.3 2.3-3 2.3-1.4 0-2.6-.6-3.2-1.7\"/>", "bed": "<path d=\"M3 18v-8m0 5h18v3m0-5v-2a3 3 0 00-3-3h-7v5M6 12.5A1.8 1.8 0 106 9a1.8 1.8 0 000 3.5z\"/>", "tag": "<path d=\"M3 12V4h8l9 9-8 8-9-9zM7.5 7.5h.01\"/>", "chart": "<path d=\"M4 20V10M10 20V4M16 20v-7M21 20H3\"/>", "inarr": "<path d=\"M15 3h6v6M21 3l-8 8M11 21H5a2 2 0 01-2-2V5a2 2 0 012-2h6\"/>", "outdep": "<path d=\"M9 3H3v6M3 3l8 8M13 21h6a2 2 0 002-2V5a2 2 0 00-2-2h-6\"/>", "star": "<path d=\"M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z\"/>"};
const ic = (k) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] || ''}</svg>`;
window.ic = ic;
const NAV = [
  ['dashboard', 'dashboard', 'dashboard'], ['hotels', 'hotels', 'hotels'], ['trips', 'trips', 'trips'], ['bookings', 'bookings', 'bookings'],
  ['customers', 'customers', 'customers'], ['finance', 'finance', 'payments'], ['calendar', 'calendar', 'calendar'], ['pricing', 'pricing', 'pricing'], ['operations', 'operations', 'operations'], ['reviews', 'reviews', 'reviews'], ['users', 'users', '__admin'],
];
Object.assign(I18N.en, { hero_tag: 'Hotel & tours management', hero_title: 'Run your hotels and trips from one place', hero_sub: 'Bookings, rooms, payments, reports and a customer booking site - in Arabic and English, on mobile and desktop.', hero_f1: 'Live availability and double-booking prevention', hero_f2: 'Financial reports, invoices and Excel export', hero_f3: 'Roles, audit log and database backup', welcome: 'Welcome back', login_sub: 'Sign in to your dashboard', alerts: 'Alerts', theme: 'Dark / light mode', close: 'Close', app_name: 'Hotels & Trips', nav_dashboard: 'Dashboard', nav_hotels: 'Hotels & Rooms', nav_trips: 'Trips', nav_bookings: 'Bookings', nav_customers: 'Customers', nav_finance: 'Finance', nav_users: 'Staff & Roles', role_admin: 'General manager', role_booking_agent: 'Booking agent', role_accountant: 'Accountant', lang_btn: 'العربية' });
Object.assign(I18N.ar, { hero_tag: 'إدارة الفنادق والرحلات', hero_title: 'أدر فنادقك ورحلاتك من مكان واحد', hero_sub: 'حجوزات وغرف ومدفوعات وتقارير وموقع حجز للعملاء - بالعربي والإنجليزي، على الموبايل والديسكتوب.', hero_f1: 'توافر لحظي ومنع الحجز المزدوج', hero_f2: 'تقارير مالية وفواتير وتصدير Excel', hero_f3: 'صلاحيات وسجل عمليات ونسخ احتياطي', welcome: 'أهلاً بعودتك', login_sub: 'سجّل دخولك للوحة التحكم', alerts: 'التنبيهات', theme: 'الوضع الليلي', close: 'إغلاق', app_name: 'الفنادق والرحلات', nav_dashboard: 'لوحة القيادة', nav_hotels: 'الفنادق والغرف', nav_trips: 'الرحلات', nav_bookings: 'الحجوزات', nav_customers: 'العملاء', nav_finance: 'المالية', nav_users: 'الموظفون والصلاحيات', role_admin: 'مدير عام', role_booking_agent: 'مسؤول حجوزات', role_accountant: 'محاسب', lang_btn: 'English' });

function allowed(key, res) { return res === '__admin' ? window.ME.role === 'admin' : can(res, 'read'); }
function route() { const h = (location.hash || '#/dashboard').slice(2).split('/')[0]; return window.PAGES[h] ? h : 'dashboard'; }

function renderLogin(err) {
  root.innerHTML = `<div class="login-wrap"><div class="login-hero"><div class="star">★★★★★</div><div class="pill" style="background:rgba(255,255,255,.14);color:#fff;width:fit-content">${esc(t('hero_tag'))}</div>
    <h1>${esc(t('hero_title'))}</h1><p>${esc(t('hero_sub'))}</p>
    <div class="feats"><div><span class="dot"></span>${esc(t('hero_f1'))}</div><div><span class="dot"></span>${esc(t('hero_f2'))}</div><div><span class="dot"></span>${esc(t('hero_f3'))}</div></div></div>
  <div class="login-side"><form class="login" id="lf">
    <h1>${esc(t('welcome'))}</h1><p class="muted">${esc(t('login_sub'))}</p>
    <div class="field"><label>${esc(t('email'))}</label><input name="email" type="email" autocomplete="username" required></div>
    <div class="field"><label>${esc(t('password'))}</label><input name="password" type="password" autocomplete="current-password" required></div>
    <div class="err-msg" id="le">${esc(err || '')}</div>
    <button class="btn">${esc(t('login'))}</button><div style="text-align:center;margin-top:14px"><button type="button" class="lang" id="lg">${esc(t('lang_btn'))}</button></div></form></div></div>`;
  $('#lg').onclick = () => { setLang(lang === 'ar' ? 'en' : 'ar'); renderLogin(); };
  $('#lf').onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    try { window.ME = await api('/auth/login', { method: 'POST', body: { email: f.get('email'), password: f.get('password') } }); renderApp(); }
    catch (er) { $('#le').textContent = errMsg(er); }
  };
}
async function renderPage() {
  const key = route(), page = window.PAGES[key], el = $('#content');
  if (!el) return;
  $$('.nav a').forEach(a => a.classList.toggle('active', a.dataset.k === key));
  $('#title').textContent = t('nav_' + key);
  el.innerHTML = `<div class="grid kpis">${'<div class="skel skel-card"></div>'.repeat(4)}</div><div class="grid two"><div class="card"><div class="skel skel-line" style="width:40%"></div><div class="skel" style="height:220px"></div></div><div class="card"><div class="skel skel-line" style="width:40%"></div><div class="skel" style="height:220px"></div></div></div>`;
  try { await page.render(el); } catch (e) { if (e.message !== 'unauthenticated') el.innerHTML = `<div class="card">${esc(errMsg(e))}</div>`; }
}
function renderApp() {
  const items = NAV.filter(n => allowed(n[0], n[2]));
  root.innerHTML = `<div class="layout"><aside class="sidebar" id="side"><div class="brand">${ic('hotels')} ${esc(t('app_name'))}</div>
    <nav class="nav">${items.map(n => `<a href="#/${n[0]}" data-k="${n[0]}">${ic(n[1])} <span>${esc(t('nav_' + n[0]))}</span></a>`).join('')}</nav>
    <div class="side-foot"><div>${esc(ME.name)}</div><div>${esc(t('role_' + ME.role))}</div></div></aside>
    <div class="main"><header class="topbar"><button class="btn ghost burger" id="bg">☰</button><h1 id="title"></h1>
    <button class="lang" id="al" title="${esc(t('alerts'))}">🔔<span id="alc" class="alc" hidden></span></button><button class="lang" id="th" title="${esc(t('theme'))}">◐</button><button class="lang" id="lg">${esc(t('lang_btn'))}</button><button class="btn ghost sm" id="lo">${esc(t('logout'))}</button></header>
    <main class="content" id="content"></main></div></div>`;
  $('#lg').onclick = () => { setLang(lang === 'ar' ? 'en' : 'ar'); renderApp(); };
  $('#lo').onclick = async () => { await api('/auth/logout', { method: 'POST' }); window.ME = null; renderLogin(); };
  $('#bg').onclick = () => $('#side').classList.toggle('open');
  $('#side').addEventListener('click', e => { if (e.target.closest('a')) $('#side').classList.remove('open'); });
  $('#th').onclick = () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', d); document.documentElement.dataset.theme = d; if (route() === 'dashboard') renderPage(); };
  $('#al').onclick = showAlerts; loadAlerts();
  renderPage();
}
async function loadAlerts() { try { const a = await api('/alerts'); window.ALERTS = a; const c = $('#alc'); if (c) { c.textContent = a.length; c.hidden = !a.length; } } catch { } }
function showAlerts() {
  const a = window.ALERTS || [];
  modal(`<h2>${esc(t('alerts'))}</h2>${a.map(x => `<a href="${x.link}" data-close style="display:block;padding:10px;border-radius:8px;margin-bottom:6px;background:${x.level === 'bad' ? '#fee2e2' : x.level === 'warn' ? '#fef3c7' : '#e0f2fe'};color:#1e2a3b">${esc(t('al_' + x.type, { n: x.n, name: x.name }))}</a>`).join('') || `<p class="muted">${esc(t('al_none'))}</p>`}<div class="actions"><button class="btn ghost" data-close>${esc(t('close'))}</button></div>`);
}
setInterval(() => window.ME && loadAlerts(), 60000);
window.addEventListener('hashchange', () => window.ME && renderPage());
window.addEventListener('unauth', () => renderLogin());
(async () => { try { window.ME = await api('/auth/me'); renderApp(); } catch { renderLogin(); } })();
