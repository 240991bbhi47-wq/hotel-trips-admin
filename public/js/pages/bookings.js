'use strict';
Object.assign(I18N.en, { b_new: 'New booking', b_type: 'Booking type', b_cust: 'Customer', b_hotel: 'Hotel', b_room: 'Room type', b_trip: 'Trip', b_date: 'Departure date', b_in: 'Check-in', b_out: 'Check-out', b_qty_rooms: 'Rooms', b_qty_seats: 'Seats', b_notes: 'Notes', b_quote: 'Estimated total', b_search: 'Search by ref, name or phone…', b_none: 'No bookings found', b_none_sub: 'Create the first booking or change the filters.', b_details: 'Booking details', b_confirm: 'Confirm', b_hold: 'Put on hold', b_cancel: 'Cancel booking', b_complete: 'Mark completed', b_paid: 'Paid', b_balance: 'Balance', b_source: 'Source', b_pay: 'Record payment', b_item: 'Item', b_nights: 'nights', confirm_cancel_b: 'Cancel this booking? Its rooms/seats are released.', source_admin: 'Admin', source_website: 'Website', b_select: 'Select…', b_edit: 'Edit booking', err_customer_not_found: 'Choose a customer', err_room_type_not_found: 'Choose a room type', err_schedule_not_found: 'Choose a trip date', err_invalid_quantity: 'Invalid quantity', err_invalid_type: 'Invalid type', b_invoice: 'Invoice (PDF)' });
Object.assign(I18N.ar, { b_new: 'حجز جديد', b_type: 'نوع الحجز', b_cust: 'العميل', b_hotel: 'الفندق', b_room: 'نوع الغرفة', b_trip: 'الرحلة', b_date: 'موعد الرحلة', b_in: 'تاريخ الوصول', b_out: 'تاريخ المغادرة', b_qty_rooms: 'عدد الغرف', b_qty_seats: 'عدد المقاعد', b_notes: 'ملاحظات', b_quote: 'الإجمالي المتوقع', b_search: 'ابحث بالمرجع أو الاسم أو الهاتف…', b_none: 'لا توجد حجوزات', b_none_sub: 'اعمل أول حجز أو غيّر الفلاتر.', b_details: 'تفاصيل الحجز', b_confirm: 'تأكيد', b_hold: 'تعليق', b_cancel: 'إلغاء الحجز', b_complete: 'تم التنفيذ', b_paid: 'المدفوع', b_balance: 'المتبقي', b_source: 'المصدر', b_pay: 'تسجيل دفعة', b_item: 'البند', b_nights: 'ليالي', confirm_cancel_b: 'إلغاء هذا الحجز؟ سيتم تحرير الغرف/المقاعد.', source_admin: 'الإدارة', source_website: 'الموقع', b_select: 'اختر…', b_edit: 'تعديل الحجز', err_customer_not_found: 'اختر العميل', err_room_type_not_found: 'اختر نوع الغرفة', err_schedule_not_found: 'اختر موعد الرحلة', err_invalid_quantity: 'كمية غير صحيحة', err_invalid_type: 'نوع غير صحيح', b_invoice: 'فاتورة (PDF)' });
(() => {
  let shown = 25, rows = [], f = { status: '', type: '', q: '' };
  const itemOf = (b) => b.type === 'hotel' ? `${loc({ name: b.hotel_name, name_ar: b.hotel_name_ar }, 'name')} · ${loc({ name: b.room_name, name_ar: b.room_name_ar }, 'name')}` : `${loc({ title: b.trip_title, title_ar: b.trip_title_ar }, 'title')}`;
  const whenOf = (b) => b.type === 'hotel' ? `${b.check_in} → ${b.check_out}` : b.trip_date;
  const load = async (el) => { const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString(); rows = await api('/bookings?' + qs); draw(el); };
  function draw(el, keepFocus) {
    const w = can('bookings', 'write');
    el.innerHTML = `<div class="toolbar"><input class="grow" id="q" placeholder="${esc(t('b_search'))}" value="${esc(f.q)}">
      <select id="fs" style="width:auto"><option value="">${esc(t('status'))}: ${esc(t('all'))}</option>${['pending', 'confirmed', 'completed', 'cancelled'].map(s => `<option value="${s}" ${f.status === s ? 'selected' : ''}>${esc(t('st_' + s))}</option>`).join('')}</select>
      <select id="ft" style="width:auto"><option value="">${esc(t('type'))}: ${esc(t('all'))}</option><option value="hotel" ${f.type === 'hotel' ? 'selected' : ''}>${esc(t('hotel'))}</option><option value="trip" ${f.type === 'trip' ? 'selected' : ''}>${esc(t('trip'))}</option></select>
      ${w ? `<button class="btn" id="add">+ ${esc(t('b_new'))}</button>` : ''}</div>
    <div class="card"><div class="table-wrap"><table><thead><tr><th>${esc(t('ref'))}</th><th>${esc(t('customer'))}</th><th>${esc(t('b_item'))}</th><th>${esc(t('date'))}</th><th>${esc(t('status'))}</th><th>${esc(t('total'))}</th><th>${esc(t('b_paid'))}</th></tr></thead><tbody>
    ${rows.slice(0, shown).map(b => `<tr data-id="${b.id}" style="cursor:pointer"><td><b>${esc(b.ref)}</b></td><td>${esc(b.customer_name)}</td><td>${esc(itemOf(b))}</td><td style="white-space:nowrap"><bdi>${esc(whenOf(b))}</bdi></td><td>${badge(b.status)}</td><td>${esc(money(b.total))}</td><td>${esc(money(b.paid))}</td></tr>`).join('') || `<tr><td colspan="7">${emptyState('bookings', t('b_none'), t('b_none_sub'))}</td></tr>`}</tbody></table></div>${rows.length > shown ? `<div style="text-align:center;margin-top:12px"><button class="btn ghost" id="more">${esc(t('more'))} (${num(rows.length - shown)})</button></div>` : ''}</div>`;
    const mo = $('#more', el); if (mo) mo.onclick = () => { shown += 25; draw(el); };
    $('#q', el).oninput = debounce((e) => { f.q = e.target.value; load(el).then(() => { const n = $('#q', el); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 250);
    $('#fs', el).onchange = (e) => { f.status = e.target.value; load(el); };
    $('#ft', el).onchange = (e) => { f.type = e.target.value; load(el); };
    if (w) $('#add', el).onclick = () => newBooking(el);
    $$('tr[data-id]', el).forEach(tr => tr.onclick = () => details(+tr.dataset.id, el));
  }
  const debounce = (fn, ms) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; };

  async function newBooking(page, preset = {}) {
    const [customers, hotels, trips] = await Promise.all([api('/customers'), api('/hotels'), api('/trips')]);
    const hs = hotels.filter(h => h.active && h.rooms.length), ts = trips.filter(x => x.active && x.schedules.length);
    const td = today();
    const m = modal(`<h2>${esc(t('b_new'))}</h2><form id="bf">
      <div class="row"><div class="field"><label>${esc(t('b_cust'))}</label><select name="customer_id"><option value="">${esc(t('b_select'))}</option>${customers.map(c => `<option value="${c.id}" ${preset.customer_id == c.id ? 'selected' : ''}>${esc(c.name)}${c.phone ? ' · ' + esc(c.phone) : ''}</option>`).join('')}</select></div>
      <div class="field"><label>${esc(t('b_type'))}</label><select name="type"><option value="hotel">${esc(t('hotel'))}</option><option value="trip">${esc(t('trip'))}</option></select></div></div>
      <div id="hot"><div class="row"><div class="field"><label>${esc(t('b_hotel'))}</label><select name="hotel">${hs.map(h => `<option value="${h.id}">${esc(loc(h, 'name'))}</option>`).join('')}</select></div>
        <div class="field"><label>${esc(t('b_room'))}</label><select name="room_type_id"></select></div></div>
        <div class="row"><div class="field"><label>${esc(t('b_in'))}</label><input type="date" name="check_in" min="${td}" value="${td}"></div><div class="field"><label>${esc(t('b_out'))}</label><input type="date" name="check_out" min="${td}" value="${new Date(Date.now() + 864e5).toISOString().slice(0, 10)}"></div>
        <div class="field"><label>${esc(t('b_meal'))}</label><select name="meal_plan">${['RO','BB','HB','FB'].map(mp=>`<option value="${mp}">${esc(t('mp_'+mp))}</option>`).join('')}</select></div></div></div>
      <div id="trp" hidden><div class="row"><div class="field"><label>${esc(t('b_trip'))}</label><select name="trip">${ts.map(x => `<option value="${x.id}">${esc(loc(x, 'title'))}</option>`).join('')}</select></div>
        <div class="field"><label>${esc(t('b_date'))}</label><select name="trip_schedule_id"></select></div></div></div>
      <div class="row"><div class="field"><label id="ql">${esc(t('b_qty_rooms'))}</label><input type="number" name="quantity" min="1" step="1" value="1"></div><div class="field"><label>${esc(t('c_coupon'))}</label><input name="coupon_code" autocomplete="off"></div></div><div class="field"><label>${esc(t('b_notes'))}</label><input name="notes"></div>
      <div class="card" style="background:#f8fafc;margin-bottom:8px"><span class="muted">${esc(t('b_quote'))}:</span> <b id="qt">-</b> <span id="qe" style="color:var(--bad);margin-inline-start:8px"></span></div>
      <div class="err-msg" id="me"></div>
      <div class="actions"><button type="button" class="btn ghost" data-close>${esc(t('cancel'))}</button><button class="btn" id="sv">${esc(t('save'))}</button></div></form>`);
    const F = $('#bf', m.bg), g = (n) => F.elements[n];
    const fillRooms = () => { const h = hs.find(x => x.id == g('hotel').value); g('room_type_id').innerHTML = h ? h.rooms.map(r => `<option value="${r.id}">${esc(loc(r, 'name'))} · ${esc(money(r.price))}</option>`).join('') : ''; };
    const fillScheds = () => { const x = ts.find(y => y.id == g('trip').value); g('trip_schedule_id').innerHTML = x ? x.schedules.filter(s => s.start_date >= td).map(s => `<option value="${s.id}">${esc(s.start_date)} · ${num(s.free)} ${esc(t('free'))} · ${esc(money(s.effective_price))}</option>`).join('') : ''; };
    const body = () => { const type = g('type').value; return type === 'hotel' ? { type, customer_id: +g('customer_id').value || null, room_type_id: +g('room_type_id').value, check_in: g('check_in').value, check_out: g('check_out').value, quantity: +g('quantity').value, coupon_code: g('coupon_code').value, notes: g('notes').value, meal_plan: g('meal_plan').value } : { type, customer_id: +g('customer_id').value || null, trip_schedule_id: +g('trip_schedule_id').value, quantity: +g('quantity').value, coupon_code: g('coupon_code').value, notes: g('notes').value }; };
    let qn = 0;
    const quote = async () => { const n = ++qn; try { const r = await api('/bookings/quote', { method: 'POST', body: body() }); if (n !== qn) return; $('#qt', m.bg).textContent = r.ok ? money(r.total) + (r.discount ? ` (−${money(r.discount)})` : '') : '-'; $('#qe', m.bg).textContent = r.ok ? '' : (errMsg({ code: r.error })); $('#sv', m.bg).disabled = !r.ok; } catch { } };
    const sync = () => { const hot = g('type').value === 'hotel'; $('#hot', m.bg).hidden = !hot; $('#trp', m.bg).hidden = hot; $('#ql', m.bg).textContent = t(hot ? 'b_qty_rooms' : 'b_qty_seats'); };
    fillRooms(); fillScheds(); sync(); quote();
    g('hotel').onchange = () => { fillRooms(); quote(); }; g('trip').onchange = () => { fillScheds(); quote(); };
    g('type').onchange = () => { sync(); quote(); };
    ['room_type_id', 'trip_schedule_id', 'check_in', 'check_out', 'quantity', 'coupon_code'].forEach(n => g(n).addEventListener('change', quote));
    F.onsubmit = async (e) => { e.preventDefault(); try { await api('/bookings', { method: 'POST', body: body() }); m.close(); toast(t('saved')); load(page); } catch (er) { $('#me', m.bg).textContent = errMsg(er); } };
  }

  async function details(id, page) {
    const b = await api('/bookings/' + id);
    const w = can('bookings', 'write'), pw = can('payments', 'write');
    const acts = [];
    if (w) {
      if (b.status === 'pending') acts.push(['confirmed', 'b_confirm', 'btn']);
      if (b.status === 'confirmed') acts.push(['pending', 'b_hold', 'btn ghost'], ['completed', 'b_complete', 'btn']);
      if (b.status === 'cancelled' || b.status === 'completed') acts.push(['pending', 'b_hold', 'btn ghost']);
      if (['pending', 'confirmed'].includes(b.status)) acts.push(['cancelled', 'b_cancel', 'btn danger']);
    }
    const chg = (b.charges || []).reduce((a, c) => a + c.amount, 0), due = b.total + chg;
    const frontDesk = w && b.type === 'hotel' && b.status === 'confirmed' && !b.checked_out_at;
    const m = modal(`<h2>${esc(t('b_details'))} · ${esc(b.ref)}</h2>
      <div class="row"><div><label>${esc(t('customer'))}</label><b>${esc(b.customer_name)}</b><div class="muted">${esc(b.customer_phone || '')} ${esc(b.customer_email || '')}</div></div><div><label>${esc(t('status'))}</label>${badge(b.status)}${b.checked_in_at && !b.checked_out_at ? ` <span class="badge checked_in">${esc(t('d_in_done'))}</span>` : ''}</div></div>
      <div class="row" style="margin-top:12px"><div><label>${esc(t('b_item'))}</label>${esc(itemOf(b))}</div><div><label>${esc(t('date'))}</label><bdi>${esc(whenOf(b))}</bdi></div><div><label>${esc(b.type === 'hotel' ? t('b_qty_rooms') : t('b_qty_seats'))}</label>${num(b.quantity)}</div>${b.type === 'hotel' ? `<div><label>${esc(t('b_meal'))}</label>${esc(t('mp_' + (b.meal_plan || 'RO')))}</div>` : ''}</div>
      <div class="row" style="margin:12px 0"><div><label>${esc(t('total'))}</label><b>${esc(money(b.total))}</b></div><div><label>${esc(t('b_charges'))}</label>${esc(money(chg))}</div><div><label>${esc(t('b_due'))}</label><b>${esc(money(due))}</b></div><div><label>${esc(t('b_paid'))}</label>${esc(money(b.paid))}</div><div><label>${esc(t('b_balance'))}</label><b>${esc(money(due - b.paid))}</b></div><div><label>${esc(t('b_source'))}</label>${esc(t('source_' + b.source))}</div></div>
      ${b.notes ? `<p class="muted">${esc(b.notes)}</p>` : ''}
      ${(b.charges || []).length || w ? `<h3 style="margin:14px 0 8px">${esc(t('b_charges'))}</h3><div class="table-wrap"><table><tbody>${(b.charges || []).map(c => `<tr><td>${esc(c.created_at.slice(0, 10))}</td><td>${esc(c.label)}</td><td>${esc(money(c.amount))}</td><td style="width:1%">${w ? `<button class="btn ghost sm" data-chg="${c.id}">${esc(t('delete'))}</button>` : ''}</td></tr>`).join('') || `<tr><td class="empty">-</td></tr>`}</tbody></table></div>
      ${w && b.status !== 'cancelled' ? `<div class="row tight" style="margin-top:8px;align-items:flex-end"><div class="field" style="flex:2;margin:0"><label>${esc(t('b_charge_label'))}</label><input id="chl" placeholder="${esc(t('b_charge_ph'))}"></div><div class="field" style="flex:1;margin:0"><label>${esc(t('b_charge_amount'))}</label><input id="cha" type="number" min="1" step="any"></div><button class="btn ghost" id="chadd">${esc(t('add'))}</button></div>` : ''}` : ''}
      <h3 style="margin:14px 0 8px">${esc(t('b_payments'))}</h3><div class="table-wrap"><table><tbody>${b.payments.map(p => `<tr><td>${esc(p.created_at.slice(0, 10))}</td><td>${esc(money(p.amount))}</td><td>${esc(t('pm_' + p.method))}</td><td>${badge(p.status)}</td></tr>`).join('') || `<tr><td class="empty">-</td></tr>`}</tbody></table></div>
      <div class="err-msg" id="me"></div>
      <div class="actions"><button class="btn ghost" data-close>${esc(t('close'))}</button>${pw && ['pending', 'confirmed', 'completed'].includes(b.status) ? `<button class="btn ghost" id="pay">${esc(t('b_pay'))}</button>` : ''}<button class="btn ghost" id="inv">${esc(t('b_invoice'))}</button>${frontDesk && !b.checked_in_at ? `<button class="btn gold" id="ckin">${esc(t('b_checkin'))}</button>` : ''}${frontDesk && b.checked_in_at ? `<button class="btn gold" id="ckout">${esc(t('b_checkout'))}</button>` : ''}${acts.map(a => `<button class="${a[2]}" data-st="${a[0]}">${esc(t(a[1]))}</button>`).join('')}</div>`);
    const reload = async () => { m.close(); toast(t('saved')); load(page); };
    const ckin = $('#ckin', m.bg); if (ckin) ckin.onclick = async () => { try { await api(`/bookings/${id}/checkin`, { method: 'POST' }); reload(); } catch (e) { $('#me', m.bg).textContent = errMsg(e); } };
    const ckout = $('#ckout', m.bg); if (ckout) ckout.onclick = async () => { try { await api(`/bookings/${id}/checkout`, { method: 'POST' }); reload(); } catch (e) { $('#me', m.bg).textContent = errMsg(e); } };
    const chadd = $('#chadd', m.bg); if (chadd) chadd.onclick = async () => { try { await api(`/bookings/${id}/charges`, { method: 'POST', body: { label: $('#chl', m.bg).value, amount: +$('#cha', m.bg).value } }); reload(); } catch (e) { $('#me', m.bg).textContent = errMsg(e); } };
    $$('[data-chg]', m.bg).forEach(btn => btn.onclick = async () => { try { await api(`/bookings/${id}/charges/${btn.dataset.chg}`, { method: 'DELETE' }); reload(); } catch (e) { $('#me', m.bg).textContent = errMsg(e); } });
    $$('[data-st]', m.bg).forEach(btn => btn.onclick = async () => {
      if (btn.dataset.st === 'cancelled' && !(await confirmBox(t('confirm_cancel_b')))) return;
      try { await api(`/bookings/${id}/status`, { method: 'PATCH', body: { status: btn.dataset.st } }); reload(); } catch (e) { $('#me', m.bg).textContent = errMsg(e); }
    });
    const pay = $('#pay', m.bg); if (pay) pay.onclick = () => { m.close(); window.payModal && window.payModal(b, () => load(page)); };
    $('#inv', m.bg).onclick = () => window.open('/api/bookings/' + id + '/invoice?lang=' + document.documentElement.lang, '_blank');
  }
  Object.assign(I18N.en, { more: 'Show more', b_meal: 'Meal plan', mp_RO: 'Room only', mp_BB: 'Bed & breakfast', mp_HB: 'Half board', mp_FB: 'Full board', b_charges: 'Extra charges', b_due: 'Total due', b_payments: 'Payments', b_charge_label: 'Service', b_charge_amount: 'Amount', b_charge_ph: 'Restaurant, laundry, transfer…', err_invalid_state: 'Not allowed in the current state', err_invalid_charge: 'Check the service and amount' }); Object.assign(I18N.ar, { more: 'عرض المزيد', b_meal: 'خطة الوجبات', mp_RO: 'إقامة فقط', mp_BB: 'إقامة وإفطار', mp_HB: 'نصف إقامة', mp_FB: 'إقامة كاملة', b_charges: 'رسوم إضافية', b_due: 'الإجمالي المستحق', b_payments: 'المدفوعات', b_charge_label: 'الخدمة', b_charge_amount: 'المبلغ', b_charge_ph: 'مطعم، غسيل، انتقالات…', err_invalid_state: 'غير مسموح في الحالة الحالية', err_invalid_charge: 'راجع الخدمة والمبلغ' });
  Object.assign(I18N.en, { pm_cash: 'Cash', pm_card: 'Card', pm_transfer: 'Bank transfer', pm_online: 'Online' });
  Object.assign(I18N.ar, { pm_cash: 'نقدي', pm_card: 'بطاقة', pm_transfer: 'تحويل بنكي', pm_online: 'أونلاين' });
  window.newBooking = newBooking;
  window.PAGES.bookings = { render: async (el) => { f = { status: '', type: '', q: '' }; shown = 25; await load(el); } };
})();
