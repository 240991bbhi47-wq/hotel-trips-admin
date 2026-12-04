'use strict';
Object.assign(I18N.en, { t_add: 'Add trip package', t_edit: 'Edit trip', t_title: 'Title (English)', t_title_ar: 'Title (Arabic)', t_dest: 'Destination', t_days: 'Duration (days)', t_price: 'Price per person', t_cap: 'Default seats', t_desc: 'Description (English)', t_desc_ar: 'Description (Arabic)', t_none: 'No trips yet', t_sched: 'Dates', t_manage: 'Dates & seats', s_add: 'Add date', s_date: 'Start date', s_cap: 'Seats', s_price: 'Price override (optional)', s_booked: 'Booked', s_free: 'Free', s_none: 'No dates yet', confirm_del_trip: 'Delete this trip and all its dates?', confirm_del_sched: 'Delete this date?', t_search: 'Search trips…', days: 'days', next_date: 'Next', seats_left: 'seats left', sold_out: 'Sold out' });
Object.assign(I18N.ar, { t_add: 'إضافة باقة رحلة', t_edit: 'تعديل الرحلة', t_title: 'العنوان (إنجليزي)', t_title_ar: 'العنوان (عربي)', t_dest: 'الوجهة', t_days: 'المدة (أيام)', t_price: 'السعر للفرد', t_cap: 'عدد المقاعد الافتراضي', t_desc: 'الوصف (إنجليزي)', t_desc_ar: 'الوصف (عربي)', t_none: 'لا توجد رحلات بعد', t_sched: 'المواعيد', t_manage: 'المواعيد والمقاعد', s_add: 'إضافة موعد', s_date: 'تاريخ البداية', s_cap: 'المقاعد', s_price: 'سعر مختلف (اختياري)', s_booked: 'المحجوز', s_free: 'المتاح', s_none: 'لا توجد مواعيد', confirm_del_trip: 'حذف الرحلة وكل مواعيدها؟', confirm_del_sched: 'حذف هذا الموعد؟', t_search: 'ابحث عن رحلة…', days: 'أيام', next_date: 'القادم', seats_left: 'مقعد متاح', sold_out: 'اكتمل العدد' });
(() => {
  const TF = [
    { k: 'title', label: 't_title', req: true }, { k: 'title_ar', label: 't_title_ar' },
    { k: 'destination', label: 't_dest', req: true }, { k: 'duration_days', label: 't_days', type: 'number', min: 1, step: 1, def: 1, req: true },
    { k: 'price', label: 't_price', type: 'number', min: 0, step: '0.01', req: true }, { k: 'capacity', label: 't_cap', type: 'number', min: 0, step: 1, req: true },
    { k: 'image', label: 'h_img', type: 'image', full: true },
    { k: 'description', label: 't_desc', type: 'textarea', full: true }, { k: 'description_ar', label: 't_desc_ar', type: 'textarea', full: true },
    { k: 'active', label: 'h_active', type: 'checkbox', def: 1 },
  ];
  const SF = [{ k: 'start_date', label: 's_date', type: 'date', req: true }, { k: 'capacity', label: 's_cap', type: 'number', min: 0, step: 1, req: true }, { k: 'price', label: 's_price', type: 'number', min: 0, step: '0.01' }];
  let trips = [], q = '';
  const bg = (u) => safeUrl(u) ? `style="background-image:url('${esc(safeUrl(u))}')"` : '';
  const load = async (el) => { trips = await api('/trips'); draw(el); };
  function draw(el) {
    const rw = can('trips', 'write'), td = today();
    const list = trips.filter(x => !q || [x.title, x.title_ar, x.destination].join(' ').toLowerCase().includes(q.toLowerCase()));
    el.innerHTML = `<div class="toolbar"><input class="grow" id="q" placeholder="${esc(t('t_search'))}" value="${esc(q)}">${rw ? `<button class="btn" id="add">+ ${esc(t('t_add'))}</button>` : ''}</div>
    <div class="grid hotel-cards">${list.map(x => {
      const up = x.schedules.filter(s => s.start_date >= td); const nx = up[0];
      return `<div class="card" data-id="${x.id}"><div class="thumb" ${bg(x.image)}></div>
      <div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(loc(x, 'title'))}</b><span>${esc(money(x.price))}</span></div>
      <div class="muted">${esc(x.destination)} · ${num(x.duration_days)} ${esc(t('days'))} ${x.active ? '' : `· <span class="badge cancelled">${esc(t('inactive'))}</span>`}</div>
      <div style="margin:10px 0;font-size:13px">${nx ? `${esc(t('next_date'))}: <b>${esc(nx.start_date)}</b> · ${nx.free ? `${num(nx.free)} ${esc(t('seats_left'))}` : `<span class="badge cancelled">${esc(t('sold_out'))}</span>`}` : `<span class="muted">${esc(t('s_none'))}</span>`}<br><span class="muted">${esc(t('t_sched'))}: ${num(up.length)}</span></div>
      ${rw ? `<div class="row tight"><button class="btn sm" data-a="sched">${esc(t('t_manage'))}</button><button class="btn ghost sm" data-a="edit">${esc(t('edit'))}</button><button class="btn ghost sm" data-a="del">${esc(t('delete'))}</button></div>` : ''}</div>`;
    }).join('') || `<div class="empty">${esc(t('t_none'))}</div>`}</div>`;
    $('#q', el).oninput = (e) => { q = e.target.value; const p = e.target.selectionStart; draw(el); const n = $('#q', el); n.focus(); n.setSelectionRange(p, p); };
    if (!rw) return;
    $('#add', el).onclick = () => formModal(t('t_add'), TF, {}, async (v) => { await api('/trips', { method: 'POST', body: v }); toast(t('saved')); load(el); });
    $$('[data-a]', el).forEach(b => b.onclick = async () => {
      const x = trips.find(y => y.id == b.closest('[data-id]').dataset.id);
      if (b.dataset.a === 'edit') formModal(t('t_edit'), TF, x, async (v) => { await api('/trips/' + x.id, { method: 'PUT', body: v }); toast(t('saved')); load(el); });
      if (b.dataset.a === 'sched') schedModal(x.id, el);
      if (b.dataset.a === 'del' && await confirmBox(t('confirm_del_trip'))) { try { await api('/trips/' + x.id, { method: 'DELETE' }); toast(t('deleted')); load(el); } catch (e) { toast(errMsg(e), true); } }
    });
  }
  function schedModal(id, page) {
    const m = modal('<div id="sm"></div>');
    const paint = async () => {
      const x = await api('/trips/' + id), box = $('#sm', m.bg);
      box.innerHTML = `<h2>${esc(t('t_sched'))}: ${esc(loc(x, 'title'))}</h2><div class="table-wrap"><table><thead><tr><th>${esc(t('s_date'))}</th><th>${esc(t('s_cap'))}</th><th>${esc(t('s_booked'))}</th><th>${esc(t('s_free'))}</th><th>${esc(t('t_price'))}</th><th></th></tr></thead><tbody>
      ${x.schedules.map(s => `<tr data-s="${s.id}"><td>${esc(s.start_date)}</td><td>${num(s.capacity)}</td><td>${num(s.booked)}</td><td>${num(s.free)}</td><td>${esc(money(s.effective_price))}</td><td style="white-space:nowrap"><button class="btn ghost sm" data-e>${esc(t('edit'))}</button> <button class="btn ghost sm" data-d>${esc(t('delete'))}</button></td></tr>`).join('') || `<tr><td colspan="6" class="empty">${esc(t('s_none'))}</td></tr>`}</tbody></table></div>
      <div class="actions"><button class="btn ghost" data-close>${esc(t('close'))}</button><button class="btn" id="sa">+ ${esc(t('s_add'))}</button></div>`;
      $$('[data-close]', box).forEach(b => b.onclick = () => { m.close(); load(page); });
      $('#sa', box).onclick = () => formModal(t('s_add'), SF, { capacity: x.capacity }, async (v) => { await api(`/trips/${id}/schedules`, { method: 'POST', body: v }); paint(); });
      $$('tr[data-s]', box).forEach(tr => {
        const s = x.schedules.find(y => y.id == tr.dataset.s);
        $('[data-e]', tr).onclick = () => formModal(t('edit'), SF, s, async (v) => { await api(`/trips/${id}/schedules/${s.id}`, { method: 'PUT', body: v }); paint(); });
        $('[data-d]', tr).onclick = async () => { if (await confirmBox(t('confirm_del_sched'))) { try { await api(`/trips/${id}/schedules/${s.id}`, { method: 'DELETE' }); paint(); } catch (e) { toast(errMsg(e), true); } } };
      });
    };
    paint();
  }
  window.PAGES.trips = { render: async (el) => { q = ''; await load(el); } };
})();
