'use strict';
// Pages register themselves: PAGES[route] = { title: key, perm: resource, render(el) }
const root = $('#app');
const ICONS = {"dashboard": "<path d=\"M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10\"/>", "hotels": "<path d=\"M3 21V7l9-4 9 4v14M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01\"/>", "trips": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M15.5 8.5l-2 5-5 2 2-5z\"/>", "bookings": "<path d=\"M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6\"/>", "customers": "<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M17 11a3 3 0 100-6M18 14c2.5.5 3.5 2.5 3.5 6\"/>", "finance": "<rect x=\"2.5\" y=\"5\" width=\"19\" height=\"14\" rx=\"2\"/><path d=\"M2.5 10h19M6 15h4\"/>", "users": "<path d=\"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z\"/><path d=\"M9 12l2 2 4-4\"/>"};
const ic = (k) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] || ''}</svg>`;
const NAV = [
  ['dashboard', 'dashboard', 'dashboard'], ['hotels', 'hotels', 'hotels'], ['trips', 'trips', 'trips'], ['bookings', 'bookings', 'bookings'],
  ['customers', 'customers', 'customers'], ['finance', 'finance', 'payments'], ['calendar', 'calendar', 'calendar'], ['pricing', 'pricing', 'pricing'], ['operations', 'operations', 'operations'], ['reviews', 'reviews', 'reviews'], ['users', 'users', '__admin'],
];
Object.assign(I18N.en, { alerts: 'Alerts', theme: 'Dark / light mode', close: 'Close', app_name: 'Hotels & Trips', nav_dashboard: 'Dashboard', nav_hotels: 'Hotels & Rooms', nav_trips: 'Trips', nav_bookings: 'Bookings', nav_customers: 'Customers', nav_finance: 'Finance', nav_users: 'Staff & Roles', role_admin: 'General manager', role_booking_agent: 'Booking agent', role_accountant: 'Accountant', lang_btn: 'العربية' });
Object.assign(I18N.ar, { alerts: 'التنبيهات', theme: 'الوضع الليلي', close: 'إغلاق', app_name: 'الفنادق والرحلات', nav_dashboard: 'لوحة القيادة', nav_hotels: 'الفنادق والغرف', nav_trips: 'الرحلات', nav_bookings: 'الحجوزات', nav_customers: 'العملاء', nav_finance: 'المالية', nav_users: 'الموظفون والصلاحيات', role_admin: 'مدير عام', role_booking_agent: 'مسؤول حجوزات', role_accountant: 'محاسب', lang_btn: 'English' });

function allowed(key, res) { return res === '__admin' ? window.ME.role === 'admin' : can(res, 'read'); }
function route() { const h = (location.hash || '#/dashboard').slice(2).split('/')[0]; return window.PAGES[h] ? h : 'dashboard'; }

function renderLogin(err) {
  root.innerHTML = `<div class="login-wrap"><form class="card login" id="lf">
    <h1>${ic('hotels')} ${esc(t('app_name'))}</h1><p class="muted">${esc(t('login'))}</p>
    <div class="field"><label>${esc(t('email'))}</label><input name="email" type="email" autocomplete="username" required></div>
    <div class="field"><label>${esc(t('password'))}</label><input name="password" type="password" autocomplete="current-password" required></div>
    <div class="err-msg" id="le">${esc(err || '')}</div>
    <div class="row"><button class="btn">${esc(t('login'))}</button><button type="button" class="lang" id="lg">${esc(t('lang_btn'))}</button></div></form></div>`;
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
  el.innerHTML = `<p class="muted">${esc(t('loading'))}</p>`;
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
