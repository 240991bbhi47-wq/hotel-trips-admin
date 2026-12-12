'use strict';
const MARK = `<svg class="logo" viewBox="0 0 128 128" aria-hidden="true"><rect x="9.5" y="9.5" width="109" height="109" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="1.7"/><path d="M40.7037037037037 37.0 86.55555555555554 82.33333333333333 87.37037037037037 91.0 41.51851851851852 45.74074074074074ZM41.0 84.70370370370371V89.96296296296296H34.851851851851855V89.22222222222221Q34.851851851851855 89.22222222222221 35.51851851851852 89.22222222222221Q36.18518518518518 89.22222222222221 36.25925925925926 89.22222222222221Q38.111111111111114 89.22222222222221 39.44444444444444 87.88888888888889Q40.77777777777778 86.55555555555556 40.77777777777778 84.70370370370371ZM49.0 84.70370370370371Q49.0 86.55555555555556 50.33333333333333 87.88888888888889Q51.666666666666664 89.22222222222221 53.51851851851852 89.22222222222221Q53.592592592592595 89.22222222222221 54.25925925925926 89.22222222222221Q54.925925925925924 89.22222222222221 54.925925925925924 89.22222222222221V89.96296296296296H48.77777777777778V84.70370370370371ZM40.7037037037037 37.0 48.925925925925924 45.96296296296296 49.0 89.96296296296296H40.77777777777778V46.25925925925926Q40.77777777777778 42.25925925925926 40.37037037037037 39.62962962962963Q39.96296296296296 37.0 39.96296296296296 37.0ZM87.22222222222223 38.111111111111114V81.51851851851852Q87.22222222222223 84.18518518518519 87.44444444444444 86.33333333333334Q87.66666666666666 88.48148148148148 87.85185185185185 89.74074074074073Q88.03703703703704 91.0 88.03703703703704 91.0H87.37037037037037L79.14814814814815 81.74074074074073V38.111111111111114ZM93.14814814814815 38.111111111111114V38.851851851851855Q93.14814814814815 38.851851851851855 92.48148148148148 38.851851851851855Q91.81481481481481 38.851851851851855 91.81481481481481 38.851851851851855Q89.96296296296296 38.851851851851855 88.62962962962962 40.14814814814815Q87.29629629629629 41.44444444444444 87.22222222222223 43.370370370370374H87.0V38.111111111111114ZM73.14814814814815 38.111111111111114H79.29629629629629V43.370370370370374H79.14814814814815Q79.07407407407408 41.44444444444444 77.77777777777777 40.14814814814815Q76.48148148148148 38.851851851851855 74.55555555555554 38.851851851851855Q74.55555555555554 38.851851851851855 73.88888888888889 38.851851851851855Q73.22222222222223 38.851851851851855 73.14814814814815 38.851851851851855Z" fill="currentColor"/></svg>`;
Object.assign(I18N.en, { s_brand: 'Wadi El Nil', s_tag: 'Hotels & tours in Egypt', s_h1: 'Book your stay and your adventure', s_h2: 'Live availability. Instant request. Pay on arrival.', s_hotels: 'Hotels', s_trips: 'Tours & trips', s_reviews: 'Guest reviews', s_book: 'Book now', s_name: 'Your name', s_phone: 'Phone', s_email: 'Email (for confirmation)', s_done: 'Request received', s_done2: 'Your booking reference is {ref}. We will confirm it shortly.', s_coupon: 'Coupon code (optional)', s_total: 'Total', s_night: '/ night', s_pp: '/ person', s_room: 'Room', s_date: 'Date', s_in: 'Check-in', s_out: 'Check-out', s_guests: 'Guests', s_qty_r: 'Rooms', s_qty_s: 'Seats', s_send: 'Send booking request', s_search: 'Search', s_results: 'Available for your dates', s_stay: 'for the whole stay', s_foot: 'Book online - confirmation from our team - pay at the hotel.', err_customer_required: 'Please enter your name and a phone or email', no_cap: 'Not available for these dates', s_free: 'left', empty: 'Nothing available right now', from_price: 'from' });
Object.assign(I18N.ar, { s_brand: 'وادي النيل', s_tag: 'فنادق ورحلات في مصر', s_h1: 'احجز إقامتك ومغامرتك', s_h2: 'توفر لحظي. طلب حجز فوري. والدفع عند الوصول.', s_hotels: 'الفنادق', s_trips: 'الرحلات السياحية', s_reviews: 'آراء ضيوفنا', s_book: 'احجز الآن', s_name: 'اسمك', s_phone: 'الهاتف', s_email: 'البريد (لإرسال التأكيد)', s_done: 'تم استلام طلبك', s_done2: 'رقم الحجز {ref}. هنؤكد لك قريباً.', s_coupon: 'كود الخصم (اختياري)', s_total: 'الإجمالي', s_night: '/ ليلة', s_pp: '/ فرد', s_room: 'الغرفة', s_date: 'الموعد', s_in: 'الوصول', s_out: 'المغادرة', s_guests: 'الضيوف', s_qty_r: 'عدد الغرف', s_qty_s: 'عدد المقاعد', s_send: 'إرسال طلب الحجز', s_search: 'ابحث', s_results: 'المتاح في تواريخك', s_stay: 'لكل الإقامة', s_foot: 'احجز أونلاين - تأكيد من فريقنا - والدفع في الفندق.', err_customer_required: 'اكتب اسمك ورقم هاتف أو بريد', no_cap: 'غير متاح في هذه التواريخ', s_free: 'متاح', empty: 'لا يوجد متاح الآن', from_price: 'يبدأ من' });
const pub = async (path, body) => { const r = await fetch('/api/public' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error); e.code = d.error; throw e; } return d; };
const bgi = (u) => safeUrl(u) ? `style="background-image:url('${esc(safeUrl(u))}')"` : '';
let hotels = [], trips = [], searchMode = null;
const amz = (h) => (h.amenities || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 3).map(a => `<span>${esc(a)}</span>`).join('');
const hotelCard = (h, stay) => `<div class="card rise" id="h${h.id}"><div class="thumb" ${bgi(h.image)}></div><div class="pad"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(loc(h, 'name'))}</b><span class="stars-c">${stars(h.stars)}</span></div>
  <div class="muted">${esc(h.city)}, ${esc(h.country)}</div><div class="amz">${amz(h)}</div>
  <div class="price">${stay ? `${esc(money(Math.min(...h.rooms.map(r => r.stay_total))))} <small class="muted">${esc(t('s_stay'))}</small>` : `${esc(t('from_price'))} ${esc(money(Math.min(...h.rooms.map(r => r.price))))} <small class="muted">${esc(t('s_night'))}</small>`}</div>
  <button class="btn" data-h="${h.id}">${esc(t('s_book'))}</button></div></div>`;
const tripCard = (x) => `<div class="card rise"><div class="thumb" ${bgi(x.image)}></div><div class="pad"><b>${esc(loc(x, 'title'))}</b><div class="muted">${esc(x.destination)} · ${num(x.duration_days)} ${esc(t('days'))}</div><p class="muted" style="font-size:13px;margin:4px 0">${esc(loc(x, 'description') || '')}</p>
  <div class="price">${esc(money(x.price))} <small class="muted">${esc(t('s_pp'))}</small></div><button class="btn" data-t="${x.id}">${esc(t('s_book'))}</button></div></div>`;
async function draw() {
  $('#brand').innerHTML = `${MARK}<span class="bt"><b>${esc(t('s_brand'))}</b><small>HOTELS &amp; TOURS</small></span>`; $('#n1').textContent = t('s_hotels'); $('#n2').textContent = t('s_trips'); $('#n3').textContent = t('s_reviews');
  $('#htag').textContent = t('s_tag'); $('#h1').textContent = t('s_h1'); $('#h2').textContent = t('s_h2');
  $('#lin').textContent = t('s_in'); $('#lout').textContent = t('s_out'); $('#lgu').textContent = t('s_guests'); $('#sbtn').textContent = t('s_search');
  $('#t1').textContent = searchMode ? t('s_results') : t('s_hotels'); $('#t2').textContent = t('s_trips'); $('#t3').textContent = t('s_reviews');
  $('#lg').textContent = t('lang_btn'); $('#foot').textContent = t('s_foot'); document.title = `${t('s_brand')} · ${t('s_tag')}`;
  const hs = searchMode || hotels.filter(h => h.rooms.length);
  const ts = trips.filter(x => x.schedules.some(s => s.start_date >= today() && s.free > 0));
  $('#hotels').innerHTML = hs.map(h => hotelCard(h, !!searchMode)).join('') || `<div class="empty">${esc(t('empty'))}</div>`;
  $('#trips').innerHTML = ts.map(tripCard).join('') || `<div class="empty">${esc(t('empty'))}</div>`;
  $$('[data-h]').forEach(b => b.onclick = () => book('hotel', hs.find(h => h.id == b.dataset.h)));
  $$('[data-t]').forEach(b => b.onclick = () => book('trip', trips.find(x => x.id == b.dataset.t)));
  try {
    const rv = await pub('/reviews');
    $('#reviews').innerHTML = rv.map(r => `<div class="card rise"><span class="stars-c">${stars(r.rating)}</span><div class="q">"${esc(r.comment)}"</div>
      <div class="who"><div class="av">${esc((r.guest || '?').slice(0, 1))}</div><div><b>${esc(r.guest)}</b><div class="muted" style="font-size:12.5px">${esc(lang === 'ar' ? r.target : (r.target_en || r.target))}</div></div></div></div>`).join('') || `<div class="empty">${esc(t('empty'))}</div>`;
  } catch { }
}
$('#sb').onsubmit = async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const qs = new URLSearchParams({ check_in: f.get('check_in'), check_out: f.get('check_out'), guests: f.get('guests') || 1 });
    searchMode = await pub('/search?' + qs);
    draw();
    $('#hotels').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  } catch (er) { toast(I18N[lang]['err_' + er.code] ? t('err_' + er.code) : (er.code || ''), true); }
};
function book(type, item) {
  const sb = $('#sb');
  const ci = searchMode ? sb.check_in.value : today(), co = searchMode ? sb.check_out.value : new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const td = today();
  const m = modal(`<h2>${esc(loc(item, type === 'hotel' ? 'name' : 'title'))}</h2><div id="done"></div><form id="bf">
    <div class="row"><div class="field"><label>${esc(t('s_name'))}</label><input name="name" required maxlength="150"></div><div class="field"><label>${esc(t('s_phone'))}</label><input name="phone" type="tel" maxlength="40"></div></div>
    <div class="field"><label>${esc(t('s_email'))}</label><input name="email" type="email" maxlength="200"></div>
    ${type === 'hotel' ? `<div class="row"><div class="field"><label>${esc(t('s_room'))}</label><select name="room_type_id">${item.rooms.map(r => `<option value="${r.id}">${esc(loc(r, 'name'))} · ${esc(money(r.stay_total || r.price))}${r.stay_total ? ' · ' + esc(t('s_stay')) : ''}</option>`).join('')}</select></div><div class="field"><label>${esc(t('s_qty_r'))}</label><input name="quantity" type="number" min="1" value="1"></div></div>
      <div class="row"><div class="field"><label>${esc(t('s_in'))}</label><input name="check_in" type="date" min="${td}" value="${ci}"></div><div class="field"><label>${esc(t('s_out'))}</label><input name="check_out" type="date" min="${td}" value="${co}"></div></div>`
    : `<div class="row"><div class="field"><label>${esc(t('s_date'))}</label><select name="trip_schedule_id">${item.schedules.filter(s => s.start_date >= td && s.free > 0).map(s => `<option value="${s.id}">${esc(s.start_date)} · ${num(s.free)} ${esc(t('s_free'))}</option>`).join('')}</select></div><div class="field"><label>${esc(t('s_qty_s'))}</label><input name="quantity" type="number" min="1" value="1"></div></div>`}
    <div class="field"><label>${esc(t('s_coupon'))}</label><input name="coupon_code" autocomplete="off"></div>
    <div class="card" style="background:#f8fafc"><span class="muted">${esc(t('s_total'))}:</span> <b id="qt">-</b> <span id="qe" style="color:var(--bad)"></span></div><div class="err-msg" id="me"></div>
    <div class="actions"><button type="button" class="btn ghost" data-close>${esc(t('cancel'))}</button><button class="btn" id="sv">${esc(t('s_send'))}</button></div></form>`);
  const F = $('#bf', m.bg), g = (n) => F.elements[n];
  if (ME) { g('name').value = ME.name || ''; g('phone').value = ME.phone || ''; g('email').value = ME.email || ''; }
  const body = () => ({ type, quantity: +g('quantity').value, coupon_code: g('coupon_code').value, ...(type === 'hotel' ? { room_type_id: +g('room_type_id').value, check_in: g('check_in').value, check_out: g('check_out').value } : { trip_schedule_id: +g('trip_schedule_id').value }) });
  const quote = async () => { try { const r = await pub('/quote', body()); $('#qt', m.bg).textContent = r.ok ? money(r.total) : '-'; $('#qe', m.bg).textContent = r.ok ? '' : (I18N[lang]['err_' + r.error] ? t('err_' + r.error) : t('no_cap')); $('#sv', m.bg).disabled = !r.ok; } catch { } };
  ['room_type_id', 'trip_schedule_id', 'check_in', 'check_out', 'quantity', 'coupon_code'].forEach(n => g(n) && g(n).addEventListener('change', quote)); quote();
  F.onsubmit = async (e) => { e.preventDefault(); try { const r = await pub('/bookings', { ...body(), customer: { name: g('name').value, phone: g('phone').value, email: g('email').value } });
    $('#done', m.bg).innerHTML = `<div class="ok-box"><b>${esc(t('s_done'))}</b><br>${esc(t('s_done2', { ref: r.ref }))}</div>`; F.hidden = true; load(); refreshMe(); } catch (er) { $('#me', m.bg).textContent = I18N[lang]['err_' + er.code] ? t('err_' + er.code) : (er.code || ''); } };
}
Object.assign(I18N.en, { days: 'days', lang_btn: 'العربية' }); Object.assign(I18N.ar, { days: 'أيام', lang_btn: 'English' });
async function load() { [hotels, trips] = await Promise.all([pub('/hotels'), pub('/trips')]); searchMode = null; draw(); }
$('#lg').onclick = () => { setLang(lang === 'ar' ? 'en' : 'ar'); draw(); };
const _tm = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
$('#sb').check_in.value = today(); $('#sb').check_out.value = _tm; $('#sb').check_in.min = today(); $('#sb').check_out.min = today();
load();

// ---------------- customer account (register / login / my bookings) ----------------
Object.assign(I18N.en, { acc_btn: 'My account', acc_title: 'My bookings', acc_login: 'Sign in', acc_register: 'Create account', acc_name: 'Full name', acc_pass: 'Password (8+ characters)', acc_hello: 'Welcome, {n}', acc_logout: 'Sign out', acc_empty: 'No bookings yet', acc_new: 'New booking', acc_note: 'Bookings you make while signed in appear here automatically.', acc_invoice: 'Invoice', acc_cancel: 'Cancel request', acc_cancel_q: 'Cancel this booking request?', err_invalid_credentials: 'Wrong email or password', err_email_taken: 'This email already has an account - sign in instead', err_account_exists: 'This email is linked to existing bookings. Please sign in, or contact us to link your account.', err_name_required: 'Enter your name', err_invalid_email: 'Enter a valid email', err_weak_password: 'Password must be at least 8 characters', err_cannot_cancel: 'This booking can no longer be cancelled online', err_unauthenticated: 'Please sign in first', acc_paid: 'Paid', acc_total: 'Total' });
Object.assign(I18N.ar, { acc_btn: 'حسابي', acc_title: 'حجوزاتي', acc_login: 'تسجيل الدخول', acc_register: 'إنشاء حساب', acc_name: 'الاسم بالكامل', acc_pass: 'كلمة المرور (8 أحرف على الأقل)', acc_hello: 'أهلاً {n}', acc_logout: 'تسجيل الخروج', acc_empty: 'لا توجد حجوزات بعد', acc_new: 'حجز جديد', acc_note: 'أي حجز تعمله وأنت مسجل دخول هيظهر هنا تلقائيًا.', acc_invoice: 'الفاتورة', acc_cancel: 'إلغاء الطلب', acc_cancel_q: 'تلغي طلب الحجز ده؟', err_invalid_credentials: 'البريد أو كلمة المرور غير صحيحة', err_email_taken: 'البريد ده عليه حساب بالفعل - سجّل دخول', err_account_exists: 'البريد ده مرتبط بحجوزات موجودة. سجّل دخول، أو كلّمنا لربط حسابك.', err_name_required: 'اكتب اسمك', err_invalid_email: 'اكتب بريد صحيح', err_weak_password: 'كلمة المرور 8 أحرف على الأقل', err_cannot_cancel: 'الحجز ده مش ممكن يتلغي أونلاين', err_unauthenticated: 'سجّل دخول الأول', acc_paid: 'المدفوع', acc_total: 'الإجمالي' });
let ME = null, accOpen = false, accTab = 'login';
const accBox = $('#account');
const myItem = (b) => b.type === 'hotel' ? `${loc({ name: b.hotel_name, name_ar: b.hotel_name_ar }, 'name')} · ${loc({ name: b.room_name, name_ar: b.room_name_ar }, 'name')}` : `${loc({ title: b.trip_title, title_ar: b.trip_title_ar }, 'title')}`;
const myWhen = (b) => b.type === 'hotel' ? `${b.check_in} → ${b.check_out}` : (b.trip_date || '');
const stBadge = (s) => `<span class="badge ${esc(s)}">${esc(t('st_' + s))}</span>`;
async function refreshMe() { try { const d = await pub('/me'); ME = d.customer; window.MY = d.bookings || []; } catch { ME = null; window.MY = []; } const b = $('#acc'); if (b) b.textContent = ME ? `${t('acc_btn')} · ${ME.name.split(' ')[0]}` : t('acc_btn'); if (accOpen) drawAccount(); }
function drawAccount() {
  accBox.hidden = !accOpen;
  if (!accOpen) return;
  if (ME) {
    accBox.innerHTML = `<div class="acc-in"><div class="acc-top"><h3>${esc(t('acc_title'))}</h3><div class="who">${esc(t('acc_hello', { n: ME.name }))} · ${esc(ME.email || '')}</div>
      <div class="acts"><button class="btn ghost sm" id="aout">${esc(t('acc_logout'))}</button><button class="btn sm" id="anew">+ ${esc(t('acc_new'))}</button></div></div>
      <div class="mybook">${(window.MY || []).map(b => `<div class="bk"><div class="info"><b>${esc(myItem(b))}</b><span>${esc(b.ref)} · <bdi>${esc(myWhen(b))}</bdi></span></div>${stBadge(b.status)}
        <div style="text-align:end"><b>${esc(money(b.total + (b.charges || 0)))}</b><div class="muted" style="font-size:12px">${esc(t('acc_paid'))}: ${esc(money(b.paid))}</div></div>
        <div class="acts"><button class="btn ghost" data-inv="${b.id}">${esc(t('acc_invoice'))}</button>${b.status === 'pending' ? `<button class="btn ghost" data-cx="${b.id}">${esc(t('acc_cancel'))}</button>` : ''}</div></div>`).join('') || `<div class="empty">${esc(t('acc_empty'))}</div>`}</div>
      <p class="muted" style="font-size:13px;margin-top:10px">${esc(t('acc_note'))}</p></div>`;
    $('#aout').onclick = async () => { await pub('/logout', {}); ME = null; window.MY = []; await refreshMe(); drawAccount(); };
    $('#anew').onclick = () => { accOpen = false; drawAccount(); $('#hotels').scrollIntoView({ behavior: 'smooth' }); };
    $$('[data-inv]').forEach(b => b.onclick = () => window.open('/api/public/invoice/' + b.dataset.inv + '?lang=' + document.documentElement.lang, '_blank'));
    $$('[data-cx]').forEach(b => b.onclick = async () => { if (!confirm(t('acc_cancel_q'))) return; try { await pub(`/bookings/${b.dataset.cx}/cancel`, {}); toast(t('saved')); await refreshMe(); drawAccount(); } catch (e) { toast(I18N[lang]['err_' + e.code] ? t('err_' + e.code) : (e.code || ''), true); } });
  } else {
    const login = accTab === 'login';
    accBox.innerHTML = `<div class="acc-in"><h3>${esc(t('acc_title'))}</h3><div class="tabs"><button data-tab="login" class="${login ? 'on' : ''}">${esc(t('acc_login'))}</button><button data-tab="register" class="${!login ? 'on' : ''}">${esc(t('acc_register'))}</button></div>
      <form id="af">${login ? '' : `<div class="field"><label>${esc(t('acc_name'))}</label><input name="name" required maxlength="150"></div><div class="field"><label>${esc(t('s_phone'))}</label><input name="phone" type="tel" maxlength="40"></div>`}
      <div class="field"><label>${esc(t('s_email'))}</label><input name="email" type="email" required maxlength="200"></div>
      <div class="field"><label>${esc(t('acc_pass'))}</label><input name="password" type="password" required minlength="8" autocomplete="${login ? 'current-password' : 'new-password'}"></div>
      <div class="err-msg" id="ae"></div><div class="actions" style="justify-content:flex-start"><button class="btn">${esc(login ? t('acc_login') : t('acc_register'))}</button></div></form></div>`;
    $$('[data-tab]', accBox).forEach(b => b.onclick = () => { accTab = b.dataset.tab; drawAccount(); });
    $('#af', accBox).onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(e.target);
      try {
        if (login) await pub('/login', { email: f.get('email'), password: f.get('password') });
        else await pub('/register', { name: f.get('name'), email: f.get('email'), phone: f.get('phone'), password: f.get('password') });
        await refreshMe(); drawAccount(); toast(t('acc_hello', { n: ME ? ME.name.split(' ')[0] : '' }));
      } catch (er) { $('#ae', accBox).textContent = I18N[lang]['err_' + er.code] ? t('err_' + er.code) : (er.code || ''); }
    };
  }
}
$('#acc').onclick = () => { accOpen = !accOpen; drawAccount(); if (accOpen) accBox.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
refreshMe();

// ---------------- booking assistant (rule-based chat) ----------------
Object.assign(I18N.en, { chat_title: 'Booking assistant', chat_sub: 'Instant answers · no waiting', chat_ph: 'Ask about hotels, prices, tours…', chat_open: 'Chat with us', chat_send: 'Send' });
Object.assign(I18N.ar, { chat_title: 'مساعد الحجز', chat_sub: 'ردود فورية · بدون انتظار', chat_ph: 'اسأل عن الفنادق، الأسعار، الرحلات…', chat_open: 'كلّمنا', chat_send: 'إرسال' });
const CHAT_SVG = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 01-9 8.5 9 9 0 01-4-.9L3 21l1.9-4.9A8.4 8.4 0 013 11.5a8.4 8.4 0 019-8.5 8.4 8.4 0 019 8.5z"/></svg>';
const chatBtn = document.createElement('button');
chatBtn.className = 'chat-fab'; chatBtn.type = 'button';
chatBtn.innerHTML = `${CHAT_SVG}<span>${esc(t('chat_open'))}</span><span class="badge-dot"></span>`;
const chatBox = document.createElement('section');
chatBox.className = 'chat'; chatBox.hidden = true;
chatBox.innerHTML = `<header><div class="av">${CHAT_SVG}</div><div><b>${esc(t('chat_title'))}</b><span>${esc(t('chat_sub'))}</span></div><button type="button" id="cx" aria-label="${esc(t('close'))}">✕</button></header>
  <div class="body" id="cb"></div><div class="quick" id="cq"></div>
  <form id="cf"><input name="m" placeholder="${esc(t('chat_ph'))}" autocomplete="off" maxlength="300"><button aria-label="${esc(t('chat_send'))}">➤</button></form>`;
document.body.appendChild(chatBtn); document.body.appendChild(chatBox);
const cbody = () => $('#cb'), cquick = () => $('#cq');
let chatStarted = false;
function pushMsg(text, me) {
  const el = document.createElement('div'); el.className = 'msg ' + (me ? 'me' : 'bot'); el.textContent = text;
  cbody().appendChild(el); cbody().scrollTop = cbody().scrollHeight;
}
function setQuick(list) {
  cquick().innerHTML = (list || []).map(q => `<button type="button">${esc(q)}</button>`).join('');
  $$('button', cquick()).forEach(b => b.onclick = () => sendChat(b.textContent));
}
function typing(on) {
  let d = $('#typing');
  if (on && !d) { d = document.createElement('div'); d.id = 'typing'; d.className = 'msg bot dots'; d.innerHTML = '<i></i><i></i><i></i>'; cbody().appendChild(d); cbody().scrollTop = cbody().scrollHeight; }
  if (!on && d) d.remove();
}
async function sendChat(text) {
  const v = String(text || '').trim(); if (!v) return;
  pushMsg(v, true); setQuick([]); typing(true);
  try {
    const r = await pub('/chat', { message: v, lang });
    await new Promise(res => setTimeout(res, 420));
    typing(false); pushMsg(r.reply, false); setQuick(r.quick);
  } catch (err) { typing(false); pushMsg(t('no_cap'), false); }
}
$('#cf').onsubmit = (e) => { e.preventDefault(); const inp = e.target.elements.m; const v = inp.value; inp.value = ''; sendChat(v); };
$('#cx').onclick = () => { chatBox.hidden = true; };
chatBtn.onclick = () => {
  chatBox.hidden = !chatBox.hidden;
  if (!chatBox.hidden && !chatStarted) { chatStarted = true; sendChat(lang === 'ar' ? 'مرحبا' : 'hello'); }
  if (!chatBox.hidden) setTimeout(() => $('#cf input').focus(), 150);
};
