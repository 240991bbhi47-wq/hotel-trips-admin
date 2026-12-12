// Excel exports + printable invoice / report pages (browser "Save as PDF")
const r = require('express').Router();
const ExcelJS = require('exceljs');
const db = require('../db');
const { need, can } = require('../auth');
const { SELECT } = require('./bookings');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeCell = (v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : v);

async function sendXlsx(res, name, columns, rows) {
  const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet(name, { views: [{ rightToLeft: false, state: 'frozen', ySplit: 1 }] });
  ws.columns = columns.map(c => ({ header: c[1], key: c[0], width: c[2] || 18 }));
  ws.getRow(1).font = { bold: true };
  rows.forEach(x => ws.addRow(Object.fromEntries(columns.map(c => [c[0], safeCell(x[c[0]])]))));
  res.set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').set('Content-Disposition', `attachment; filename="${name}.xlsx"`);
  await wb.xlsx.write(res); res.end();
}
r.get('/export/bookings.xlsx', need('bookings', 'read'), async (req, res) => {
  const rows = db.all(`${SELECT} ORDER BY b.id DESC`).map(b => ({ ...b, item: b.type === 'hotel' ? `${b.hotel_name} - ${b.room_name}` : b.trip_title, dates: b.type === 'hotel' ? `${b.check_in} to ${b.check_out}` : b.trip_date }));
  await sendXlsx(res, 'bookings', [['ref', 'Ref', 16], ['customer_name', 'Customer', 22], ['customer_phone', 'Phone'], ['type', 'Type', 8], ['item', 'Item', 36], ['dates', 'Dates', 24], ['quantity', 'Qty', 6], ['total', 'Total', 12], ['paid', 'Paid', 12], ['status', 'Status', 12], ['source', 'Source', 10], ['created_at', 'Created', 20]], rows);
});
r.get('/export/customers.xlsx', need('customers', 'read'), async (req, res) => {
  await sendXlsx(res, 'customers', [['name', 'Name', 24], ['phone', 'Phone'], ['email', 'Email', 28], ['nationality', 'Nationality'], ['created_at', 'Created', 20]], db.all('SELECT * FROM customers ORDER BY id'));
});
r.get('/export/payments.xlsx', need('payments', 'read'), async (req, res) => {
  await sendXlsx(res, 'payments', [['id', 'ID', 6], ['ref', 'Booking', 16], ['customer', 'Customer', 22], ['amount', 'Amount', 12], ['method', 'Method', 10], ['status', 'Status', 10], ['created_at', 'Date', 20]],
    db.all(`SELECT p.*, b.ref, c.name customer FROM payments p JOIN bookings b ON b.id=p.booking_id JOIN customers c ON c.id=b.customer_id ORDER BY p.id DESC`));
});

const T = {
  en: { dir: 'ltr', invoice: 'Invoice', ref: 'Booking ref', date: 'Date', cust: 'Customer', item: 'Item', when: 'Dates', qty: 'Qty', price: 'Amount', sub: 'Subtotal', disc: 'Discount', total: 'Total', paid: 'Paid', bal: 'Balance due', print: 'Print / Save as PDF', status: 'Status', st: { pending: 'Pending', confirmed: 'Confirmed', cancelled: 'Cancelled', completed: 'Completed' }, hotel: 'Hotel stay', trip: 'Tour' },
  ar: { dir: 'rtl', invoice: 'فاتورة', ref: 'رقم الحجز', date: 'التاريخ', cust: 'العميل', item: 'البند', when: 'المواعيد', qty: 'الكمية', price: 'المبلغ', sub: 'الإجمالي قبل الخصم', disc: 'الخصم', total: 'الإجمالي', paid: 'المدفوع', bal: 'المتبقي', print: 'طباعة / حفظ PDF', status: 'الحالة', st: { pending: 'قيد الانتظار', confirmed: 'مؤكد', cancelled: 'ملغي', completed: 'مكتمل' }, hotel: 'إقامة فندقية', trip: 'رحلة' },
};
const CUR = () => process.env.CURRENCY || 'EGP';
// shared invoice page: used by the staff API and by the customer account area
function invoiceHtml(b, lang) {
  const L = T[lang === 'en' ? 'en' : 'ar'], ar = L.dir === 'rtl';
  const fmt = (n) => new Intl.NumberFormat(ar ? 'ar-EG' : 'en-US', { style: 'currency', currency: CUR() }).format(n || 0);
  const item = b.type === 'hotel' ? `${ar && b.hotel_name_ar ? b.hotel_name_ar : b.hotel_name} - ${ar && b.room_name_ar ? b.room_name_ar : b.room_name}` : (ar && b.trip_title_ar ? b.trip_title_ar : b.trip_title);
  const brandName = process.env.COMPANY_NAME || 'وادي النيل';
  const brandAr = /[\u0600-\u06FF]/.test(brandName);
  const brandStyle = `font-family:${brandAr ? "'Amiri','Traditional Arabic',Georgia" : "Georgia,'Times New Roman'"},serif;font-weight:${brandAr ? 400 : 500};font-size:${brandAr ? 19 : 17}px;color:#14191b;`
    + (brandAr ? 'line-height:1.4' : 'letter-spacing:.2em;text-transform:uppercase');
  const when = b.type === 'hotel' ? `${b.check_in} → ${b.check_out}` : b.trip_date;
  const subtotal = b.subtotal ?? b.total, discount = b.discount || 0;
  return `<!doctype html><html lang="${ar ? 'ar' : 'en'}" dir="${L.dir}"><head><meta charset="utf-8"><title>${L.invoice} ${esc(b.ref)}</title>
<style>@font-face{font-family:'Amiri';src:url('/fonts/Amiri-Regular.ttf') format('truetype');font-weight:400;font-display:swap}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;max-width:760px;margin:30px auto;padding:0 20px;color:#1e2a3b}h1{margin:0}.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #123027;padding-bottom:12px}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{padding:10px;border-bottom:1px solid #e3e8f0;text-align:start}th{background:#f4f6fb}.tot td{border:0;padding:4px 10px}.tot td:first-child{text-align:end;color:#6b7a90}.big td{font-weight:700;font-size:18px}button{background:#123027;color:#fff;border:0;padding:10px 18px;border-radius:8px;cursor:pointer;font-size:15px}@media print{button{display:none}body{margin:0}}</style></head><body>
<div class="top"><div style="text-align:start"><span style="display:inline-flex;align-items:center;gap:9px"><svg width="22" height="22" viewBox="0 0 128 128" aria-hidden="true"><rect x="9.5" y="9.5" width="109" height="109" fill="none" stroke="#14191b" stroke-opacity=".55" stroke-width="1.7"/><path d="M40.7037037037037 37.0 86.55555555555554 82.33333333333333 87.37037037037037 91.0 41.51851851851852 45.74074074074074ZM41.0 84.70370370370371V89.96296296296296H34.851851851851855V89.22222222222221Q34.851851851851855 89.22222222222221 35.51851851851852 89.22222222222221Q36.18518518518518 89.22222222222221 36.25925925925926 89.22222222222221Q38.111111111111114 89.22222222222221 39.44444444444444 87.88888888888889Q40.77777777777778 86.55555555555556 40.77777777777778 84.70370370370371ZM49.0 84.70370370370371Q49.0 86.55555555555556 50.33333333333333 87.88888888888889Q51.666666666666664 89.22222222222221 53.51851851851852 89.22222222222221Q53.592592592592595 89.22222222222221 54.25925925925926 89.22222222222221Q54.925925925925924 89.22222222222221 54.925925925925924 89.22222222222221V89.96296296296296H48.77777777777778V84.70370370370371ZM40.7037037037037 37.0 48.925925925925924 45.96296296296296 49.0 89.96296296296296H40.77777777777778V46.25925925925926Q40.77777777777778 42.25925925925926 40.37037037037037 39.62962962962963Q39.96296296296296 37.0 39.96296296296296 37.0ZM87.22222222222223 38.111111111111114V81.51851851851852Q87.22222222222223 84.18518518518519 87.44444444444444 86.33333333333334Q87.66666666666666 88.48148148148148 87.85185185185185 89.74074074074073Q88.03703703703704 91.0 88.03703703703704 91.0H87.37037037037037L79.14814814814815 81.74074074074073V38.111111111111114ZM93.14814814814815 38.111111111111114V38.851851851851855Q93.14814814814815 38.851851851851855 92.48148148148148 38.851851851851855Q91.81481481481481 38.851851851851855 91.81481481481481 38.851851851851855Q89.96296296296296 38.851851851851855 88.62962962962962 40.14814814814815Q87.29629629629629 41.44444444444444 87.22222222222223 43.370370370370374H87.0V38.111111111111114ZM73.14814814814815 38.111111111111114H79.29629629629629V43.370370370370374H79.14814814814815Q79.07407407407408 41.44444444444444 77.77777777777777 40.14814814814815Q76.48148148148148 38.851851851851855 74.55555555555554 38.851851851851855Q74.55555555555554 38.851851851851855 73.88888888888889 38.851851851851855Q73.22222222222223 38.851851851851855 73.14814814814815 38.851851851851855Z" fill="#14191b"/></svg><b style="${brandStyle}">${esc(brandName)}</b></span><div>${esc(L.status)}: ${esc(L.st[b.status])}</div></div><div style="text-align:end"><h1>${L.invoice}</h1><div>${L.ref}: <b>${esc(b.ref)}</b></div><div>${L.date}: ${esc(b.created_at.slice(0, 10))}</div></div></div>
<p><b>${L.cust}:</b> ${esc(b.customer_name)}<br>${esc(b.customer_phone || '')} ${esc(b.customer_email || '')}</p>
<table><thead><tr><th>${L.item}</th><th>${L.when}</th><th>${L.qty}</th><th>${L.price}</th></tr></thead><tbody><tr><td>${esc(L[b.type])}: ${esc(item)}</td><td dir="ltr" style="text-align:start">${esc(when)}</td><td>${b.quantity}</td><td>${fmt(subtotal)}</td></tr></tbody></table>
<table class="tot">${discount ? `<tr><td>${L.sub}</td><td>${fmt(subtotal)}</td></tr><tr><td>${L.disc}${b.coupon_code ? ' (' + esc(b.coupon_code) + ')' : ''}</td><td>- ${fmt(discount)}</td></tr>` : ''}<tr class="big"><td>${L.total}</td><td>${fmt(b.total)}</td></tr><tr><td>${L.paid}</td><td>${fmt(b.paid)}</td></tr><tr class="big"><td>${L.bal}</td><td>${fmt(b.total - b.paid)}</td></tr></table>
<button id="p">${L.print}</button><script src="/js/print.js"></script></body></html>`;
}
r.get('/bookings/:id/invoice', need('bookings', 'read'), (req, res) => {
  const b = db.get(`${SELECT} WHERE b.id=?`, req.params.id);
  if (!b) return res.status(404).send('Not found');
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'").type('html').send(invoiceHtml(b, req.query.lang));
});
module.exports = r;
module.exports.invoiceHtml = invoiceHtml;
