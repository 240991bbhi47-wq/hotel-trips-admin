'use strict';
Object.assign(I18N.en, { s_brand: 'Hotels & Trips', s_h1: 'Book your stay and your adventure', s_h2: 'Live availability. Instant request.', s_hotels: 'Hotels', s_trips: 'Tours & trips', s_book: 'Book now', s_name: 'Your name', s_phone: 'Phone', s_email: 'Email (for confirmation)', s_done: 'Request received', s_done2: 'Your booking reference is {ref}. We will confirm it shortly.', s_coupon: 'Coupon code (optional)', s_total: 'Total', s_night: '/ night', s_pp: '/ person', s_room: 'Room', s_date: 'Date', s_in: 'Check-in', s_out: 'Check-out', s_qty_r: 'Rooms', s_qty_s: 'Seats', s_send: 'Send booking request', err_customer_required: 'Please enter your name and a phone or email', no_cap: 'Not available for these dates', s_free: 'left', empty: 'Nothing available right now' });
Object.assign(I18N.ar, { s_brand: 'الفنادق والرحلات', s_h1: 'احجز إقامتك ومغامرتك', s_h2: 'توفر لحظي. طلب حجز فوري.', s_hotels: 'الفنادق', s_trips: 'الرحلات السياحية', s_book: 'احجز الآن', s_name: 'اسمك', s_phone: 'الهاتف', s_email: 'البريد (لإرسال التأكيد)', s_done: 'تم استلام طلبك', s_done2: 'رقم الحجز {ref}. هنؤكد لك قريباً.', s_coupon: 'كود الخصم (اختياري)', s_total: 'الإجمالي', s_night: '/ ليلة', s_pp: '/ فرد', s_room: 'الغرفة', s_date: 'الموعد', s_in: 'الوصول', s_out: 'المغادرة', s_qty_r: 'عدد الغرف', s_qty_s: 'عدد المقاعد', s_send: 'إرسال طلب الحجز', err_customer_required: 'اكتب اسمك ورقم هاتف أو بريد', no_cap: 'غير متاح في هذه التواريخ', s_free: 'متاح', empty: 'لا يوجد متاح الآن' });
const pub = async (path, body) => { const r = await fetch('/api/public' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error); e.code = d.error; throw e; } return d; };
const bgi = (u) => safeUrl(u) ? `style="background-image:url('${esc(safeUrl(u))}')"` : '';
let hotels = [], trips = [];
async function draw() {
  $('#brand').textContent = t('s_brand'); $('#n1').textContent = t('s_hotels'); $('#n2').textContent = t('s_trips'); $('#h1').textContent = t('s_h1'); $('#h2').textContent = t('s_h2'); $('#t1').textContent = t('s_hotels'); $('#t2').textContent = t('s_trips');
  $('#lg').textContent = t('lang_btn'); document.title = t('s_brand');
  const hs = hotels.filter(h => h.rooms.length), ts = trips.filter(x => x.schedules.some(s => s.start_date >= today() && s.free > 0));
  $('#hotels').innerHTML = hs.map(h => `<div class="card"><div class="thumb" ${bgi(h.image)}></div><b>${esc(loc(h, 'name'))}</b> <span style="color:#d97706">${stars(h.stars)}</span><div class="muted">${esc(h.city)}</div><p class="muted" style="font-size:13px">${esc(loc(h, 'description') || '')}</p>
    <div class="price">${esc(money(Math.min(...h.rooms.map(r => r.price))))} <small class="muted">${esc(t('s_night'))}</small></div><button class="btn" style="margin-top:10px" data-h="${h.id}">${esc(t('s_book'))}</button></div>`).join('') || `<div class="empty">${esc(t('empty'))}</div>`;
  $('#trips').innerHTML = ts.map(x => `<div class="card"><div class="thumb" ${bgi(x.image)}></div><b>${esc(loc(x, 'title'))}</b><div class="muted">${esc(x.destination)} · ${num(x.duration_days)} ${esc(t('days'))}</div><p class="muted" style="font-size:13px">${esc(loc(x, 'description') || '')}</p>
    <div class="price">${esc(money(x.price))} <small class="muted">${esc(t('s_pp'))}</small></div><button class="btn" style="margin-top:10px" data-t="${x.id}">${esc(t('s_book'))}</button></div>`).join('') || `<div class="empty">${esc(t('empty'))}</div>`;
  $$('[data-h]').forEach(b => b.onclick = () => book('hotel', hotels.find(h => h.id == b.dataset.h)));
  $$('[data-t]').forEach(b => b.onclick = () => book('trip', trips.find(x => x.id == b.dataset.t)));
}
function book(type, item) {
  const td = today(), tm = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const m = modal(`<h2>${esc(loc(item, type === 'hotel' ? 'name' : 'title'))}</h2><div id="done"></div><form id="bf">
    <div class="row"><div class="field"><label>${esc(t('s_name'))}</label><input name="name" required maxlength="150"></div><div class="field"><label>${esc(t('s_phone'))}</label><input name="phone" type="tel" maxlength="40"></div></div>
    <div class="field"><label>${esc(t('s_email'))}</label><input name="email" type="email" maxlength="200"></div>
    ${type === 'hotel' ? `<div class="row"><div class="field"><label>${esc(t('s_room'))}</label><select name="room_type_id">${item.rooms.map(r => `<option value="${r.id}">${esc(loc(r, 'name'))} · ${esc(money(r.price))}</option>`).join('')}</select></div><div class="field"><label>${esc(t('s_qty_r'))}</label><input name="quantity" type="number" min="1" value="1"></div></div>
      <div class="row"><div class="field"><label>${esc(t('s_in'))}</label><input name="check_in" type="date" min="${td}" value="${td}"></div><div class="field"><label>${esc(t('s_out'))}</label><input name="check_out" type="date" min="${td}" value="${tm}"></div></div>`
    : `<div class="row"><div class="field"><label>${esc(t('s_date'))}</label><select name="trip_schedule_id">${item.schedules.filter(s => s.start_date >= td && s.free > 0).map(s => `<option value="${s.id}">${esc(s.start_date)} · ${num(s.free)} ${esc(t('s_free'))}</option>`).join('')}</select></div><div class="field"><label>${esc(t('s_qty_s'))}</label><input name="quantity" type="number" min="1" value="1"></div></div>`}
    <div class="field"><label>${esc(t('s_coupon'))}</label><input name="coupon_code" autocomplete="off"></div>
    <div class="card" style="background:#f8fafc"><span class="muted">${esc(t('s_total'))}:</span> <b id="qt">-</b> <span id="qe" style="color:var(--bad)"></span></div><div class="err-msg" id="me"></div>
    <div class="actions"><button type="button" class="btn ghost" data-close>${esc(t('cancel'))}</button><button class="btn" id="sv">${esc(t('s_send'))}</button></div></form>`);
  const F = $('#bf', m.bg), g = (n) => F.elements[n];
  const body = () => ({ type, quantity: +g('quantity').value, coupon_code: g('coupon_code').value, ...(type === 'hotel' ? { room_type_id: +g('room_type_id').value, check_in: g('check_in').value, check_out: g('check_out').value } : { trip_schedule_id: +g('trip_schedule_id').value }) });
  const quote = async () => { try { const r = await pub('/quote', body()); $('#qt', m.bg).textContent = r.ok ? money(r.total) : '-'; $('#qe', m.bg).textContent = r.ok ? '' : (I18N[lang]['err_' + r.error] ? t('err_' + r.error) : t('no_cap')); $('#sv', m.bg).disabled = !r.ok; } catch { } };
  ['room_type_id', 'trip_schedule_id', 'check_in', 'check_out', 'quantity', 'coupon_code'].forEach(n => g(n) && g(n).addEventListener('change', quote)); quote();
  F.onsubmit = async (e) => { e.preventDefault(); try { const r = await pub('/bookings', { ...body(), customer: { name: g('name').value, phone: g('phone').value, email: g('email').value } });
    $('#done', m.bg).innerHTML = `<div class="ok-box"><b>${esc(t('s_done'))}</b><br>${esc(t('s_done2', { ref: r.ref }))}</div>`; F.hidden = true; load(); } catch (er) { $('#me', m.bg).textContent = I18N[lang]['err_' + er.code] ? t('err_' + er.code) : (er.code || ''); } };
}
Object.assign(I18N.en, { days: 'days', lang_btn: 'العربية' }); Object.assign(I18N.ar, { days: 'أيام', lang_btn: 'English' });
async function load() { [hotels, trips] = await Promise.all([pub('/hotels'), pub('/trips')]); draw(); }
$('#lg').onclick = () => { setLang(lang === 'ar' ? 'en' : 'ar'); draw(); };
load();
