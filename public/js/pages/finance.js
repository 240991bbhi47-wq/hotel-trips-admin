'use strict';
Object.assign(I18N.en, { f_pay: 'Payments', f_rep: 'Reports', f_add: 'Record payment', f_booking: 'Booking', f_amount: 'Amount', f_method: 'Method', f_note: 'Note', f_from: 'From', f_to: 'To', f_group: 'Group by', f_month: 'Month', f_day: 'Day', f_sales: 'Net sales', f_cost: 'Estimated cost', f_profit: 'Estimated profit', f_out: 'Outstanding balances', f_cost_note: 'Cost is an estimate ({r}% of sales). Set COST_RATIO on the server to change it.', f_series: 'Sales over time', f_bytype: 'By type', f_bymethod: 'By method', f_xlsx: 'Excel', f_print: 'Print / PDF', f_none: 'No payments', f_mark_paid: 'Mark paid', f_refund: 'Refund', f_period: 'Period', f_pending: 'Pending', f_refunded: 'Refunded', f_run: 'Show', err_exceeds_total: 'Payment exceeds the booking total', err_refund_exceeds_paid: 'Refund exceeds what was paid', err_invalid_amount: 'Invalid amount', err_booking_not_found: 'Choose a booking', f_gateway: 'Payments are manual records. Gateway-ready: each payment has method, status and a reference note.' });
Object.assign(I18N.ar, { f_pay: 'المدفوعات', f_rep: 'التقارير', f_add: 'تسجيل دفعة', f_booking: 'الحجز', f_amount: 'المبلغ', f_method: 'الطريقة', f_note: 'ملاحظة', f_from: 'من', f_to: 'إلى', f_group: 'تجميع حسب', f_month: 'الشهر', f_day: 'اليوم', f_sales: 'صافي المبيعات', f_cost: 'التكلفة التقديرية', f_profit: 'الربح التقديري', f_out: 'المبالغ المتبقية', f_cost_note: 'التكلفة تقديرية ({r}% من المبيعات). غيّر COST_RATIO في الخادم لتعديلها.', f_series: 'المبيعات عبر الزمن', f_bytype: 'حسب النوع', f_bymethod: 'حسب الطريقة', f_xlsx: 'إكسل', f_print: 'طباعة / PDF', f_none: 'لا توجد مدفوعات', f_mark_paid: 'تحديد كمدفوع', f_refund: 'استرداد', f_period: 'الفترة', f_pending: 'قيد الانتظار', f_refunded: 'مسترد', f_run: 'عرض', err_exceeds_total: 'الدفعة أكبر من إجمالي الحجز', err_refund_exceeds_paid: 'الاسترداد أكبر من المدفوع', err_invalid_amount: 'مبلغ غير صحيح', err_booking_not_found: 'اختر الحجز', f_gateway: 'المدفوعات تسجّل يدوياً. جاهزة للربط ببوابة دفع: لكل دفعة طريقة وحالة وملاحظة مرجعية.' });
(() => {
  let tab = 'pay', st = '', ch = null;
  const METHODS = ['cash', 'card', 'transfer', 'online'];
  window.payModal = async (b, done) => {
    const fields = [{ k: 'amount', label: 'f_amount', type: 'number', min: 0.01, step: '0.01', req: true, def: Math.max(0, b.total - b.paid) }, { k: 'method', label: 'f_method', type: 'select', opts: METHODS.map(m => [m, t('pm_' + m)]) },
      { k: 'status', label: 'status', type: 'select', opts: ['paid', 'pending', 'refunded'].map(s => [s, t('st_' + s)]) }, { k: 'note', label: 'f_note' }];
    formModal(`${t('f_add')} · ${b.ref}`, fields, {}, async (v) => { await api('/payments', { method: 'POST', body: { ...v, booking_id: b.id } }); toast(t('saved')); done(); });
  };
  async function pay(el) {
    const rows = await api('/payments' + (st ? '?status=' + st : '')), w = can('payments', 'write');
    el.innerHTML = `<div class="toolbar"><select id="fs" style="width:auto"><option value="">${esc(t('status'))}: ${esc(t('all'))}</option>${['paid', 'pending', 'refunded'].map(s => `<option value="${s}" ${st === s ? 'selected' : ''}>${esc(t('st_' + s))}</option>`).join('')}</select><span class="grow muted" style="font-size:13px">${esc(t('f_gateway'))}</span><a class="btn ghost" href="/api/export/payments.xlsx">${esc(t('f_xlsx'))}</a></div>
    <div class="card"><div class="table-wrap"><table><thead><tr><th>${esc(t('date'))}</th><th>${esc(t('f_booking'))}</th><th>${esc(t('customer'))}</th><th>${esc(t('f_amount'))}</th><th>${esc(t('f_method'))}</th><th>${esc(t('status'))}</th><th></th></tr></thead><tbody>
    ${rows.map(p => `<tr><td>${esc(p.created_at.slice(0, 10))}</td><td>${esc(p.ref)}</td><td>${esc(p.customer_name)}</td><td>${esc(money(p.amount))}</td><td>${esc(t('pm_' + p.method))}</td><td>${badge(p.status)}</td><td style="white-space:nowrap">${w && p.status === 'pending' ? `<button class="btn sm" data-id="${p.id}" data-s="paid">${esc(t('f_mark_paid'))}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="7" class="empty">${esc(t('f_none'))}</td></tr>`}</tbody></table></div></div>`;
    $('#fs', el).onchange = (e) => { st = e.target.value; pay(el); };
    $$('[data-s]', el).forEach(b => b.onclick = async () => { try { await api('/payments/' + b.dataset.id, { method: 'PATCH', body: { status: b.dataset.s } }); pay(el); } catch (e) { toast(errMsg(e), true); } });
  }
  async function rep(el, q = {}) {
    const from = q.from || '', to = q.to || '', group = q.group || 'month';
    const qs = new URLSearchParams({ ...(from && { from }), ...(to && { to }), group }).toString();
    const d = await api('/reports/sales?' + qs);
    if (ch) ch.forEach(c => c.destroy()); ch = [];
    const kpi = (l, v) => `<div class="card kpi"><div class="label">${esc(t(l))}</div><div class="value">${esc(money(v))}</div></div>`;
    el.innerHTML = `<div class="toolbar"><div><label>${esc(t('f_from'))}</label><input type="date" id="rf" value="${esc(from)}"></div><div><label>${esc(t('f_to'))}</label><input type="date" id="rt" value="${esc(to)}"></div>
      <div><label>${esc(t('f_group'))}</label><select id="rg"><option value="month" ${group === 'month' ? 'selected' : ''}>${esc(t('f_month'))}</option><option value="day" ${group === 'day' ? 'selected' : ''}>${esc(t('f_day'))}</option></select></div>
      <button class="btn" id="go" style="align-self:end">${esc(t('f_run'))}</button><span class="grow"></span><a class="btn ghost" id="x" href="/api/reports/sales.csv" style="align-self:end">CSV / ${esc(t('f_xlsx'))}</a><button class="btn ghost" id="pr" style="align-self:end">${esc(t('f_print'))}</button></div>
    <div class="grid kpis">${kpi('f_sales', d.totals.sales)}${kpi('f_cost', d.totals.estimated_cost)}${kpi('f_profit', d.totals.profit)}${kpi('f_out', d.totals.outstanding)}</div>
    <p class="muted" style="font-size:13px">${esc(t('f_cost_note', { r: Math.round(d.totals.cost_ratio * 100) }))}</p>
    <div class="grid two"><div class="card"><h3>${esc(t('f_series'))}</h3><div class="chart-box"><canvas id="rc"></canvas></div></div>
      <div class="card"><h3>${esc(t('f_bytype'))} / ${esc(t('f_bymethod'))}</h3><div class="chart-box"><canvas id="rd"></canvas></div></div></div>
    <div class="card"><div class="table-wrap"><table><thead><tr><th>${esc(t('f_period'))}</th><th>${esc(t('st_paid'))}</th><th>${esc(t('f_refunded'))}</th><th>${esc(t('f_pending'))}</th><th>${esc(t('f_sales'))}</th></tr></thead><tbody>
    ${d.series.map(s => `<tr><td>${esc(s.period)}</td><td>${esc(money(s.paid))}</td><td>${esc(money(s.refunded))}</td><td>${esc(money(s.pending))}</td><td><b>${esc(money(s.net))}</b></td></tr>`).join('') || `<tr><td colspan="5" class="empty">${esc(t('f_none'))}</td></tr>`}</tbody></table></div></div>`;
    $('#go', el).onclick = () => rep(el, { from: $('#rf', el).value, to: $('#rt', el).value, group: $('#rg', el).value });
    $('#pr', el).onclick = () => window.print();
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily; Chart.defaults.animation = false;
    ch.push(new Chart($('#rc', el), { type: 'bar', data: { labels: d.series.map(s => s.period), datasets: [{ label: t('f_sales'), data: d.series.map(s => s.net), backgroundColor: '#2563eb', borderRadius: 6 }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } } } }));
    const labels = [...d.byType.map(x => t(x.type)), ...d.byMethod.map(x => t('pm_' + x.method))];
    ch.push(new Chart($('#rd', el), { type: 'doughnut', data: { labels, datasets: [{ data: [...d.byType.map(x => x.net), ...d.byMethod.map(x => x.net)], backgroundColor: ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#dc2626', '#0891b2'] }] }, options: { maintainAspectRatio: false } }));
  }
  window.PAGES.finance = { render: async (el) => {
    const tabs = `<div class="toolbar"><button class="btn ${tab === 'pay' ? '' : 'ghost'}" data-t="pay">${esc(t('f_pay'))}</button>${can('reports', 'read') ? `<button class="btn ${tab === 'rep' ? '' : 'ghost'}" data-t="rep">${esc(t('f_rep'))}</button>` : ''}</div><div id="ft"></div>`;
    el.innerHTML = tabs;
    $$('[data-t]', el).forEach(b => b.onclick = () => { tab = b.dataset.t; window.PAGES.finance.render(el); });
    await (tab === 'rep' && can('reports', 'read') ? rep($('#ft', el)) : pay($('#ft', el)));
  } };
})();
