'use strict';
// Staff tasks: work assigned to a specific user, with a personal list for every employee.
Object.assign(I18N.en, {
  nav_tasks: 'Tasks', tk_mine: 'My tasks', tk_all: 'All tasks', tk_team: 'Team', tk_new: 'New task', tk_edit: 'Edit task',
  tk_title: 'Task', tk_details: 'Details', tk_assignee: 'Assigned to', tk_unassigned: 'Unassigned', tk_category: 'Type',
  tk_priority: 'Priority', tk_due: 'Due date', tk_none: 'No tasks here', tk_none_sub: 'New tasks assigned to you will show up here.',
  tk_open: 'Open', tk_doing: 'In progress', tk_active: 'Active', tk_done: 'Done', tk_overdue: 'Overdue', tk_late: 'late', tk_today: 'Today',
  tk_start: 'Start', tk_finish: 'Mark done', tk_reopen: 'Reopen', tk_cancel_task: 'Cancel task', tk_assign: 'Assign',
  tk_related: 'Related to', tk_booking: 'Booking', tk_room: 'Room', tk_trip: 'Trip', tk_by: 'By {n}',
  tk_open_n: '{n} open', tk_done_n: '{n} done', tk_late_n: '{n} late', tk_workload: 'Workload', tk_my_work: 'My work',
  tk_all_staff: 'All staff', tk_filter: 'Filter', tk_showing: 'Showing', tk_created: 'Created',
  cat_front_desk: 'Front desk', cat_housekeeping: 'Housekeeping', cat_finance: 'Finance', cat_trips: 'Trips', cat_sales: 'Sales', cat_general: 'General',
  prio_low: 'Low', prio_normal: 'Normal', prio_high: 'High', prio_urgent: 'Urgent',
  tsk_open: 'Open', tsk_in_progress: 'In progress', tsk_done: 'Done', tsk_cancelled: 'Cancelled',
  confirm_del_task: 'Delete this task?', err_title_required: 'Write a task title', err_invalid_due_date: 'Check the due date',
  err_invalid_status: 'Invalid status', tk_empty_team: 'No staff yet', tk_empty_team_sub: 'Add staff members first, then assign them tasks.',
  tk_new_for: 'New task for {n}', tk_done_this: 'Completed', tk_progress: '{p}% done',
});
Object.assign(I18N.ar, {
  nav_tasks: 'المهام', tk_mine: 'مهامي', tk_all: 'كل المهام', tk_team: 'الفريق', tk_new: 'مهمة جديدة', tk_edit: 'تعديل المهمة',
  tk_title: 'المهمة', tk_details: 'التفاصيل', tk_assignee: 'مسندة إلى', tk_unassigned: 'بدون مسؤول', tk_category: 'النوع',
  tk_priority: 'الأولوية', tk_due: 'تاريخ التسليم', tk_none: 'لا توجد مهام', tk_none_sub: 'أي مهمة تُسند إليك هتظهر هنا.',
  tk_open: 'مفتوحة', tk_doing: 'جاري العمل', tk_active: 'النشطة', tk_done: 'منجزة', tk_overdue: 'متأخرة', tk_late: 'متأخرة', tk_today: 'اليوم',
  tk_start: 'بدء العمل', tk_finish: 'تم الإنجاز', tk_reopen: 'إعادة فتح', tk_cancel_task: 'إلغاء المهمة', tk_assign: 'إسناد',
  tk_related: 'مرتبطة بـ', tk_booking: 'حجز', tk_room: 'غرفة', tk_trip: 'رحلة', tk_by: 'من {n}',
  tk_open_n: '{n} مفتوحة', tk_done_n: '{n} منجزة', tk_late_n: '{n} متأخرة', tk_workload: 'حجم العمل', tk_my_work: 'شغلي',
  tk_all_staff: 'كل الموظفين', tk_filter: 'تصفية', tk_showing: 'المعروض', tk_created: 'أُنشئت',
  cat_front_desk: 'استقبال', cat_housekeeping: 'تدبير منزلي', cat_finance: 'مالية', cat_trips: 'رحلات', cat_sales: 'مبيعات', cat_general: 'عام',
  prio_low: 'منخفضة', prio_normal: 'عادية', prio_high: 'عالية', prio_urgent: 'عاجلة',
  tsk_open: 'مفتوحة', tsk_in_progress: 'جاري العمل', tsk_done: 'منجزة', tsk_cancelled: 'ملغاة',
  confirm_del_task: 'حذف هذه المهمة؟', err_title_required: 'اكتب عنوان المهمة', err_invalid_due_date: 'راجع تاريخ التسليم',
  err_invalid_status: 'حالة غير صحيحة', tk_empty_team: 'لا يوجد موظفون بعد', tk_empty_team_sub: 'أضف موظفين أولاً ثم أسند لهم مهام.',
  tk_new_for: 'مهمة جديدة لـ {n}', tk_done_this: 'تم الإنجاز', tk_progress: 'تم {p}%',
});

(() => {
  const CATS = ['front_desk', 'housekeeping', 'finance', 'trips', 'sales', 'general'];
  const PRIOS = ['urgent', 'high', 'normal', 'low'];
  const canAssign = () => can('tasks', 'assign');
  let tab = 'mine', status = 'active', assignee = '', rows = [], team = [], sum = null;
  const PRIO_COLOR = { urgent: 'var(--bad)', high: 'var(--warn)', normal: 'var(--info)', low: 'var(--muted)' };
  const initials = (n) => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('');

  const dueLabel = (d) => {
    if (!d) return '';
    const td = today();
    if (d === td) return `<span class="t-due today">${esc(t('tk_today'))}</span>`;
    if (d < td) return `<span class="t-due late">${esc(d)} · ${esc(t('tk_late'))}</span>`;
    return `<span class="t-due">${esc(d)}</span>`;
  };
  const related = (x) => {
    if (x.booking_ref) return `${ic('bookings')} ${esc(x.booking_ref)}`;
    if (x.room_name) return `${ic('bed')} ${esc(loc({ name: x.room_name, name_ar: x.room_name_ar }, 'name'))}`;
    if (x.trip_title) return `${ic('trips')} ${esc(loc({ title: x.trip_title, title_ar: x.trip_title_ar }, 'title'))}`;
    return '';
  };

  function card(x, page) {
    const rel = related(x), act = [];
    if (x.status === 'open') act.push(`<button class="btn sm" data-a="in_progress">${esc(t('tk_start'))}</button>`);
    if (x.status === 'in_progress' || x.status === 'open') act.push(`<button class="btn ghost sm" data-a="done">${esc(t('tk_finish'))}</button>`);
    if (x.status === 'done' || x.status === 'cancelled') act.push(`<button class="btn ghost sm" data-a="open">${esc(t('tk_reopen'))}</button>`);
    if (canAssign()) act.push(`<button class="btn ghost sm" data-a="edit">${esc(t('edit'))}</button>`, `<button class="btn ghost sm" data-a="del">${esc(t('delete'))}</button>`);
    return `<div class="task ${esc(x.status)} prio-${esc(x.priority)}" data-id="${x.id}">
      <div class="t-main"><div class="t-top"><b>${esc(x.title)}</b><span class="badge ${x.status === 'done' ? 'completed' : x.status === 'in_progress' ? 'checked_in' : x.status === 'cancelled' ? 'cancelled' : 'pending'}">${esc(t('tsk_' + x.status))}</span></div>
        ${x.details ? `<p class="t-det">${esc(x.details)}</p>` : ''}
        <div class="t-meta"><span class="pill">${esc(t('cat_' + x.category))}</span><span class="prio" style="color:${PRIO_COLOR[x.priority]}">${esc(t('prio_' + x.priority))}</span>${dueLabel(x.due_date)}${rel ? `<span class="t-rel">${rel}</span>` : ''}${canAssign() && x.assignee_name ? `<span class="t-who"><i>${esc(initials(x.assignee_name))}</i>${esc(x.assignee_name)}</span>` : ''}${x.creator_name && canAssign() ? `<span class="muted">${esc(t('tk_by', { n: x.creator_name }))}</span>` : ''}</div></div>
      <div class="t-act">${act.join('')}</div></div>`;
  }

  async function load(el) {
    const q = new URLSearchParams();
    if (status && status !== 'all' && tab !== 'team') q.set('status', status);
    if (canAssign() && (tab === 'all' || tab === 'team')) { q.set('scope', 'all'); if (assignee && tab === 'all') q.set('assignee_id', assignee); }
    [rows, team, sum] = await Promise.all([api('/tasks?' + q.toString()), api('/tasks/team'), api('/tasks/summary')]);
    draw(el);
  }

  function draw(el) {
    const src = canAssign() && (tab === 'all' || tab === 'team') && sum && sum.team ? sum.team : (sum ? sum.mine : {});
    const counts = { open: src.open || 0, doing: src.doing || 0, late: src.overdue || 0, done: src.done || 0 };
    const chip = (k, label) => `<button class="chip-btn ${status === k ? 'on' : ''}" data-s="${k}" style="${status === k ? 'color:var(--primary)' : ''}"><span>${esc(label)}</span></button>`;
    const tabs = canAssign() ? [['mine', 'tk_mine'], ['all', 'tk_all'], ['team', 'tk_team']] : [['mine', 'tk_mine']];
    el.innerHTML = `<div class="toolbar">${tabs.map(x => `<button class="btn ${tab === x[0] ? '' : 'ghost'}" data-tab="${x[0]}">${esc(t(x[1]))}</button>`).join('')}
        <span class="grow"></span>${tab !== 'team' ? `<button class="btn gold" id="newt">+ ${esc(t('tk_new'))}</button>` : ''}</div>
      ${tab === 'team' ? teamView() : `<div class="grid kpis t-stats">
        ${stat('tk_open', counts.open, 'var(--primary-soft)', 'var(--primary-d)', 'tasks')}
        ${stat('tk_doing', counts.doing, '#e3edff', '#1d4ed8', 'operations')}
        ${stat('tk_overdue', counts.late, '#fde8e8', '#b91c1c', 'bell')}
        ${stat('tk_done', counts.done, '#dcfce7', '#166534', 'reviews')}</div>
      <div class="toolbar t-filters"><div class="hk">${chip('active', t('tk_active'))}${chip('open', t('tk_open'))}${chip('in_progress', t('tk_doing'))}${chip('done', t('tk_done'))}${chip('all', t('all'))}</div>
        ${tab === 'all' && canAssign() ? `<select id="fa" style="width:auto">${`<option value="">${esc(t('tk_all_staff'))}</option>` + team.map(u => `<option value="${u.id}" ${String(u.id) === assignee ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>` : ''}</div>
      <div class="task-list">${rows.map(x => card(x, el)).join('') || emptyState('tasks', t('tk_none'), t('tk_none_sub'))}</div>`}`;
    $$('[data-tab]', el).forEach(b => b.onclick = () => { tab = b.dataset.tab; load(el); });
    $$('[data-s]', el).forEach(b => b.onclick = () => { status = b.dataset.s; load(el); });
    const fa = $('#fa', el); if (fa) fa.onchange = () => { assignee = fa.value; load(el); };
    const nt = $('#newt', el); if (nt) nt.onclick = () => editTask(null, el);
    $$('.task [data-a]', el).forEach(b => b.onclick = async () => {
      const id = b.closest('.task').dataset.id, x = rows.find(r => String(r.id) === id), a = b.dataset.a;
      if (a === 'edit') return editTask(x, el);
      if (a === 'del') { if (await confirmBox(t('confirm_del_task'))) { try { await api('/tasks/' + id, { method: 'DELETE' }); toast(t('deleted')); load(el); } catch (e) { toast(errMsg(e), true); } } return; }
      try { await api(`/tasks/${id}/status`, { method: 'PATCH', body: { status: a } }); toast(t('saved')); load(el); } catch (e) { toast(errMsg(e), true); }
    });
    $$('[data-assign]', el).forEach(b => b.onclick = () => editTask(null, el, b.dataset.assign));
    $$('[data-uid]', el).forEach(c => c.onclick = (e) => { if (e.target.closest('button')) return; tab = 'all'; assignee = c.dataset.uid; load(el); });
  }

  const stat = (label, n, bg, fg, icon) => `<div class="card kpi t-stat rise" style="--tint:${bg};--tone:${fg}"><div class="chip">${ic(icon)}</div><div><div class="label">${esc(t(label))}</div><div class="value tnum">${num(n)}</div></div></div>`;

  function teamView() {
    if (!team.length) return `<div class="card">${emptyState('users', t('tk_empty_team'), t('tk_empty_team_sub'))}</div>`;
    return `<div class="grid team-grid">${team.map(u => {
      const total = u.open + u.done, pct = total ? Math.round(u.done * 100 / total) : 0;
      const mine = rows.filter(x => x.assignee_id === u.id).slice(0, 3);
      return `<div class="card team-card rise" data-uid="${u.id}">
        <div class="team-head"><div class="av">${esc(initials(u.name))}</div><div><b>${esc(u.name)}</b><span>${esc(t('role_' + u.role))}${u.job_title ? ' · ' + esc(u.job_title) : ''}</span></div></div>
        <div class="team-nums"><span class="${u.open ? '' : 'muted'}">${esc(t('tk_open_n', { n: num(u.open) }))}</span><span class="muted">${esc(t('tk_done_n', { n: num(u.done) }))}</span>${u.overdue ? `<span class="late">${esc(t('tk_late_n', { n: num(u.overdue) }))}</span>` : ''}</div>
        <div class="bar ${u.overdue ? 'hot' : ''}"><i style="width:${pct}%"></i></div>
        <div class="team-list">${mine.map(x => `<div class="ti"><span class="dot" style="background:${PRIO_COLOR[x.priority]}"></span><span>${esc(x.title)}</span>${dueLabel(x.due_date)}</div>`).join('') || `<div class="ti muted">${esc(t('tk_none'))}</div>`}</div>
        <button class="btn ghost sm" data-assign="${u.id}">+ ${esc(t('tk_assign'))}</button></div>`;
    }).join('')}</div>`;
  }

  async function editTask(x, page, presetAssignee) {
    const fields = [
      { k: 'title', label: 'tk_title', req: true, full: true },
      { k: 'details', label: 'tk_details', type: 'textarea', full: true },
    ];
    if (canAssign()) fields.push({ k: 'assignee_id', label: 'tk_assignee', type: 'select', opts: team.map(u => [u.id, u.name]) });
    fields.push({ k: 'category', label: 'tk_category', type: 'select', opts: CATS.map(c => [c, t('cat_' + c)]) });
    fields.push({ k: 'priority', label: 'tk_priority', type: 'select', opts: PRIOS.map(p => [p, t('prio_' + p)]) });
    fields.push({ k: 'due_date', label: 'tk_due', type: 'date' });
    if (can('bookings', 'read')) {
      const [bk, hs] = await Promise.all([api('/bookings'), api('/hotels')]);
      const rooms = hs.flatMap(h => h.rooms.map(r => [r.id, `${loc(h, 'name')} - ${loc(r, 'name')}`]));
      fields.push({ k: 'booking_id', label: 'tk_booking', type: 'select', opts: [['', '-'], ...bk.slice(0, 120).map(b => [b.id, `${b.ref} · ${b.customer_name}`])] });
      fields.push({ k: 'room_type_id', label: 'tk_room', type: 'select', opts: [['', '-'], ...rooms] });
    }
    const vals = x ? { ...x, assignee_id: x.assignee_id || '' } : { priority: 'normal', category: 'general', assignee_id: presetAssignee || (canAssign() ? '' : window.ME.id), due_date: today() };
    formModal(x ? t('tk_edit') : (presetAssignee ? t('tk_new_for', { n: (team.find(u => String(u.id) === String(presetAssignee)) || {}).name || '' }) : t('tk_new')), fields, vals, async (v) => {
      const body = { ...v };
      if (!canAssign()) delete body.assignee_id;
      if (x) await api('/tasks/' + x.id, { method: 'PUT', body }); else await api('/tasks', { method: 'POST', body });
      toast(t('saved')); load(page);
    });
  }

  window.PAGES.tasks = {
    render: async (el) => { tab = canAssign() ? 'all' : 'mine'; status = 'active'; assignee = ''; await load(el); },
  };
})();
