'use strict';
// ---------- i18n ----------
window.I18N = { en: {}, ar: {} };
let lang = localStorage.getItem('lang') || 'ar';
const t = (k, vars) => { let s = (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k; if (vars) for (const v in vars) s = s.replace('{' + v + '}', vars[v]); return s; };
const setLang = (l) => { lang = l; localStorage.setItem('lang', l); applyLang(); };
const applyLang = () => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; };
applyLang();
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

Object.assign(I18N.en, { cancel: 'Cancel', save: 'Save', confirm_yes: 'Yes, continue', login: 'Sign in', email: 'Email', password: 'Password', logout: 'Sign out', loading: 'Loading…', err_invalid_credentials: 'Wrong email or password', err_forbidden: 'You do not have permission', err_not_found: 'Not found', err_server_error: 'Server error',
  st_pending: 'Pending', st_confirmed: 'Confirmed', st_cancelled: 'Cancelled', st_completed: 'Completed', st_paid: 'Paid', st_refunded: 'Refunded', actions: 'Actions', edit: 'Edit', delete: 'Delete', add: 'Add', search: 'Search', all: 'All', name: 'Name', status: 'Status', date: 'Date', total: 'Total' });
Object.assign(I18N.ar, { cancel: 'إلغاء', save: 'حفظ', confirm_yes: 'نعم، متابعة', login: 'تسجيل الدخول', email: 'البريد الإلكتروني', password: 'كلمة المرور', logout: 'تسجيل الخروج', loading: 'جاري التحميل…', err_invalid_credentials: 'البريد أو كلمة المرور غير صحيحة', err_forbidden: 'ليس لديك صلاحية', err_not_found: 'غير موجود', err_server_error: 'خطأ في الخادم',
  st_pending: 'قيد الانتظار', st_confirmed: 'مؤكد', st_cancelled: 'ملغي', st_completed: 'مكتمل', st_paid: 'مدفوع', st_refunded: 'مسترد', actions: 'إجراءات', edit: 'تعديل', delete: 'حذف', add: 'إضافة', search: 'بحث', all: 'الكل', name: 'الاسم', status: 'الحالة', date: 'التاريخ', total: 'الإجمالي' });
