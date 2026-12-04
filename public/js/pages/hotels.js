'use strict';
Object.assign(I18N.en, { h_add: 'Add hotel', h_edit: 'Edit hotel', h_name: 'Name (English)', h_name_ar: 'Name (Arabic)', h_city: 'City', h_country: 'Country', h_address: 'Address', h_stars: 'Stars', h_desc: 'Description (English)', h_desc_ar: 'Description (Arabic)', h_amen: 'Amenities (comma separated)', h_img: 'Image', h_active: 'Active (visible to customers)', h_rooms: 'Room types', h_manage: 'Rooms', h_none: 'No hotels yet', h_none_sub: 'Add your first hotel to start taking bookings.', r_add: 'Add room type', r_name: 'Room type', r_name_ar: 'Room type (Arabic)', r_cap: 'Guests', r_price: 'Price / night', r_total: 'Total rooms', r_avail: 'Free tonight', r_desc: 'Specs / description', r_img: 'Room image', r_none: 'No room types', per_night: '/ night', free: 'free', confirm_del_hotel: 'Delete this hotel and all its room types?', confirm_del_room: 'Delete this room type?', inactive: 'Inactive', saved: 'Saved', deleted: 'Deleted', h_search: 'Search hotels…', close: 'Close' });
Object.assign(I18N.ar, { h_add: 'إضافة فندق', h_edit: 'تعديل فندق', h_name: 'الاسم (إنجليزي)', h_name_ar: 'الاسم (عربي)', h_city: 'المدينة', h_country: 'الدولة', h_address: 'العنوان', h_stars: 'النجوم', h_desc: 'الوصف (إنجليزي)', h_desc_ar: 'الوصف (عربي)', h_amen: 'المرافق (مفصولة بفاصلة)', h_img: 'الصورة', h_active: 'مفعّل (ظاهر للعملاء)', h_rooms: 'أنواع الغرف', h_manage: 'الغرف', h_none: 'لا توجد فنادق بعد', h_none_sub: 'أضف أول فندق عشان تبدأ الحجوزات.', r_add: 'إضافة نوع غرفة', r_name: 'نوع الغرفة', r_name_ar: 'نوع الغرفة (عربي)', r_cap: 'عدد الأفراد', r_price: 'السعر / الليلة', r_total: 'إجمالي الغرف', r_avail: 'متاح الليلة', r_desc: 'المواصفات / الوصف', r_img: 'صورة الغرفة', r_none: 'لا توجد أنواع غرف', per_night: '/ ليلة', free: 'متاح', confirm_del_hotel: 'حذف هذا الفندق وكل أنواع غرفه؟', confirm_del_room: 'حذف نوع الغرفة؟', inactive: 'غير مفعّل', saved: 'تم الحفظ', deleted: 'تم الحذف', h_search: 'ابحث عن فندق…', close: 'إغلاق' });

const HF = [
  { k: 'name', label: 'h_name', req: true }, { k: 'name_ar', label: 'h_name_ar' },
  { k: 'city', label: 'h_city', req: true }, { k: 'country', label: 'h_country', def: 'Egypt' },
  { k: 'stars', label: 'h_stars', type: 'select', opts: [5, 4, 3, 2, 1].map(n => [n, stars(n)]), def: 4 }, { k: 'address', label: 'h_address' },
  { k: 'amenities', label: 'h_amen', full: true }, { k: 'image', label: 'h_img', type: 'image', full: true },
  { k: 'description', label: 'h_desc', type: 'textarea', full: true }, { k: 'description_ar', label: 'h_desc_ar', type: 'textarea', full: true },
  { k: 'active', label: 'h_active', type: 'checkbox', def: 1 },
];
const RF = [
  { k: 'name', label: 'r_name', req: true }, { k: 'name_ar', label: 'r_name_ar' },
  { k: 'price', label: 'r_price', type: 'number', req: true, min: 0, step: '0.01' }, { k: 'total_rooms', label: 'r_total', type: 'number', req: true, min: 0, step: 1 },
  { k: 'capacity', label: 'r_cap', type: 'number', min: 1, step: 1, def: 2 }, { k: 'image', label: 'r_img', type: 'image' },
  { k: 'description', label: 'r_desc', type: 'textarea', full: true },
];
let hotels = [], q = '';
const bg = (u) => safeUrl(u) ? `style="background-image:url('${esc(safeUrl(u))}')"` : '';

async function load(el) {
  hotels = await api('/hotels'); draw(el);
}
function draw(el) {
  const rw = can('hotels', 'write'), fw = rw || can('bookings', 'write');
  const list = hotels.filter(h => !q || [h.name, h.name_ar, h.city].join(' ').toLowerCase().includes(q.toLowerCase()));
  el.innerHTML = `<div class="toolbar"><input class="grow" id="q" placeholder="${esc(t('h_search'))}" value="${esc(q)}">${rw ? `<button class="btn" id="add">+ ${esc(t('h_add'))}</button>` : ''}</div>
  <div class="grid hotel-cards">${list.map(h => `<div class="card" data-id="${h.id}"><div class="thumb" ${bg(h.image)}></div>
    <div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(loc(h, 'name'))}</b><span style="color:#d97706;white-space:nowrap">${stars(h.stars)}</span></div>
    <div class="muted">${esc(h.city)}, ${esc(h.country)} ${h.active ? '' : `· <span class="badge cancelled">${esc(t('inactive'))}</span>`}</div>
    <div style="margin:10px 0">${h.rooms.map(r => `<div style="display:flex;justify-content:space-between;font-size:13px;padding:3px 0"><span>${esc(loc(r, 'name'))}</span><span>${esc(money(r.price))} · <b>${num(r.available_now)}</b>/${num(r.total_rooms)} ${esc(t('free'))}</span></div>`).join('') || `<div class="muted">${esc(t('r_none'))}</div>`}</div>
    ${fw ? `<div class="row tight"><button class="btn sm" data-a="rooms">${esc(t('h_manage'))}</button>${rw ? `<button class="btn ghost sm" data-a="edit">${esc(t('edit'))}</button><button class="btn ghost sm" data-a="del">${esc(t('delete'))}</button>` : ''}</div>` : ''}</div>`).join('') || emptyState('hotels', t('h_none'), t('h_none_sub'))}</div>`;
  $('#q', el).oninput = (e) => { q = e.target.value; const pos = e.target.selectionStart; draw(el); const n = $('#q', el); n.focus(); n.setSelectionRange(pos, pos); };
  if (fw) {
    $('#add', el).onclick = () => formModal(t('h_add'), HF, {}, async (v) => { await api('/hotels', { method: 'POST', body: v }); toast(t('saved')); load(el); });
    $$('[data-a]', el).forEach(b => b.onclick = async () => {
      const h = hotels.find(x => x.id == b.closest('[data-id]').dataset.id);
      if (b.dataset.a === 'edit') formModal(t('h_edit'), HF, h, async (v) => { await api('/hotels/' + h.id, { method: 'PUT', body: v }); toast(t('saved')); load(el); });
      if (b.dataset.a === 'rooms') roomsModal(h.id, el);
      if (b.dataset.a === 'del' && await confirmBox(t('confirm_del_hotel'))) { try { await api('/hotels/' + h.id, { method: 'DELETE' }); toast(t('deleted')); load(el); } catch (e) { toast(errMsg(e), true); } }
    });
  }
}
function roomsModal(hid, page) {
  const m = modal('<div id="rm"></div>');
  const paint = async () => {
    const h = await api('/hotels/' + hid); const box = $('#rm', m.bg);
    box.innerHTML = `<h2>${esc(t('h_rooms'))}: ${esc(loc(h, 'name'))}</h2><div class="table-wrap"><table><thead><tr><th>${esc(t('r_name'))}</th><th>${esc(t('r_cap'))}</th><th>${esc(t('r_price'))}</th><th>${esc(t('r_total'))}</th><th>${esc(t('r_avail'))}</th><th></th></tr></thead><tbody>
      ${h.rooms.map(r => `<tr data-r="${r.id}"><td>${esc(loc(r, 'name'))}</td><td>${num(r.capacity)}</td><td>${esc(money(r.price))}</td><td>${num(r.total_rooms)}</td><td>${num(r.available_now)}</td><td><span class="badge ${esc(r.hk_status || 'clean')}">${esc(t('hk_' + (r.hk_status || 'clean')))}</span></td><td style="white-space:nowrap"><button class="btn ghost sm" data-hk>${esc(t('hk_title'))}</button> ${can('hotels','write') ? `<button class="btn ghost sm" data-e>${esc(t('edit'))}</button> <button class="btn ghost sm" data-d>${esc(t('delete'))}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="7" class="empty">${esc(t('r_none'))}</td></tr>`}</tbody></table></div>
      <div class="actions"><button class="btn ghost" data-close>${esc(t('close'))}</button><button class="btn" id="ra">+ ${esc(t('r_add'))}</button></div>`;
    $$('[data-close]', box).forEach(b => b.onclick = () => { m.close(); load(page); });
    $('#ra', box).onclick = () => formModal(t('r_add'), RF, {}, async (v) => { await api(`/hotels/${hid}/rooms`, { method: 'POST', body: v }); paint(); });
    $$('tr[data-r]', box).forEach(tr => {
      const r = h.rooms.find(x => x.id == tr.dataset.r);
      $('[data-hk]', tr).onclick = () => {
        const hm = modal(`<h2>${esc(t('hk_title'))}: ${esc(loc(r, 'name'))}</h2><div class="hk">${['clean', 'dirty', 'maintenance'].map(s => `<button class="chip-btn" data-s="${s}" style="color:${s === 'clean' ? '#166534' : s === 'dirty' ? '#9a3412' : '#991b1b'}"><span>${esc(t('hk_' + s))}</span></button>`).join('')}</div><div class="actions"><button class="btn ghost" data-close>${esc(t('close'))}</button></div>`, (bg2, close2) => {
          $$('[data-s]', bg2).forEach(cb => cb.onclick = async () => { await api(`/hotels/${hid}/rooms/${r.id}/hk`, { method: 'PATCH', body: { hk_status: cb.dataset.s } }); close2(); toast(t('saved')); paint(); });
        });
      };
      const eb=$('[data-e]', tr); if (eb) eb.onclick = () => formModal(t('edit'), RF, r, async (v) => { await api(`/hotels/${hid}/rooms/${r.id}`, { method: 'PUT', body: v }); paint(); });
      const db=$('[data-d]', tr); if (db) db.onclick = async () => { if (await confirmBox(t('confirm_del_room'))) { try { await api(`/hotels/${hid}/rooms/${r.id}`, { method: 'DELETE' }); paint(); } catch (e) { toast(errMsg(e), true); } } };
    });
  };
  paint();
}
Object.assign(I18N.en, { hk_title: 'Housekeeping', hk_clean: 'Clean', hk_dirty: 'Needs cleaning', hk_maintenance: 'Maintenance', err_invalid_hk: 'Invalid status' });
Object.assign(I18N.ar, { hk_title: 'التدبير المنزلي', hk_clean: 'نظيفة', hk_dirty: 'تحتاج تنظيف', hk_maintenance: 'صيانة', err_invalid_hk: 'حالة غير صحيحة' });
window.PAGES.hotels = { render: async (el) => { q = ''; await load(el); } };
