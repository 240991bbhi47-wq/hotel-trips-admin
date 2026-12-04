'use strict';
// ---------- i18n ----------
window.I18N = { en: {}, ar: {} };
let lang = localStorage.getItem('lang') || 'ar';
const t = (k, vars) => { let s = (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k; if (vars) for (const v in vars) s = s.replace('{' + v + '}', vars[v]); return s; };
const setLang = (l) => { lang = l; localStorage.setItem('lang', l); applyLang(); };
const applyLang = () => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; };
applyLang();
document.documentElement.dataset.theme = localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
// pick the Arabic/English column from a record
const loc = (o, f) => (lang === 'ar' && o[f + '_ar']) ? o[f + '_ar'] : o[f];
const money = (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { style: 'currency', currency: window.CURRENCY || 'USD', maximumFractionDigits: 0 }).format(n || 0);
const num = (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(n || 0);

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const safeUrl = (u) => /^(https?:\/\/|\/uploads\/)/.test(u || '') ? u : '';
function toast(msg, err) { const el = $('#toast'); el.textContent = msg; el.className = 'toast' + (err ? ' err' : ''); el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 3000); }
async function api(path, opts = {}) {
  const o = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
  if (opts.body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(opts.body); }
  const r = await fetch('/api' + path, o);
  if (r.status === 401 && !path.startsWith('/auth/login')) { window.ME = null; window.dispatchEvent(new Event('unauth')); throw new Error('unauthenticated'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || 'error'); e.code = d.error; throw e; }
  return d;
}
const errMsg = (e) => I18N[lang]['err_' + e.code] ? t('err_' + e.code) : (e.code || e.message);
const can = (res, act) => window.ME && (window.ME.perms === '*' || (window.ME.perms[res] || []).includes(act));
function modal(html, onMount) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" role="dialog">${html}</div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.addEventListener('mousedown', e => { if (e.target === bg) close(); });
  $$('[data-close]', bg).forEach(b => b.addEventListener('click', close));
  if (onMount) onMount(bg, close);
  return { bg, close };
}
function confirmBox(msg) { return new Promise(res => { const m = modal(`<p>${esc(msg)}</p><div class="actions"><button class="btn ghost" data-close>${esc(t('cancel'))}</button><button class="btn danger" id="ok">${esc(t('confirm_yes'))}</button></div>`, (bg, close) => { $('#ok', bg).onclick = () => { close(); res(true); }; $$('[data-close]', bg).forEach(b => b.addEventListener('click', () => res(false))); }); }); }
const badge = (s) => `<span class="badge ${esc(s)}">${esc(t('st_' + s))}</span>`;
// shared empty state: icon key, title, optional hint
const emptyState = (icon, title, sub) => `<div class="empty-state"><div class="ec">${window.ic ? ic(icon) : ''}</div><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`;
window.emptyState = emptyState;
// tiny inline sparkline for KPI cards
function sparkline(values, color = 'var(--primary)') {
  const v = (values || []).filter(n => isFinite(n));
  if (v.length < 2) return '';
  const min = Math.min(...v), max = Math.max(...v), span = max - min || 1, w = 100, h = 30;
  const pts = v.map((n, i) => [i * w / (v.length - 1), h - ((n - min) / span) * (h - 4) - 2]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = d + ` L${w} ${h} L0 ${h} Z`;
  const id = 'sp' + Math.random().toString(36).slice(2, 7);
  return `<div class="spark"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
}
window.sparkline = sparkline;

Object.assign(I18N.en, { cancel: 'Cancel', save: 'Save', confirm_yes: 'Yes, continue', login: 'Sign in', email: 'Email', password: 'Password', logout: 'Sign out', loading: 'Loading…', err_invalid_credentials: 'Wrong email or password', err_forbidden: 'You do not have permission', err_not_found: 'Not found', err_server_error: 'Server error',
  st_pending: 'Pending', st_confirmed: 'Confirmed', st_cancelled: 'Cancelled', st_completed: 'Completed', st_paid: 'Paid', st_refunded: 'Refunded', actions: 'Actions', edit: 'Edit', delete: 'Delete', add: 'Add', search: 'Search', all: 'All', name: 'Name', status: 'Status', date: 'Date', total: 'Total' });
Object.assign(I18N.ar, { cancel: 'إلغاء', save: 'حفظ', confirm_yes: 'نعم، متابعة', login: 'تسجيل الدخول', email: 'البريد الإلكتروني', password: 'كلمة المرور', logout: 'تسجيل الخروج', loading: 'جاري التحميل…', err_invalid_credentials: 'البريد أو كلمة المرور غير صحيحة', err_forbidden: 'ليس لديك صلاحية', err_not_found: 'غير موجود', err_server_error: 'خطأ في الخادم',
  st_pending: 'قيد الانتظار', st_confirmed: 'مؤكد', st_cancelled: 'ملغي', st_completed: 'مكتمل', st_paid: 'مدفوع', st_refunded: 'مسترد', actions: 'إجراءات', edit: 'تعديل', delete: 'حذف', add: 'إضافة', search: 'بحث', all: 'الكل', name: 'الاسم', status: 'الحالة', date: 'التاريخ', total: 'الإجمالي' });

// ---------- form helpers ----------
// field: {k, label(i18n key), type: text|number|date|select|textarea|image|checkbox, opts:[[value,label]], req, step, min, span}
function formHtml(fields, v = {}) {
  return `<div class="row">${fields.map(f => {
    const val = v[f.k] ?? f.def ?? '';
    const id = 'f_' + f.k;
    let inp;
    if (f.type === 'select') inp = `<select id="${id}" name="${f.k}">${f.opts.map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(val) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
    else if (f.type === 'textarea') inp = `<textarea id="${id}" name="${f.k}" rows="3">${esc(val)}</textarea>`;
    else if (f.type === 'checkbox') inp = `<input id="${id}" name="${f.k}" type="checkbox" style="width:auto" ${val === 1 || val === true || (val === '' && f.def !== 0) ? 'checked' : ''}>`;
    else if (f.type === 'image') inp = `<input id="${id}" name="${f.k}" type="text" value="${esc(val)}" placeholder="https://… / /uploads/…"><input type="file" accept="image/*" data-up="${id}" style="margin-top:6px">`;
    else inp = `<input id="${id}" name="${f.k}" type="${f.type || 'text'}" value="${esc(val)}" ${f.req ? 'required' : ''} ${f.step ? `step="${f.step}"` : ''} ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''}>`;
    return `<div class="field" style="${f.full ? 'flex-basis:100%' : ''}"><label for="${id}">${esc(t(f.label))}</label>${inp}</div>`;
  }).join('')}</div>`;
}
function readForm(root, fields) {
  const o = {};
  for (const f of fields) {
    const el = $('[name="' + f.k + '"]', root);
    if (!el) continue;
    o[f.k] = f.type === 'checkbox' ? (el.checked ? 1 : 0) : f.type === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value;
  }
  return o;
}
function wireUploads(root) {
  $$('input[data-up]', root).forEach(inp => inp.addEventListener('change', async () => {
    const f = inp.files[0]; if (!f) return;
    const fd = new FormData(); fd.append('file', f);
    const r = await fetch('/api/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { document.getElementById(inp.dataset.up).value = d.url; toast(t('uploaded')); } else toast(errMsg({ code: d.error }), true);
  }));
}
// modal with a form; onSubmit(values) returns a promise, modal closes on success
function formModal(title, fields, values, onSubmit, extra = '') {
  return modal(`<h2>${esc(title)}</h2><form id="mf">${formHtml(fields, values)}${extra}<div class="err-msg" id="me"></div>
    <div class="actions"><button type="button" class="btn ghost" data-close>${esc(t('cancel'))}</button><button class="btn">${esc(t('save'))}</button></div></form>`, (bg, close) => {
    wireUploads(bg);
    $('#mf', bg).onsubmit = async (e) => {
      e.preventDefault();
      try { await onSubmit(readForm(bg, fields), bg); close(); } catch (er) { $('#me', bg).textContent = errMsg(er); }
    };
  });
}
const today = () => new Date().toISOString().slice(0, 10);
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
Object.assign(I18N.en, { uploaded: 'Image uploaded', err_has_bookings: 'Cannot delete: it has bookings. Deactivate it instead.', err_name_and_city_required: 'Name and city are required', err_invalid_room: 'Check the room fields', err_invalid_trip: 'Check the trip fields', err_invalid_schedule: 'Check the schedule fields', err_invalid_file_type: 'Only JPG, PNG, WEBP or GIF images', err_no_availability: 'Not enough rooms available for those dates', err_no_seats: 'Not enough seats left', err_invalid_dates: 'Check-out must be after check-in', err_capacity_below_booked: 'Capacity is below the seats already booked' });
Object.assign(I18N.ar, { uploaded: 'تم رفع الصورة', err_has_bookings: 'لا يمكن الحذف: عليه حجوزات. عطّله بدلاً من الحذف.', err_name_and_city_required: 'الاسم والمدينة مطلوبان', err_invalid_room: 'راجع بيانات الغرفة', err_invalid_trip: 'راجع بيانات الرحلة', err_invalid_schedule: 'راجع بيانات الموعد', err_invalid_file_type: 'صور JPG أو PNG أو WEBP أو GIF فقط', err_no_availability: 'لا توجد غرف كافية في هذه التواريخ', err_no_seats: 'لا توجد مقاعد كافية', err_invalid_dates: 'تاريخ المغادرة يجب أن يكون بعد الوصول', err_capacity_below_booked: 'السعة أقل من المقاعد المحجوزة' });
