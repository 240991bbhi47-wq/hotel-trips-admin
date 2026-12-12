'use strict';
// Pages register themselves: PAGES[route] = { title: key, perm: resource, render(el) }
const root = $('#app');
const ICONS = {"dashboard": "<path d=\"M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10\"/>", "hotels": "<path d=\"M3 21V7l9-4 9 4v14M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01\"/>", "trips": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M15.5 8.5l-2 5-5 2 2-5z\"/>", "bookings": "<path d=\"M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6\"/>", "customers": "<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M17 11a3 3 0 100-6M18 14c2.5.5 3.5 2.5 3.5 6\"/>", "finance": "<rect x=\"2.5\" y=\"5\" width=\"19\" height=\"14\" rx=\"2\"/><path d=\"M2.5 10h19M6 15h4\"/>", "users": "<path d=\"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z\"/><path d=\"M9 12l2 2 4-4\"/>", "money": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v10M15 9.5c-.6-1-1.7-1.5-3-1.5-1.8 0-3 .9-3 2.2 0 2.9 6 1.6 6 4.3 0 1.4-1.3 2.3-3 2.3-1.4 0-2.6-.6-3.2-1.7\"/>", "bed": "<path d=\"M3 18v-8m0 5h18v3m0-5v-2a3 3 0 00-3-3h-7v5M6 12.5A1.8 1.8 0 106 9a1.8 1.8 0 000 3.5z\"/>", "tag": "<path d=\"M3 12V4h8l9 9-8 8-9-9zM7.5 7.5h.01\"/>", "chart": "<path d=\"M4 20V10M10 20V4M16 20v-7M21 20H3\"/>", "inarr": "<path d=\"M15 3h6v6M21 3l-8 8M11 21H5a2 2 0 01-2-2V5a2 2 0 012-2h6\"/>", "outdep": "<path d=\"M9 3H3v6M3 3l8 8M13 21h6a2 2 0 002-2V5a2 2 0 00-2-2h-6\"/>", "star": "<path d=\"M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M20 20l-3.5-3.5\"/>", "bell": "<path d=\"M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8M10.3 21a2 2 0 003.4 0\"/>", "cmd": "<path d=\"M9 6a3 3 0 10-3 3h12a3 3 0 10-3-3v12a3 3 0 103-3H6a3 3 0 103 3z\"/>", "user": "<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5\"/>", "plus": "<path d=\"M12 5v14M5 12h14\"/>", "calendar": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M8 3v4M16 3v4M3 11h18\"/>", "pricing": "<path d=\"M20 12V5H4v14h9M15 15l3 3 5-5\"/>", "operations": "<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1-1.6 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.6-1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z\"/>", "reviews": "<path d=\"M21 11.5a8.4 8.4 0 01-9 8.5 9 9 0 01-4-.9L3 21l1.9-4.9A8.4 8.4 0 013 11.5a8.4 8.4 0 019-8.5 8.4 8.4 0 019 8.5z\"/>", "external": "<path d=\"M14 3h7v7M21 3l-9 9M10 5H5a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-5\"/>", "tasks": "<path d=\"M9 6h11M9 12h11M9 18h11M4 6l1 1 2.5-2.5M4 12l1 1 2.5-2.5M4 18l1 1 2.5-2.5\"/>"};
const ic = (k) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] || ''}</svg>`;
window.ic = ic;
const MARK = `<svg class="logo" viewBox="0 0 128 128" aria-hidden="true"><rect x="9.5" y="9.5" width="109" height="109" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="1.7"/><path d="M40.7037037037037 37.0 86.55555555555554 82.33333333333333 87.37037037037037 91.0 41.51851851851852 45.74074074074074ZM41.0 84.70370370370371V89.96296296296296H34.851851851851855V89.22222222222221Q34.851851851851855 89.22222222222221 35.51851851851852 89.22222222222221Q36.18518518518518 89.22222222222221 36.25925925925926 89.22222222222221Q38.111111111111114 89.22222222222221 39.44444444444444 87.88888888888889Q40.77777777777778 86.55555555555556 40.77777777777778 84.70370370370371ZM49.0 84.70370370370371Q49.0 86.55555555555556 50.33333333333333 87.88888888888889Q51.666666666666664 89.22222222222221 53.51851851851852 89.22222222222221Q53.592592592592595 89.22222222222221 54.25925925925926 89.22222222222221Q54.925925925925924 89.22222222222221 54.925925925925924 89.22222222222221V89.96296296296296H48.77777777777778V84.70370370370371ZM40.7037037037037 37.0 48.925925925925924 45.96296296296296 49.0 89.96296296296296H40.77777777777778V46.25925925925926Q40.77777777777778 42.25925925925926 40.37037037037037 39.62962962962963Q39.96296296296296 37.0 39.96296296296296 37.0ZM87.22222222222223 38.111111111111114V81.51851851851852Q87.22222222222223 84.18518518518519 87.44444444444444 86.33333333333334Q87.66666666666666 88.48148148148148 87.85185185185185 89.74074074074073Q88.03703703703704 91.0 88.03703703703704 91.0H87.37037037037037L79.14814814814815 81.74074074074073V38.111111111111114ZM93.14814814814815 38.111111111111114V38.851851851851855Q93.14814814814815 38.851851851851855 92.48148148148148 38.851851851851855Q91.81481481481481 38.851851851851855 91.81481481481481 38.851851851851855Q89.96296296296296 38.851851851851855 88.62962962962962 40.14814814814815Q87.29629629629629 41.44444444444444 87.22222222222223 43.370370370370374H87.0V38.111111111111114ZM73.14814814814815 38.111111111111114H79.29629629629629V43.370370370370374H79.14814814814815Q79.07407407407408 41.44444444444444 77.77777777777777 40.14814814814815Q76.48148148148148 38.851851851851855 74.55555555555554 38.851851851851855Q74.55555555555554 38.851851851851855 73.88888888888889 38.851851851851855Q73.22222222222223 38.851851851851855 73.14814814814815 38.851851851851855Z" fill="currentColor"/></svg>`;
const brandLock = (sub) => `<span class="lockup">${MARK}<span class="bn"><b>${esc(t('app_name'))}</b>${sub ? `<span>${sub}</span>` : ''}</span></span>`;
const NAV = [
  ['dashboard', 'dashboard', 'dashboard'], ['tasks', 'tasks', 'tasks'], ['hotels', 'hotels', 'hotels'], ['trips', 'trips', 'trips'], ['bookings', 'bookings', 'bookings'],
  ['customers', 'customers', 'customers'], ['finance', 'finance', 'payments'], ['calendar', 'calendar', 'calendar'], ['pricing', 'pricing', 'pricing'], ['operations', 'operations', 'operations'], ['reviews', 'reviews', 'reviews'], ['users', 'users', '__admin'],
];
Object.assign(I18N.en, { pal_hint: 'Search or jump to…', pal_ph: 'Search pages and actions…', pal_move: 'navigate', pal_open: 'open', pal_none: 'Nothing matches', pal_new_booking: 'New booking', pal_site: 'Open customer site', pal_theme: 'Toggle dark mode', pal_lang: 'Switch language', um_site: 'Customer site', al_go: 'Open', al_none_sub: 'You are all caught up.', hero_tag: 'Hotel & tours management', hero_title: 'Run your hotels and trips from one place', hero_sub: 'Bookings, rooms, payments, reports and a customer booking site - in Arabic and English, on mobile and desktop.', hero_f1: 'Live availability and double-booking prevention', hero_f2: 'Financial reports, invoices and Excel export', hero_f3: 'Roles, audit log and database backup', welcome: 'Welcome back', login_sub: 'Sign in to your dashboard', alerts: 'Alerts', theme: 'Dark / light mode', close: 'Close', app_name: 'Wadi El Nil', nav_dashboard: 'Dashboard', nav_hotels: 'Hotels & Rooms', nav_trips: 'Trips', nav_bookings: 'Bookings', nav_customers: 'Customers', nav_finance: 'Finance', nav_users: 'Staff & Roles', role_admin: 'General manager', role_booking_agent: 'Booking agent', role_accountant: 'Accountant', role_manager: 'Operations manager', role_reception: 'Reception', role_housekeeping: 'Housekeeping', role_tour_guide: 'Tour guide', lang_btn: 'العربية' });
Object.assign(I18N.ar, { pal_hint: 'ابحث أو انتقل…', pal_ph: 'ابحث في الصفحات والأوامر…', pal_move: 'تنقل', pal_open: 'فتح', pal_none: 'لا يوجد نتائج', pal_new_booking: 'حجز جديد', pal_site: 'فتح موقع العملاء', pal_theme: 'تبديل الوضع الليلي', pal_lang: 'تغيير اللغة', um_site: 'موقع العملاء', al_go: 'فتح', al_none_sub: 'مفيش تنبيهات جديدة.', hero_tag: 'إدارة الفنادق والرحلات', hero_title: 'أدر فنادقك ورحلاتك من مكان واحد', hero_sub: 'حجوزات وغرف ومدفوعات وتقارير وموقع حجز للعملاء - بالعربي والإنجليزي، على الموبايل والديسكتوب.', hero_f1: 'توافر لحظي ومنع الحجز المزدوج', hero_f2: 'تقارير مالية وفواتير وتصدير Excel', hero_f3: 'صلاحيات وسجل عمليات ونسخ احتياطي', welcome: 'أهلاً بعودتك', login_sub: 'سجّل دخولك للوحة التحكم', alerts: 'التنبيهات', theme: 'الوضع الليلي', close: 'إغلاق', app_name: 'وادي النيل', nav_dashboard: 'لوحة القيادة', nav_hotels: 'الفنادق والغرف', nav_trips: 'الرحلات', nav_bookings: 'الحجوزات', nav_customers: 'العملاء', nav_finance: 'المالية', nav_users: 'الموظفون والصلاحيات', role_admin: 'مدير عام', role_booking_agent: 'مسؤول حجوزات', role_accountant: 'محاسب', role_manager: 'مدير تشغيل', role_reception: 'استقبال', role_housekeeping: 'تدبير منزلي', role_tour_guide: 'مرشد رحلات', lang_btn: 'English' });

function allowed(key, res) { return res === '__admin' ? window.ME.role === 'admin' : can(res, 'read'); }
function route() { const h = (location.hash || '#/dashboard').slice(2).split('/')[0]; return window.PAGES[h] ? h : 'dashboard'; }

function renderLogin(err) {
  root.innerHTML = `<div class="login-wrap"><div class="login-hero"><div class="brandhero">${brandLock('HOTELS & TRIPS')}</div><div class="pill" style="background:rgba(255,255,255,.14);color:#fff;width:fit-content">${esc(t('hero_tag'))}</div>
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
  const initials = (ME.name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('');
  root.innerHTML = `<div class="layout"><aside class="sidebar" id="side"><div class="brand">${brandLock('HOTELS & TRIPS')}</div>
    <nav class="nav">${items.map(n => `<a href="#/${n[0]}" data-k="${n[0]}">${ic(n[1])} <span>${esc(t('nav_' + n[0]))}</span></a>`).join('')}</nav>
    <div class="side-foot"><div>${esc(ME.name)}</div><div>${esc(t('role_' + ME.role))}</div></div></aside>
    <div class="main"><header class="topbar"><span class="topmark">${MARK}</span><button class="iconbtn burger" id="bg">☰</button>
    <div class="ttl"><div class="crumb" id="crumb">${esc(t('app_name'))}</div><h1 id="title"></h1></div>
    <button class="topsearch" id="pal-open">${ic('search')}<span>${esc(t('pal_hint'))}</span><kbd>⌘K</kbd></button>
    <button class="iconbtn" id="al" title="${esc(t('alerts'))}">${ic('bell')}<span id="alc" class="alc" hidden></span></button>
    <button class="iconbtn" id="th" title="${esc(t('theme'))}">◐</button>
    <button class="iconbtn" id="lg" title="${esc(t('lang_btn'))}">${esc(lang === 'ar' ? 'EN' : 'ع')}</button>
    <div class="avatar" id="av" title="${esc(ME.name)}">${esc(initials)}</div></header>
    <main class="content" id="content"></main></div></div>`;
  $('#lg').onclick = () => { setLang(lang === 'ar' ? 'en' : 'ar'); renderApp(); };
  $('#bg').onclick = () => $('#side').classList.toggle('open');
  $('#side').addEventListener('click', e => { if (e.target.closest('a')) $('#side').classList.remove('open'); });
  $('#th').onclick = () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', d); document.documentElement.dataset.theme = d; if (route() === 'dashboard') renderPage(); };
  $('#al').onclick = openDrawer; loadAlerts();
  $('#pal-open').onclick = openPalette;
  $('#av').onclick = (e) => { e.stopPropagation(); userMenu(); };
  renderPage();
}

// ---------- user menu ----------
function userMenu() {
  const old = $('.usermenu'); if (old) { old.remove(); return; }
  const el = document.createElement('div'); el.className = 'usermenu';
  el.innerHTML = `<div class="um-head"><b>${esc(ME.name)}</b><span>${esc(ME.email || '')} · ${esc(t('role_' + ME.role))}</span></div>
    <button data-go="site">${ic('external')} ${esc(t('um_site'))}</button>
    <button data-go="theme">◐ ${esc(t('theme'))}</button>
    <button data-go="out">${ic('user')} ${esc(t('logout'))}</button>`;
  document.body.appendChild(el);
  setTimeout(() => document.addEventListener('click', function close() { el.remove(); document.removeEventListener('click', close); }, { once: true }), 0);
  $$('button', el).forEach(b => b.onclick = async () => {
    if (b.dataset.go === 'site') window.open('/site/', '_blank');
    if (b.dataset.go === 'theme') { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', d); document.documentElement.dataset.theme = d; }
    if (b.dataset.go === 'out') { await api('/auth/logout', { method: 'POST' }); window.ME = null; renderLogin(); }
    el.remove();
  });
}

// ---------- command palette ----------
function openPalette() {
  const old = $('.pal-bg'); if (old) return;
  const pages = NAV.filter(n => allowed(n[0], n[2])).map(n => ({ label: t('nav_' + n[0]), icon: n[1], run: () => location.hash = '#/' + n[0] }));
  const actions = [
    { label: t('pal_new_booking'), icon: 'bookings', run: () => { location.hash = '#/bookings'; setTimeout(() => window.newBooking && window.newBooking($('#content')), 400); } },
    { label: t('pal_site'), icon: 'external', run: () => window.open('/site/', '_blank') },
    { label: t('pal_theme'), icon: 'cmd', run: () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', d); document.documentElement.dataset.theme = d; } },
    { label: t('pal_lang'), icon: 'cmd', run: () => { setLang(lang === 'ar' ? 'en' : 'ar'); renderApp(); } },
    ...(can('tasks', 'write') ? [{ label: t('pal_new_task'), icon: 'tasks', run: () => { location.hash = '#/tasks'; } }] : []),
  ];
  const all = [...actions, ...pages];
  const bg = document.createElement('div'); bg.className = 'pal-bg';
  bg.innerHTML = `<div class="pal"><div class="inputrow">${ic('search')}<input id="pq" placeholder="${esc(t('pal_ph'))}" autocomplete="off"></div><div class="res" id="pres"></div>
    <div class="foot"><span><kbd>↑</kbd><kbd>↓</kbd> ${esc(t('pal_move'))}</span><span><kbd>↵</kbd> ${esc(t('pal_open'))}</span><span><kbd>esc</kbd> ${esc(t('close'))}</span></div></div>`;
  document.body.appendChild(bg);
  const input = $('#pq', bg), res = $('#pres', bg);
  let list = all, idx = 0;
  const paint = () => {
    res.innerHTML = list.map((x, i) => `<div class="it ${i === idx ? 'on' : ''}" data-i="${i}"><div class="chip2">${ic(x.icon)}</div><div>${esc(x.label)}</div></div>`).join('') || `<div class="empty-state">${ic('search')}<b>${esc(t('pal_none'))}</b></div>`;
    $$('.it', res).forEach(el => el.onclick = () => pick(+el.dataset.i));
  };
  const pick = (i) => { const x = list[i]; close(); if (x) x.run(); };
  const close = () => { bg.remove(); document.removeEventListener('keydown', key); };
  function key(e) {
    if (e.key === 'Escape') return close();
    if (e.key === 'ArrowDown') { idx = Math.min(idx + 1, list.length - 1); paint(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { idx = Math.max(idx - 1, 0); paint(); e.preventDefault(); }
    if (e.key === 'Enter') { e.preventDefault(); pick(idx); }
  }
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    list = q ? all.filter(x => x.label.toLowerCase().includes(q)) : all;
    idx = 0; paint();
  });
  bg.addEventListener('mousedown', e => { if (e.target === bg) close(); });
  document.addEventListener('keydown', key);
  paint(); setTimeout(() => input.focus(), 30);
}
window.openPalette = openPalette;

// ---------- notifications drawer ----------
async function openDrawer() {
  const old = $('.drawer-bg'); if (old) { old.remove(); const d = $('.drawer'); if (d) d.remove(); return; }
  const bgEl = document.createElement('div'); bgEl.className = 'drawer-bg';
  const dr = document.createElement('aside'); dr.className = 'drawer';
  dr.innerHTML = `<header><h3>${esc(t('alerts'))}</h3><button class="iconbtn" id="dx">✕</button></header><div class="list" id="dl"><div class="skel skel-line" style="width:60%"></div><div class="skel" style="height:64px;margin:10px 0"></div><div class="skel" style="height:64px"></div></div>`;
  document.body.appendChild(bgEl); document.body.appendChild(dr);
  const close = () => { bgEl.remove(); dr.remove(); };
  $('#dx', dr).onclick = close; bgEl.onclick = close;
  try {
    const a = await api('/alerts');
    $('#dl', dr).innerHTML = a.map(x => `<div class="nt" data-href="${esc(x.link)}"><span class="dot ${x.level === 'bad' ? 'bad' : x.level === 'warn' ? 'warn' : 'info'}"></span><div><b>${esc(t('al_' + x.type, { n: x.n, name: x.name }))}</b><span>${esc(t('al_go'))}</span></div></div>`).join('')
      || `<div class="empty-state"><div class="ec">${ic('bell')}</div><b>${esc(t('al_none'))}</b><span>${esc(t('al_none_sub'))}</span></div>`;
    $$('.nt', dr).forEach(el => el.onclick = () => { location.hash = el.dataset.href.replace(/^#?/, '#'); close(); });
  } catch { }
}

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); window.ME && openPalette(); }
});
async function loadAlerts() { try { const a = await api('/alerts'); window.ALERTS = a; const c = $('#alc'); if (c) { c.textContent = a.length; c.hidden = !a.length; } } catch { } }
function showAlerts() { return openDrawer(); }
function _legacyShowAlerts() {
  const a = window.ALERTS || [];
  modal(`<h2>${esc(t('alerts'))}</h2>${a.map(x => `<a href="${x.link}" data-close style="display:block;padding:10px;border-radius:8px;margin-bottom:6px;background:${x.level === 'bad' ? '#fee2e2' : x.level === 'warn' ? '#fef3c7' : '#e0f2fe'};color:#1e2a3b">${esc(t('al_' + x.type, { n: x.n, name: x.name }))}</a>`).join('') || `<p class="muted">${esc(t('al_none'))}</p>`}<div class="actions"><button class="btn ghost" data-close>${esc(t('close'))}</button></div>`);
}
setInterval(() => window.ME && loadAlerts(), 60000);
window.addEventListener('hashchange', () => window.ME && renderPage());
window.addEventListener('unauth', () => renderLogin());
(async () => { try { window.ME = await api('/auth/me'); renderApp(); } catch { renderLogin(); } })();
