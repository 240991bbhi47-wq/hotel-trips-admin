const r = require('express').Router();
const db = require('../db');
const { need, can, audit } = require('../auth');
const { today, addDays } = require('../lib');

const CATS = ['front_desk', 'housekeeping', 'finance', 'trips', 'sales', 'general'];
const PRI = ['low', 'normal', 'high', 'urgent'];
const ST = ['open', 'in_progress', 'done', 'cancelled'];
const bad = (error) => { throw { status: 400, error }; };
const s = (v, m = 2000) => (v == null || v === '' ? null : String(v).trim().slice(0, m));
const dateOk = (d) => /^\d{4}-\d\d-\d\d$/.test(d || '');
const idOrNull = (v, table) => {
  if (v === '' || v == null) return null;
  const id = Number(v);
  return Number.isInteger(id) && db.get(`SELECT id FROM ${table} WHERE id=?`, id) ? id : null;
};

const SELECT = `SELECT t.*, u.name assignee_name, u.role assignee_role, u.job_title assignee_job,
  cb.name creator_name, b.ref booking_ref, b.status booking_status,
  rt.name room_name, rt.name_ar room_name_ar, h.name hotel_name, h.name_ar hotel_name_ar,
  tr.title trip_title, tr.title_ar trip_title_ar, s.start_date trip_date
  FROM tasks t LEFT JOIN users u ON u.id=t.assignee_id LEFT JOIN users cb ON cb.id=t.created_by
  LEFT JOIN bookings b ON b.id=t.booking_id
  LEFT JOIN room_types rt ON rt.id=t.room_type_id LEFT JOIN hotels h ON h.id=rt.hotel_id
  LEFT JOIN trip_schedules s ON s.id=t.trip_schedule_id LEFT JOIN trips tr ON tr.id=s.trip_id`;

const body = (b, cur = {}) => {
  const title = s(b.title, 200);
  if (!title) bad('title_required');
  return {
    title,
    details: b.details !== undefined ? s(b.details, 2000) : cur.details || null,
    category: CATS.includes(b.category) ? b.category : cur.category || 'general',
    priority: PRI.includes(b.priority) ? b.priority : cur.priority || 'normal',
    status: ST.includes(b.status) ? b.status : cur.status || 'open',
    due_date: b.due_date !== undefined ? (b.due_date ? (dateOk(b.due_date) ? b.due_date : bad('invalid_due_date')) : null) : cur.due_date || null,
    booking_id: b.booking_id !== undefined ? idOrNull(b.booking_id, 'bookings') : cur.booking_id || null,
    room_type_id: b.room_type_id !== undefined ? idOrNull(b.room_type_id, 'room_types') : cur.room_type_id || null,
    trip_schedule_id: b.trip_schedule_id !== undefined ? idOrNull(b.trip_schedule_id, 'trip_schedules') : cur.trip_schedule_id || null,
    note: b.note !== undefined ? s(b.note, 2000) : cur.note || null,
  };
};

// who may see/act on which task
const canAssign = (req) => can(req.user, 'tasks', 'assign');
function visible(req, t) {
  return t && (canAssign(req) || t.assignee_id === req.user.id || t.created_by === req.user.id);
}

// my tasks (default) or the whole team's (needs tasks:assign)
r.get('/', need('tasks', 'read'), (req, res) => {
  if (req.query.scope === 'all' && !canAssign(req)) return res.status(403).json({ error: 'forbidden' });
  const all = req.query.scope === 'all';
  const w = [], p = [];
  if (!all) { w.push('t.assignee_id=?'); p.push(req.user.id); }
  if (req.query.assignee_id && all) { w.push('t.assignee_id=?'); p.push(Number(req.query.assignee_id)); }
  if (req.query.status === 'active') w.push("t.status IN ('open','in_progress')");
  else if (ST.includes(req.query.status)) { w.push('t.status=?'); p.push(req.query.status); }
  if (CATS.includes(req.query.category)) { w.push('t.category=?'); p.push(req.query.category); }
  if (req.query.overdue === '1') { w.push("t.status IN ('open','in_progress') AND t.due_date IS NOT NULL AND t.due_date<?"); p.push(today()); }
  res.json(db.all(`${SELECT} ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY
    CASE t.status WHEN 'in_progress' THEN 0 WHEN 'open' THEN 1 WHEN 'done' THEN 2 ELSE 3 END,
    CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,
    COALESCE(t.due_date,'9999-12-31'), t.id DESC LIMIT 400`, ...p));
});

// staff list for the assignee picker + team workload (no access to the staff admin page needed)
r.get('/team', need('tasks', 'read'), (req, res) => {
  const rows = db.all(`SELECT u.id, u.name, u.email, u.role, u.job_title,
    (SELECT COUNT(*) FROM tasks t WHERE t.assignee_id=u.id AND t.status IN ('open','in_progress')) open,
    (SELECT COUNT(*) FROM tasks t WHERE t.assignee_id=u.id AND t.status IN ('open','in_progress') AND t.due_date IS NOT NULL AND t.due_date<?) overdue,
    (SELECT COUNT(*) FROM tasks t WHERE t.assignee_id=u.id AND t.status='done') done
    FROM users u WHERE u.active=1 ORDER BY u.id`, today());
  res.json(rows);
});

// counts for the dashboard: mine, plus the whole team for assigners
r.get('/summary', need('tasks', 'read'), (req, res) => {
  const t = today();
  const mine = db.get(`SELECT
    SUM(CASE WHEN status IN ('open','in_progress') THEN 1 ELSE 0 END) open,
    SUM(CASE WHEN status='in_progress' THEN 1 ELSE 0 END) doing,
    SUM(CASE WHEN status IN ('open','in_progress') AND due_date=? THEN 1 ELSE 0 END) due_today,
    SUM(CASE WHEN status IN ('open','in_progress') AND due_date IS NOT NULL AND due_date<? THEN 1 ELSE 0 END) overdue,
    SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) done
    FROM tasks WHERE assignee_id=?`, t, t, req.user.id) || {};
  const team = canAssign(req) ? db.get(`SELECT
    SUM(CASE WHEN status IN ('open','in_progress') THEN 1 ELSE 0 END) open,
    SUM(CASE WHEN status='in_progress' THEN 1 ELSE 0 END) doing,
    SUM(CASE WHEN status IN ('open','in_progress') AND due_date IS NOT NULL AND due_date<? THEN 1 ELSE 0 END) overdue,
    SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) done,
    COUNT(*) total FROM tasks`, t) : null;
  res.json({ mine: { open: mine.open || 0, doing: mine.doing || 0, due_today: mine.due_today || 0, overdue: mine.overdue || 0, done: mine.done || 0 }, team });
});

r.post('/', need('tasks', 'write'), (req, res) => {
  const v = body(req.body || {});
  let assignee = req.body.assignee_id ? Number(req.body.assignee_id) : req.user.id;
  if (assignee !== req.user.id && !canAssign(req)) return res.status(403).json({ error: 'forbidden' });
  if (!db.get('SELECT id FROM users WHERE id=? AND active=1', assignee)) assignee = req.user.id;
  const info = db.run(`INSERT INTO tasks(title,details,category,priority,status,assignee_id,created_by,due_date,booking_id,room_type_id,trip_schedule_id,note)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, v.title, v.details, v.category, v.priority, v.status, assignee, req.user.id,
    v.due_date, v.booking_id, v.room_type_id, v.trip_schedule_id, v.note);
  const id = Number(info.lastInsertRowid);
  audit(req, 'create', 'task', id);
  res.status(201).json(db.get(`${SELECT} WHERE t.id=?`, id));
});

r.put('/:id', need('tasks', 'write'), (req, res) => {
  const cur = db.get('SELECT * FROM tasks WHERE id=?', req.params.id);
  if (!visible(req, cur)) return res.status(404).json({ error: 'not_found' });
  if (!canAssign(req) && cur.created_by !== req.user.id && cur.assignee_id !== req.user.id) return res.status(403).json({ error: 'forbidden' });
  const v = body(req.body || {}, cur);
  let assignee = cur.assignee_id;
  if (req.body.assignee_id !== undefined) {
    const next = Number(req.body.assignee_id) || null;
    if (next !== cur.assignee_id && !canAssign(req)) return res.status(403).json({ error: 'forbidden' });
    assignee = next && db.get('SELECT id FROM users WHERE id=? AND active=1', next) ? next : cur.assignee_id;
  }
  // only the assigner decides category/priority/due date; the assignee works the task
  const keep = !canAssign(req) && cur.created_by !== req.user.id
    ? { category: cur.category, priority: cur.priority, due_date: cur.due_date } : {};
  db.run(`UPDATE tasks SET title=?,details=?,category=?,priority=?,status=?,assignee_id=?,due_date=?,booking_id=?,room_type_id=?,trip_schedule_id=?,note=?,completed_at=? WHERE id=?`,
    v.title, v.details, keep.category ?? v.category, keep.priority ?? v.priority, v.status, assignee,
    keep.due_date !== undefined ? keep.due_date : v.due_date, v.booking_id, v.room_type_id, v.trip_schedule_id, v.note,
    v.status === 'done' ? (cur.completed_at || new Date().toISOString().slice(0, 19).replace('T', ' ')) : null, cur.id);
  audit(req, 'update', 'task', cur.id);
  res.json(db.get(`${SELECT} WHERE t.id=?`, cur.id));
});

// move a task along (assignee or assigner)
r.patch('/:id/status', need('tasks', 'write'), (req, res) => {
  const cur = db.get('SELECT * FROM tasks WHERE id=?', req.params.id);
  if (!visible(req, cur)) return res.status(404).json({ error: 'not_found' });
  const st = req.body.status;
  if (!ST.includes(st)) return res.status(400).json({ error: 'invalid_status' });
  db.run('UPDATE tasks SET status=?, completed_at=? WHERE id=?', st,
    st === 'done' ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null, cur.id);
  audit(req, st, 'task', cur.id);
  res.json(db.get(`${SELECT} WHERE t.id=?`, cur.id));
});

// hand a task to someone else
r.patch('/:id/assign', need('tasks', 'assign'), (req, res) => {
  const cur = db.get('SELECT * FROM tasks WHERE id=?', req.params.id);
  if (!cur) return res.status(404).json({ error: 'not_found' });
  const next = Number(req.body.assignee_id) || null;
  if (next && !db.get('SELECT id FROM users WHERE id=? AND active=1', next)) return res.status(400).json({ error: 'not_found' });
  db.run('UPDATE tasks SET assignee_id=? WHERE id=?', next, cur.id);
  audit(req, 'assign', 'task', cur.id);
  res.json(db.get(`${SELECT} WHERE t.id=?`, cur.id));
});

r.delete('/:id', need('tasks', 'assign'), (req, res) => {
  db.run('DELETE FROM tasks WHERE id=?', req.params.id);
  audit(req, 'delete', 'task', Number(req.params.id));
  res.json({ ok: true });
});

module.exports = r;
