'use strict';
window.PAGES = window.PAGES || {};
Object.assign(I18N.en, { d_revenue: 'Total revenue', d_revenue_sub: 'Paid minus refunds', d_active: 'Active bookings', d_active_sub: '{p} pending · {c} confirmed', d_cancelled: 'Cancelled bookings', d_total: 'All bookings', d_occ: 'Hotel occupancy today', d_rooms: '{o} of {t} rooms', d_top: 'Most requested trips', d_seats: 'seats', d_rev_chart: 'Revenue, last 6 months', d_status: 'Bookings by status', d_recent: 'Latest bookings', d_none: 'No data yet', ref: 'Ref', customer: 'Customer', type: 'Type', hotel: 'Hotel', trip: 'Trip',
  d_adr: 'Avg. daily rate (ADR)', d_adr_sub: 'Last 30 days', d_revpar: 'RevPAR', d_revpar_sub: 'Revenue per available room', d_occrate: 'Occupancy rate', d_occrate_sub: 'Last 30 days · {n} room-nights',
  d_arrivals: 'Arrivals today', d_departures: 'Departures today', d_no_arr: 'No arrivals today', d_no_dep: 'No departures today', d_in_done: 'Checked in', d_rooms_qty: '{n} rooms', b_checkin: 'Check in', b_checkout: 'Check out' });
Object.assign(I18N.ar, { d_revenue: 'إجمالي الإيرادات', d_revenue_sub: 'المدفوع بعد خصم المسترد', d_active: 'الحجوزات النشطة', d_active_sub: '{p} قيد الانتظار · {c} مؤكد', d_cancelled: 'الحجوزات الملغاة', d_total: 'كل الحجوزات', d_occ: 'نسبة الإشغال في الفنادق اليوم', d_rooms: '{o} من {t} غرفة', d_top: 'الرحلات الأكثر طلباً', d_seats: 'مقعد', d_rev_chart: 'الإيرادات آخر 6 شهور', d_status: 'الحجوزات حسب الحالة', d_recent: 'أحدث الحجوزات', d_none: 'لا توجد بيانات', ref: 'المرجع', customer: 'العميل', type: 'النوع', hotel: 'فندق', trip: 'رحلة',
  d_adr: 'متوسط سعر الليلة (ADR)', d_adr_sub: 'آخر 30 يوم', d_revpar: 'الإيراد لكل غرفة (RevPAR)', d_revpar_sub: 'الإيراد لكل غرفة متاحة', d_occrate: 'نسبة الإشغال', d_occrate_sub: 'آخر 30 يوم · {n} ليلة محجوزة',
  d_arrivals: 'وصول اليوم', d_departures: 'مغادرة اليوم', d_no_arr: 'لا يوجد وصول اليوم', d_no_dep: 'لا يوجد مغادرة اليوم', d_in_done: 'تم التسكين', d_rooms_qty: '{n} غرف', b_checkin: 'تسكين', b_checkout: 'مغادرة' });

let charts = [];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
// animated counter: counts a numeric element up from 0
function countUp(el, target, fmt) {
  if (RM || !isFinite(target)) { el.textContent = fmt(target); return; }
  const t0 = performance.now(), dur = 850;
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(target * e);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
window.countUp = countUp;

window.PAGES.dashboard = {
  async render(el) {
    const d = await api('/dashboard');
    charts.forEach(c => c.destroy()); charts = [];
    const TINTS = { money: ['var(--primary-soft)', 'var(--primary)'], bookings: ['#e3edff', '#1d4ed8'], cancelled: ['#fde8e8', '#b91c1c'], total: ['#efe9fd', '#6d28d9'], tag: ['var(--accent-soft)', '#8a6d10'], chart: ['#e0f2fe', '#0369a1'], bed: ['#fdeede', '#c2410c'] };
    const kpi = (icon, tint, l, id, s) => `<div class="card kpi rise" style="--tint:${TINTS[tint][0]};--tone:${TINTS[tint][1]}"><div class="chip">${ic(icon)}</div><div><div class="label">${esc(t(l))}</div><div class="value" id="${id}">-</div><div class="sub">${s || ''}</div></div></div>`;
    const fd = (b, arr) => `<div class="it"><div class="who"><b>${esc(b.customer)}</b><span>${esc(loc({ name: b.hotel_name, name_ar: b.hotel_name_ar }, 'name'))} · ${esc(loc({ name: b.room_name, name_ar: b.room_name_ar }, 'name'))}</span></div>
      <span class="pill">${esc(t('d_rooms_qty', { n: num(b.quantity) }))}</span>${arr && b.checked_in_at ? `<span class="badge checked_in">${esc(t('d_in_done'))}</span>` : badge(b.status)}</div>`;
    el.innerHTML = `<div class="grid kpis">
      ${kpi('money', 'money', 'd_revenue', 'k1', esc(t('d_revenue_sub')))}
      ${kpi('bookings', 'bookings', 'd_active', 'k2', esc(t('d_active_sub', { p: num(d.bookings.pending), c: num(d.bookings.confirmed) })))}
      ${kpi('cancelled', 'cancelled', 'd_cancelled', 'k3')}
      ${kpi('total', 'total', 'd_total', 'k4')}
      ${kpi('tag', 'tag', 'd_adr', 'k5', esc(t('d_adr_sub')))}
      ${kpi('chart', 'chart', 'd_revpar', 'k6', esc(t('d_revpar_sub')))}
      ${kpi('bed', 'bed', 'd_occrate', 'k7', esc(t('d_occrate_sub', { n: num(d.kpis.roomNights) })))}</div>
    <div class="grid two"><div class="card rise"><h3>${ic('inarr')} ${esc(t('d_arrivals'))}</h3><div class="list-mini">${d.arrivals.map(b => fd(b, true)).join('') || `<div class="empty">${esc(t('d_no_arr'))}</div>`}</div></div>
      <div class="card rise"><h3>${ic('outdep')} ${esc(t('d_departures'))}</h3><div class="list-mini">${d.departures.map(b => fd(b, false)).join('') || `<div class="empty">${esc(t('d_no_dep'))}</div>`}</div></div></div>
    <div class="grid two"><div class="card rise"><h3>${esc(t('d_rev_chart'))}</h3><div class="chart-box"><canvas id="c1"></canvas></div></div>
      <div class="card rise"><h3>${esc(t('d_status'))}</h3><div class="chart-box"><canvas id="c2"></canvas></div></div></div>
    <div class="grid two"><div class="card rise"><h3>${esc(t('d_occ'))}</h3>${d.occupancy.length ? d.occupancy.map(h => `<div class="occ"><div class="name"><span>${esc(loc(h, 'name'))}</span><span class="muted">${esc(t('d_rooms', { o: num(h.occupied), t: num(h.total) }))}</span></div>
        <div class="bar ${h.rate >= 100 ? 'full' : h.rate >= 80 ? 'hot' : ''}"><i style="width:0" data-w="${Math.min(100, h.rate)}"></i></div><b>${num(h.rate)}%</b></div>`).join('') : `<div class="empty">${esc(t('d_none'))}</div>`}</div>
      <div class="card rise"><h3>${esc(t('d_top'))}</h3><div class="chart-box"><canvas id="c3"></canvas></div></div></div>
    <div class="card rise"><h3>${esc(t('d_recent'))}</h3><div class="table-wrap"><table><thead><tr><th>${esc(t('ref'))}</th><th>${esc(t('customer'))}</th><th>${esc(t('type'))}</th><th>${esc(t('status'))}</th><th>${esc(t('total'))}</th></tr></thead><tbody>
      ${d.recent.map(b => `<tr><td>${esc(b.ref)}</td><td>${esc(b.customer)}</td><td>${esc(t(b.type))}</td><td>${badge(b.status)}</td><td>${esc(money(b.total))}</td></tr>`).join('') || `<tr><td colspan="5" class="empty">${esc(t('d_none'))}</td></tr>`}</tbody></table></div></div>`;
    countUp($('#k1'), d.revenue, money);
    countUp($('#k2'), d.bookings.active, num);
    countUp($('#k3'), d.bookings.cancelled, num);
    countUp($('#k4'), d.bookings.total, num);
    countUp($('#k5'), d.kpis.adr, money);
    countUp($('#k6'), d.kpis.revpar, money);
    countUp($('#k7'), d.kpis.occRate * 100, v => num(Math.round(v)) + '%');
    setTimeout(() => $$('.bar>i[data-w]', el).forEach(i => i.style.width = i.dataset.w + '%'), 60);
    const color = ['#0d7d74', '#16a34a', '#d97706', '#dc2626', '#7c3aed'];
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily; Chart.defaults.animation = RM ? false : { duration: 750, easing: 'easeOutQuart' };
    charts.push(new Chart($('#c1'), { type: 'line', data: { labels: d.revenueByMonth.map(m => m.month), datasets: [{ label: t('d_revenue'), data: d.revenueByMonth.map(m => m.revenue), borderColor: color[0], backgroundColor: 'rgba(13,125,116,.13)', fill: true, tension: .35, pointRadius: 3.5, pointBackgroundColor: color[0] }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } } } }));
    charts.push(new Chart($('#c2'), { type: 'doughnut', data: { labels: ['pending', 'confirmed', 'completed', 'cancelled'].map(s => t('st_' + s)), datasets: [{ data: [d.bookings.pending, d.bookings.confirmed, d.bookings.completed, d.bookings.cancelled], backgroundColor: ['#f59e0b', '#16a34a', '#0d7d74', '#dc2626'], borderWidth: 2, borderColor: getComputedStyle(document.body).getPropertyValue('--card') }] }, options: { maintainAspectRatio: false, cutout: '62%' } }));
    charts.push(new Chart($('#c3'), { type: 'bar', data: { labels: d.topTrips.map(x => loc(x, 'title')), datasets: [{ label: t('d_seats'), data: d.topTrips.map(x => x.seats), backgroundColor: color[0], borderRadius: 7 }] }, options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } } } }));
  },
};
