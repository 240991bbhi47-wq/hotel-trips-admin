'use strict';
window.PAGES = window.PAGES || {};
Object.assign(I18N.en, { d_no_arr_sub: 'Nothing scheduled to arrive today.', d_no_dep_sub: 'No guests are checking out today.', d_revenue: 'Total revenue', d_revenue_sub: 'Paid minus refunds', d_active: 'Active bookings', d_active_sub: '{p} pending · {c} confirmed', d_cancelled: 'Cancelled bookings', d_total: 'All bookings', d_occ: 'Hotel occupancy today', d_rooms: '{o} of {t} rooms', d_top: 'Most requested trips', d_seats: 'seats', d_rev_chart: 'Revenue, last 6 months', d_status: 'Bookings by status', d_recent: 'Latest bookings', d_none: 'No data yet', ref: 'Ref', customer: 'Customer', type: 'Type', hotel: 'Hotel', trip: 'Trip',
  d_adr: 'Avg. daily rate (ADR)', d_adr_sub: 'Last 30 days', d_revpar: 'RevPAR', d_revpar_sub: 'Revenue per available room', d_occrate: 'Occupancy rate', d_occrate_sub: 'Last 30 days · {n} room-nights',
  d_arrivals: 'Arrivals today', d_departures: 'Departures today', d_no_arr: 'No arrivals today', d_no_dep: 'No departures today', d_in_done: 'Checked in', d_rooms_qty: '{n} rooms', b_checkin: 'Check in', b_checkout: 'Check out',
  d_mytasks: 'My tasks', d_mytasks_sub: '{o} open · {l} late', d_no_tasks: 'Nothing assigned to you', d_no_tasks_sub: 'Tasks assigned to you show up here.', d_all_tasks: 'All tasks', d_greet: 'Hello {n}' });
Object.assign(I18N.ar, { d_no_arr_sub: 'لا يوجد وصول مسجّل اليوم.', d_no_dep_sub: 'لا يوجد مغادرة مسجّلة اليوم.', d_revenue: 'إجمالي الإيرادات', d_revenue_sub: 'المدفوع بعد خصم المسترد', d_active: 'الحجوزات النشطة', d_active_sub: '{p} قيد الانتظار · {c} مؤكد', d_cancelled: 'الحجوزات الملغاة', d_total: 'كل الحجوزات', d_occ: 'نسبة الإشغال في الفنادق اليوم', d_rooms: '{o} من {t} غرفة', d_top: 'الرحلات الأكثر طلباً', d_seats: 'مقعد', d_rev_chart: 'الإيرادات آخر 6 شهور', d_status: 'الحجوزات حسب الحالة', d_recent: 'أحدث الحجوزات', d_none: 'لا توجد بيانات', ref: 'المرجع', customer: 'العميل', type: 'النوع', hotel: 'فندق', trip: 'رحلة',
  d_adr: 'متوسط سعر الليلة (ADR)', d_adr_sub: 'آخر 30 يوم', d_revpar: 'الإيراد لكل غرفة (RevPAR)', d_revpar_sub: 'الإيراد لكل غرفة متاحة', d_occrate: 'نسبة الإشغال', d_occrate_sub: 'آخر 30 يوم · {n} ليلة محجوزة',
  d_arrivals: 'وصول اليوم', d_departures: 'مغادرة اليوم', d_no_arr: 'لا يوجد وصول اليوم', d_no_dep: 'لا يوجد مغادرة اليوم', d_in_done: 'تم التسكين', d_rooms_qty: '{n} غرف', b_checkin: 'تسكين', b_checkout: 'مغادرة',
  d_mytasks: 'مهامي', d_mytasks_sub: '{o} مفتوحة · {l} متأخرة', d_no_tasks: 'لا يوجد مهام مسندة إليك', d_no_tasks_sub: 'أي مهمة تُسند إليك هتظهر هنا.', d_all_tasks: 'كل المهام', d_greet: 'أهلاً {n}' });

let charts = [];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
// animated counter: counts a numeric element up from 0
function countUp(el, target, fmt) {
  if (!el) return;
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
    const fin = d.finance !== false && can('payments', 'read');
    const bk = can('bookings', 'read');
    const TINTS = { money: ['var(--primary-soft)', 'var(--primary)'], bookings: ['#e3edff', '#1d4ed8'], cancelled: ['#fde8e8', '#b91c1c'], total: ['#efe9fd', '#6d28d9'], tag: ['var(--accent-soft)', '#8a6d10'], chart: ['#e0f2fe', '#0369a1'], bed: ['#fdeede', '#c2410c'], tasks: ['var(--primary-soft)', 'var(--primary-d)'] };
    const kpi = (icon, tint, l, id, s, spark) => `<div class="card kpi rise" style="--tint:${TINTS[tint][0]};--tone:${TINTS[tint][1]}"><div class="chip">${ic(icon)}</div><div><div class="label">${esc(t(l))}</div><div class="value tnum" id="${id}">-</div><div class="sub">${s || ''}</div>${spark || ''}</div></div>`;
    const revSpark = fin ? sparkline(d.revenueByMonth.map(m => m.revenue), '#0d7d74') : '';
    const occSpark = bk ? sparkline(d.occupancy.map(h => h.rate), '#c2410c') : '';
    const bkSpark = bk ? sparkline([d.bookings.cancelled, d.bookings.pending, d.bookings.confirmed, d.bookings.completed, d.bookings.total], '#1d4ed8') : '';
    const fd = (b, arr) => `<div class="it"><div class="who"><b>${esc(b.customer)}</b><span>${esc(loc({ name: b.hotel_name, name_ar: b.hotel_name_ar }, 'name'))} · ${esc(loc({ name: b.room_name, name_ar: b.room_name_ar }, 'name'))}</span></div>
      <span class="pill">${esc(t('d_rooms_qty', { n: num(b.quantity) }))}</span>${arr && b.checked_in_at ? `<span class="badge checked_in">${esc(t('d_in_done'))}</span>` : badge(b.status)}</div>`;

    const kpis = [
      fin ? kpi('money', 'money', 'd_revenue', 'k1', esc(t('d_revenue_sub')), revSpark) : '',
      bk ? kpi('bookings', 'bookings', 'd_active', 'k2', esc(t('d_active_sub', { p: num(d.bookings.pending), c: num(d.bookings.confirmed) })), bkSpark) : '',
      bk ? kpi('cancelled', 'cancelled', 'd_cancelled', 'k3') : '',
      bk ? kpi('total', 'total', 'd_total', 'k4') : '',
      fin ? kpi('tag', 'tag', 'd_adr', 'k5', esc(t('d_adr_sub'))) : '',
      fin ? kpi('chart', 'chart', 'd_revpar', 'k6', esc(t('d_revpar_sub'))) : '',
      bk ? kpi('bed', 'bed', 'd_occrate', 'k7', esc(t('d_occrate_sub', { n: num(d.kpis.roomNights) })), occSpark) : '',
      !bk ? kpi('tasks', 'tasks', 'd_mytasks', 'k8', esc(t('d_mytasks_sub', { o: num(d.myTaskCounts.open), l: num(d.myTaskCounts.overdue) }))) : '',
      !bk ? kpi('bell', 'cancelled', 'tk_overdue', 'k9', esc(t('d_mytasks_sub', { o: num(d.myTaskCounts.open), l: num(d.myTaskCounts.overdue) }))) : '',
      !bk ? kpi('reviews', 'total', 'tk_done', 'k10') : '',
    ].join('');

    // my work: the tasks assigned to the signed-in user
    const taskCard = `<div class="card rise"><h3>${ic('tasks')} ${esc(t('d_mytasks'))} <a href="#/tasks" class="muted" style="font-size:12.5px;font-weight:600;margin-inline-start:auto">${esc(t('d_all_tasks'))} ›</a></h3>
      <div class="list-mini">${(d.myTasks || []).map(x => `<div class="it"><span class="dot" style="background:${x.priority === 'urgent' ? 'var(--bad)' : x.priority === 'high' ? 'var(--warn)' : 'var(--info)'};width:9px;height:9px;border-radius:50%"></span>
        <div class="who"><b>${esc(x.title)}</b><span>${esc(t('cat_' + x.category))}${x.due_date ? ' · ' + esc(x.due_date) : ''}</span></div>
        <span class="badge ${x.status === 'in_progress' ? 'checked_in' : 'pending'}">${esc(t('tsk_' + x.status))}</span></div>`).join('') || emptyState('tasks', t('d_no_tasks'), t('d_no_tasks_sub'))}</div></div>`;

    el.innerHTML = `<div class="grid kpis">${kpis}</div>
      <div class="grid two">${taskCard}
      ${bk ? `<div class="card rise"><h3>${ic('inarr')} ${esc(t('d_arrivals'))}</h3><div class="list-mini">${d.arrivals.map(b => fd(b, true)).join('') || emptyState('inarr', t('d_no_arr'), t('d_no_arr_sub'))}</div></div>
      <div class="card rise"><h3>${ic('outdep')} ${esc(t('d_departures'))}</h3><div class="list-mini">${d.departures.map(b => fd(b, false)).join('') || emptyState('outdep', t('d_no_dep'), t('d_no_dep_sub'))}</div></div>` : ''}</div>
      ${fin ? `<div class="grid two"><div class="card rise"><h3>${esc(t('d_rev_chart'))}</h3><div class="chart-box"><canvas id="c1"></canvas></div></div>
      <div class="card rise"><h3>${esc(t('d_status'))}</h3><div class="chart-box"><canvas id="c2"></canvas></div></div></div>` : ''}
      ${bk ? `<div class="grid two"><div class="card rise"><h3>${esc(t('d_occ'))}</h3>${d.occupancy.length ? d.occupancy.map(h => `<div class="occ"><div class="name"><span>${esc(loc(h, 'name'))}</span><span class="muted">${esc(t('d_rooms', { o: num(h.occupied), t: num(h.total) }))}</span></div>
        <div class="bar ${h.rate >= 100 ? 'full' : h.rate >= 80 ? 'hot' : ''}"><i style="width:0" data-w="${Math.min(100, h.rate)}"></i></div><b>${num(h.rate)}%</b></div>`).join('') : `<div class="empty">${esc(t('d_none'))}</div>`}</div>
      <div class="card rise"><h3>${esc(t('d_top'))}</h3><div class="chart-box"><canvas id="c3"></canvas></div></div></div>
      <div class="card rise"><h3>${esc(t('d_recent'))}</h3><div class="table-wrap"><table><thead><tr><th>${esc(t('ref'))}</th><th>${esc(t('customer'))}</th><th>${esc(t('type'))}</th><th>${esc(t('status'))}</th><th>${esc(t('total'))}</th></tr></thead><tbody>
      ${d.recent.map(b => `<tr><td>${esc(b.ref)}</td><td>${esc(b.customer)}</td><td>${esc(t(b.type))}</td><td>${badge(b.status)}</td><td>${esc(money(b.total))}</td></tr>`).join('') || `<tr><td colspan="5" class="empty">${esc(t('d_none'))}</td></tr>`}</tbody></table></div></div>` : ''}`;

    if (fin) {
      countUp($('#k1'), d.revenue, money);
      countUp($('#k5'), d.kpis.adr, money);
      countUp($('#k6'), d.kpis.revpar, money);
    }
    if (bk) {
      countUp($('#k2'), d.bookings.active, num);
      countUp($('#k3'), d.bookings.cancelled, num);
      countUp($('#k4'), d.bookings.total, num);
      countUp($('#k7'), d.kpis.occRate * 100, v => num(Math.round(v)) + '%');
      setTimeout(() => $$('.bar>i[data-w]', el).forEach(i => i.style.width = i.dataset.w + '%'), 60);
    }
    countUp($('#k8'), d.myTaskCounts.open, num);
    countUp($('#k9'), d.myTaskCounts.overdue, num);
    countUp($('#k10'), d.myTaskCounts.done, num);
    const color = ['#0d7d74', '#16a34a', '#d97706', '#dc2626', '#7c3aed'];
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily; Chart.defaults.animation = RM ? false : { duration: 750, easing: 'easeOutQuart' };
    if (fin) {
      const c1 = $('#c1'), g1 = c1.getContext('2d').createLinearGradient(0, 0, 0, 260);
      g1.addColorStop(0, 'rgba(13,125,116,.38)'); g1.addColorStop(1, 'rgba(13,125,116,0)');
      charts.push(new Chart(c1, { type: 'line', data: { labels: d.revenueByMonth.map(m => m.month), datasets: [{ label: t('d_revenue'), data: d.revenueByMonth.map(m => m.revenue), borderColor: color[0], backgroundColor: g1, fill: true, tension: .4, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: '#fff', pointBorderColor: color[0], pointBorderWidth: 2.5 }] }, options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { backgroundColor: '#0a1c30', padding: 10, cornerRadius: 10 } }, scales: { x: { grid: { display: false } }, y: { grid: { color: 'rgba(148,163,184,.18)' }, border: { display: false } } } } }));
      charts.push(new Chart($('#c2'), { type: 'doughnut', data: { labels: ['pending', 'confirmed', 'completed', 'cancelled'].map(s => t('st_' + s)), datasets: [{ data: [d.bookings.pending, d.bookings.confirmed, d.bookings.completed, d.bookings.cancelled], backgroundColor: ['#f59e0b', '#16a34a', '#0d7d74', '#dc2626'], borderWidth: 2, borderColor: getComputedStyle(document.body).getPropertyValue('--card') }] }, options: { maintainAspectRatio: false, cutout: '68%', plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14 } } } } }));
    }
    if (bk) charts.push(new Chart($('#c3'), { type: 'bar', data: { labels: d.topTrips.map(x => loc(x, 'title')), datasets: [{ label: t('d_seats'), data: d.topTrips.map(x => x.seats), backgroundColor: color[0], borderRadius: 7 }] }, options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } } } }));
  },
};
