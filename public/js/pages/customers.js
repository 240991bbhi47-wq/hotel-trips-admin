'use strict';
Object.assign(I18N.en, { c_add: 'Add customer', c_edit: 'Edit customer', c_phone: 'Phone', c_nat: 'Nationality', c_idnum: 'ID / passport no.', c_vip: 'VIP guest', c_notes: 'Notes', c_count: 'Bookings', c_spent: 'Total spent', c_search: 'Search name, email or phone…', c_none: 'No customers found', c_none_sub: 'Add a customer or search another name.', c_history: 'Booking history', c_book: 'New booking', confirm_del_cust: 'Delete this customer?', err_name_required: 'Name is required', err_invalid_email: 'Invalid email address' });
Object.assign(I18N.ar, { c_add: 'إضافة عميل', c_edit: 'تعديل عميل', c_phone: 'الهاتف', c_nat: 'الجنسية', c_idnum: 'رقم البطاقة / الجواز', c_vip: 'عميل VIP', c_notes: 'ملاحظات', c_count: 'الحجوزات', c_spent: 'إجمالي الإنفاق', c_search: 'ابحث بالاسم أو الإيميل أو الهاتف…', c_none: 'لا يوجد عملاء', c_none_sub: 'أضف عميل أو ابحث باسم تاني.', c_history: 'سجل الحجوزات', c_book: 'حجز جديد', confirm_del_cust: 'حذف هذا العميل؟', err_name_required: 'الاسم مطلوب', err_invalid_email: 'بريد إلكتروني غير صحيح' });
(() => {
  const CF = [{ k: 'name', label: 'name', req: true }, { k: 'phone', label: 'c_phone' }, { k: 'email', label: 'email', type: 'email' }, { k: 'nationality', label: 'c_nat' }, { k: 'id_number', label: 'c_idnum' }, { k: 'vip', label: 'c_vip', type: 'checkbox', def: 0 }, { k: 'notes', label: 'c_notes', type: 'textarea', full: true }];
  let rows = [], q = '';
  const load = async (el) => { rows = await api('/customers' + (q ? '?q=' + encodeURIComponent(q) : '')); draw(el); };
  function draw(el) {
    const w = can('customers', 'write');
    el.innerHTML = `<div class="toolbar"><input class="grow" id="q" placeholder="${esc(t('c_search'))}" value="${esc(q)}">${w ? `<button class="btn" id="add">+ ${esc(t('c_add'))}</button>` : ''}</div>
    <div class="card"><div class="table-wrap"><table><thead><tr><th>${esc(t('name'))}</th><th>${esc(t('c_phone'))}</th><th>${esc(t('email'))}</th><th>${esc(t('c_count'))}</th><th>${esc(t('c_spent'))}</th></tr></thead><tbody>
    ${rows.map(c => `<tr data-id="${c.id}" style="cursor:pointer"><td><b>${esc(c.name)}</b>${c.vip ? ` <span class="badge vip">VIP</span>` : ''}</td><td dir="ltr" style="text-align:start">${esc(c.phone || '')}</td><td>${esc(c.email || '')}</td><td>${num(c.bookings_count)}</td><td>${esc(money(c.spent))}</td></tr>`).join('') || `<tr><td colspan="5">${emptyState('customers', t('c_none'), t('c_none_sub'))}</td></tr>`}</tbody></table></div></div>`;
    let h; $('#q', el).oninput = (e) => { clearTimeout(h); h = setTimeout(() => { q = e.target.value; load(el).then(() => { const n = $('#q', el); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 250); };
    if (w) $('#add', el).onclick = () => formModal(t('c_add'), CF, {}, async (v) => { await api('/customers', { method: 'POST', body: v }); toast(t('saved')); load(el); });
    $$('tr[data-id]', el).forEach(tr => tr.onclick = () => view(+tr.dataset.id, el));
  }
  async function view(id, page) {
    const c = await api('/customers/' + id), w = can('customers', 'write');
    const m = modal(`<h2>${esc(c.name)}${c.vip ? ` <span class="badge vip">VIP ★</span>` : ''}</h2><div class="row"><div><label>${esc(t('c_phone'))}</label><span dir="ltr">${esc(c.phone || '-')}</span></div><div><label>${esc(t('email'))}</label>${esc(c.email || '-')}</div><div><label>${esc(t('c_nat'))}</label>${esc(c.nationality || '-')}</div><div><label>${esc(t('c_idnum'))}</label>${esc(c.id_number || '-')}</div><div><label>${esc(t('c_spent'))}</label><b>${esc(money(c.spent))}</b></div></div>
      ${c.notes ? `<p class="muted">${esc(c.notes)}</p>` : ''}<h3 style="margin-top:16px">${esc(t('c_history'))}</h3><div class="table-wrap"><table><tbody>
      ${c.history.map(b => `<tr><td>${esc(b.ref)}</td><td>${esc(t(b.type))}</td><td>${esc(b.type === 'hotel' ? b.check_in : b.trip_date)}</td><td>${badge(b.status)}</td><td>${esc(money(b.total))}</td></tr>`).join('') || `<tr><td class="empty">${esc(t('b_none'))}</td></tr>`}</tbody></table></div>
      <div class="actions"><button class="btn ghost" data-close>${esc(t('close'))}</button>${w ? `<button class="btn ghost" id="de">${esc(t('delete'))}</button><button class="btn ghost" id="ed">${esc(t('edit'))}</button><button class="btn" id="bk">${esc(t('c_book'))}</button>` : ''}</div>`);
    if (!w) return;
    $('#ed', m.bg).onclick = () => { m.close(); formModal(t('c_edit'), CF, c, async (v) => { await api('/customers/' + id, { method: 'PUT', body: v }); toast(t('saved')); load(page); }); };
    $('#bk', m.bg).onclick = () => { m.close(); window.newBooking(page, { customer_id: id }); };
    $('#de', m.bg).onclick = async () => { if (await confirmBox(t('confirm_del_cust'))) { try { await api('/customers/' + id, { method: 'DELETE' }); m.close(); toast(t('deleted')); load(page); } catch (e) { toast(errMsg(e), true); } } };
  }
  window.PAGES.customers = { render: async (el) => { q = ''; await load(el); } };
})();
