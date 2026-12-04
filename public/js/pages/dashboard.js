'use strict';
window.PAGES = window.PAGES || {};
Object.assign(I18N.en, { d_revenue: 'Total revenue', d_revenue_sub: 'Paid minus refunds', d_active: 'Active bookings', d_active_sub: '{p} pending · {c} confirmed', d_cancelled: 'Cancelled bookings', d_total: 'All bookings', d_occ: 'Hotel occupancy today', d_rooms: '{o} of {t} rooms', d_top: 'Most requested trips', d_seats: 'seats', d_rev_chart: 'Revenue, last 6 months', d_status: 'Bookings by status', d_recent: 'Latest bookings', d_none: 'No data yet', ref: 'Ref', customer: 'Customer', type: 'Type', hotel: 'Hotel', trip: 'Trip' });
Object.assign(I18N.ar, { d_revenue: 'إجمالي الإيرادات', d_revenue_sub: 'المدفوع بعد خصم المسترد', d_active: 'الحجوزات النشطة', d_active_sub: '{p} قيد الانتظار · {c} مؤكد', d_cancelled: 'الحجوزات الملغاة', d_total: 'كل الحجوزات', d_occ: 'نسبة الإشغال في الفنادق اليوم', d_rooms: '{o} من {t} غرفة', d_top: 'الرحلات الأكثر طلباً', d_seats: 'مقعد', d_rev_chart: 'الإيرادات آخر 6 شهور', d_status: 'الحجوزات حسب الحالة', d_recent: 'أحدث الحجوزات', d_none: 'لا توجد بيانات', ref: 'المرجع', customer: 'العميل', type: 'النوع', hotel: 'فندق', trip: 'رحلة' });

let charts = [];
window.PAGES.dashboard = {
  async render(el) {
    const d = await api('/dashboard');
    charts.forEach(c => c.destroy()); charts = [];
    const kpi = (l, v, s) => `<div class="card kpi"><div class="label">${esc(t(l))}</div><div class="value">${v}</div><div class="sub">${s || ''}</div></div>`;
    el.innerHTML = `<div class="grid kpis">
      ${kpi('d_revenue', esc(money(d.revenue)), esc(t('d_revenue_sub')))}
      ${kpi('d_active', num(d.bookings.active), esc(t('d_active_sub', { p: num(d.bookings.pending), c: num(d.bookings.confirmed) })))}
      ${kpi('d_cancelled', num(d.bookings.cancelled))}
      ${kpi('d_total', num(d.bookings.total))}</div>
    <div class="grid two"><div class="card"><h3>${esc(t('d_rev_chart'))}</h3><div class="chart-box"><canvas id="c1"></canvas></div></div>
      <div class="card"><h3>${esc(t('d_status'))}</h3><div class="chart-box"><canvas id="c2"></canvas></div></div></div>
    <div class="grid two"><div class="card"><h3>${esc(t('d_occ'))}</h3>${d.occupancy.length ? d.occupancy.map(h => `<div class="occ"><div class="name"><span>${esc(loc(h, 'name'))}</span><span class="muted">${esc(t('d_rooms', { o: num(h.occupied), t: num(h.total) }))}</span></div>
        <div class="bar ${h.rate >= 100 ? 'full' : h.rate >= 80 ? 'hot' : ''}"><i style="width:${Math.min(100, h.rate)}%"></i></div><b>${num(h.rate)}%</b></div>`).join('') : `<div class="empty">${esc(t('d_none'))}</div>`}</div>
      <div class="card"><h3>${esc(t('d_top'))}</h3><div class="chart-box"><canvas id="c3"></canvas></div></div></div>
    <div class="card"><h3>${esc(t('d_recent'))}</h3><div class="table-wrap"><table><thead><tr><th>${esc(t('ref'))}</th><th>${esc(t('customer'))}</th><th>${esc(t('type'))}</th><th>${esc(t('status'))}</th><th>${esc(t('total'))}</th></tr></thead><tbody>
      ${d.recent.map(b => `<tr><td>${esc(b.ref)}</td><td>${esc(b.customer)}</td><td>${esc(t(b.type))}</td><td>${badge(b.status)}</td><td>${esc(money(b.total))}</td></tr>`).join('') || `<tr><td colspan="5" class="empty">${esc(t('d_none'))}</td></tr>`}</tbody></table></div></div>`;
    const color = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed'];
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily; Chart.defaults.animation = false;
    charts.push(new Chart($('#c1'), { type: 'line', data: { labels: d.revenueByMonth.map(m => m.month), datasets: [{ label: t('d_revenue'), data: d.revenueByMonth.map(m => m.revenue), borderColor: color[0], backgroundColor: 'rgba(37,99,235,.12)', fill: true, tension: .3 }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } } } }));
    charts.push(new Chart($('#c2'), { type: 'doughnut', data: { labels: ['pending', 'confirmed', 'completed', 'cancelled'].map(s => t('st_' + s)), datasets: [{ data: [d.bookings.pending, d.bookings.confirmed, d.bookings.completed, d.bookings.cancelled], backgroundColor: ['#f59e0b', '#16a34a', '#2563eb', '#dc2626'] }] }, options: { maintainAspectRatio: false } }));
    charts.push(new Chart($('#c3'), { type: 'bar', data: { labels: d.topTrips.map(x => loc(x, 'title')), datasets: [{ label: t('d_seats'), data: d.topTrips.map(x => x.seats), backgroundColor: color[0], borderRadius: 6 }] }, options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } } } }));
  },
};
