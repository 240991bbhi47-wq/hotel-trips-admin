const r = require('express').Router();
const db = require('../db');
const { need, audit } = require('../auth');
const { roomsFree, seatsFree, dayList, today, addDays, bookedOnNight } = require('../lib');

const bad = (error) => { throw { status: 400, error }; };
const s = (v, m = 300) => (v == null || v === '' ? null : String(v).trim().slice(0, m));
const dateOk = (d) => /^\d{4}-\d\d-\d\d$/.test(d || '');
const act = (v) => (v === 0 || v === false ? 0 : 1);

// tiny CRUD factory: cols = [name, validator(body)->value]
function crud(path, table, resource, cols, orderBy = 'id DESC') {
  const names = cols.map(c => c[0]);
  const vals = (b) => cols.map(c => c[1](b));
  r.get('/' + path, need(resource, 'read'), (req, res) => res.json(db.all(`SELECT * FROM ${table} ORDER BY ${orderBy}`)));
  r.post('/' + path, need(resource, 'write'), (req, res) => {
    const v = vals(req.body);
    try {
      const info = db.run(`INSERT INTO ${table}(${names.join(',')}) VALUES (${names.map(() => '?').join(',')})`, ...v);
      audit(req, 'create', table, Number(info.lastInsertRowid));
      res.status(201).json(db.get(`SELECT * FROM ${table} WHERE id=?`, info.lastInsertRowid));
    } catch (e) { if (/UNIQUE/.test(e.message)) return res.status(409).json({ error: 'duplicate' }); throw e; }
  });
  r.put('/' + path + '/:id', need(resource, 'write'), (req, res) => {
    if (!db.get(`SELECT id FROM ${table} WHERE id=?`, req.params.id)) return res.status(404).json({ error: 'not_found' });
    const v = vals(req.body);
    try { db.run(`UPDATE ${table} SET ${names.map(n => n + '=?').join(',')} WHERE id=?`, ...v, req.params.id); }
    catch (e) { if (/UNIQUE/.test(e.message)) return res.status(409).json({ error: 'duplicate' }); throw e; }
    audit(req, 'update', table, Number(req.params.id));
    res.json(db.get(`SELECT * FROM ${table} WHERE id=?`, req.params.id));
  });
  r.delete('/' + path + '/:id', need(resource, 'write'), (req, res) => {
    db.run(`DELETE FROM ${table} WHERE id=?`, req.params.id);
    audit(req, 'delete', table, Number(req.params.id));
    res.json({ ok: true });
  });
}
const name = (b) => s(b.name, 150) || bad('name_required');
crud('coupons', 'coupons', 'coupons', [
  ['code', b => (s(b.code, 40) || bad('invalid_coupon')).toUpperCase().replace(/\s+/g, '')],
  ['type', b => ['percent', 'fixed'].includes(b.type) ? b.type : bad('invalid_coupon')],
  ['value', b => Number(b.value) > 0 && (b.type !== 'percent' || Number(b.value) <= 100) ? Number(b.value) : bad('invalid_coupon')],
  ['min_total', b => Number(b.min_total || 0) >= 0 ? Number(b.min_total || 0) : bad('invalid_coupon')],
  ['applies_to', b => ['any', 'hotel', 'trip'].includes(b.applies_to) ? b.applies_to : 'any'],
  ['valid_from', b => b.valid_from ? (dateOk(b.valid_from) ? b.valid_from : bad('invalid_coupon')) : null],
  ['valid_to', b => b.valid_to ? (dateOk(b.valid_to) ? b.valid_to : bad('invalid_coupon')) : null],
  ['max_uses', b => b.max_uses === '' || b.max_uses == null ? null : Number.isInteger(Number(b.max_uses)) && Number(b.max_uses) > 0 ? Number(b.max_uses) : bad('invalid_coupon')],
  ['active', b => act(b.active)],
]);
r.get('/coupons-usage', need('coupons', 'read'), (req, res) => res.json(db.all("SELECT coupon_code code, COUNT(*) uses, SUM(discount) discount FROM bookings WHERE coupon_code IS NOT NULL AND status<>'cancelled' GROUP BY coupon_code")));
crud('price-rules', 'price_rules', 'pricing', [
  ['name', name],
  ['target', b => ['all_hotels', 'all_trips', 'room_type', 'trip'].includes(b.target) ? b.target : bad('invalid_rule')],
  ['target_id', b => ['room_type', 'trip'].includes(b.target) ? (Number(b.target_id) || bad('invalid_rule')) : null],
  ['start_date', b => dateOk(b.start_date) ? b.start_date : bad('invalid_rule')],
  ['end_date', b => dateOk(b.end_date) && b.end_date >= b.start_date ? b.end_date : bad('invalid_rule')],
  ['percent', b => Number(b.percent) > -100 && Number(b.percent) <= 500 && b.percent !== '' ? Number(b.percent) : bad('invalid_rule')],
  ['active', b => act(b.active)],
], 'start_date DESC');
crud('guides', 'guides', 'operations', [['name', name], ['phone', b => s(b.phone, 40)], ['languages', b => s(b.languages, 100)], ['active', b => act(b.active)]], 'name');
crud('drivers', 'drivers', 'operations', [['name', name], ['phone', b => s(b.phone, 40)], ['license_no', b => s(b.license_no, 60)], ['active', b => act(b.active)]], 'name');
crud('vehicles', 'vehicles', 'operations', [['name', name], ['plate', b => s(b.plate, 30)], ['seats', b => Number.isInteger(Number(b.seats)) && Number(b.seats) > 0 ? Number(b.seats) : bad('invalid_vehicle')], ['active', b => act(b.active)]], 'name');

// ----- trip assignments (guide / driver / vehicle per departure) with clash detection -----
r.get('/assignments', need('operations', 'read'), (req, res) => res.json(db.all(`SELECT s.id schedule_id, s.start_date, t.title, t.title_ar, t.duration_days, s.capacity,
  a.guide_id, a.driver_id, a.vehicle_id, a.notes, g.name guide_name, d.name driver_name, v.name vehicle_name, v.seats vehicle_seats,
  (SELECT COALESCE(SUM(quantity),0) FROM bookings WHERE trip_schedule_id=s.id AND status IN ('pending','confirmed','completed')) booked
  FROM trip_schedules s JOIN trips t ON t.id=s.trip_id LEFT JOIN trip_assignments a ON a.trip_schedule_id=s.id
  LEFT JOIN guides g ON g.id=a.guide_id LEFT JOIN drivers d ON d.id=a.driver_id LEFT JOIN vehicles v ON v.id=a.vehicle_id
  WHERE s.start_date>=? ORDER BY s.start_date LIMIT 200`, req.query.from || addDays(today(), -7))));
r.put('/assignments/:sid', need('operations', 'write'), (req, res) => {
  const sc = db.get('SELECT s.*, t.duration_days dd FROM trip_schedules s JOIN trips t ON t.id=s.trip_id WHERE s.id=?', req.params.sid);
  if (!sc) return res.status(404).json({ error: 'not_found' });
  const ids = ['guide_id', 'driver_id', 'vehicle_id'].map(k => req.body[k] ? Number(req.body[k]) : null);
  const [gid, did, vid] = ids;
  const start = sc.start_date, end = addDays(start, sc.dd - 1);
  // the same guide/driver/vehicle can't run two overlapping trips
  const clash = (col, id) => id && db.get(`SELECT 1 x FROM trip_assignments a JOIN trip_schedules s ON s.id=a.trip_schedule_id JOIN trips t ON t.id=s.trip_id
    WHERE a.${col}=? AND a.trip_schedule_id<>? AND s.start_date<=? AND date(s.start_date, '+' || (t.duration_days-1) || ' day')>=?`, id, sc.id, end, start);
  if (clash('guide_id', gid)) return res.status(409).json({ error: 'guide_busy' });
  if (clash('driver_id', did)) return res.status(409).json({ error: 'driver_busy' });
  if (clash('vehicle_id', vid)) return res.status(409).json({ error: 'vehicle_busy' });
  if (vid) { const v = db.get('SELECT seats FROM vehicles WHERE id=?', vid); if (!v) return res.status(400).json({ error: 'not_found' }); }
  db.run(`INSERT INTO trip_assignments(trip_schedule_id,guide_id,driver_id,vehicle_id,notes) VALUES (?,?,?,?,?)
    ON CONFLICT(trip_schedule_id) DO UPDATE SET guide_id=excluded.guide_id, driver_id=excluded.driver_id, vehicle_id=excluded.vehicle_id, notes=excluded.notes`, sc.id, gid, did, vid, s(req.body.notes, 300));
  audit(req, 'assign', 'trip_schedule', sc.id);
  res.json({ ok: true });
});

// ----- reviews & complaints -----
const RSEL = `SELECT rv.*, c.name customer_name,
  CASE rv.target_type WHEN 'hotel' THEN (SELECT name FROM hotels WHERE id=rv.target_id) ELSE (SELECT title FROM trips WHERE id=rv.target_id) END target_name,
  CASE rv.target_type WHEN 'hotel' THEN (SELECT name_ar FROM hotels WHERE id=rv.target_id) ELSE (SELECT title_ar FROM trips WHERE id=rv.target_id) END target_name_ar
  FROM reviews rv JOIN customers c ON c.id=rv.customer_id`;
r.get('/reviews', need('reviews', 'read'), (req, res) => {
  const w = [], p = [];
  if (['review', 'complaint'].includes(req.query.kind)) { w.push('rv.kind=?'); p.push(req.query.kind); }
  if (['open', 'resolved', 'hidden'].includes(req.query.status)) { w.push('rv.status=?'); p.push(req.query.status); }
  res.json(db.all(`${RSEL} ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY rv.id DESC LIMIT 300`, ...p));
});
r.post('/reviews', need('reviews', 'write'), (req, res) => {
  const b = req.body, rating = b.rating === '' || b.rating == null ? null : Number(b.rating);
  const kind = b.kind === 'complaint' ? 'complaint' : 'review';
  if (!db.get('SELECT id FROM customers WHERE id=?', b.customer_id)) bad('customer_not_found');
  if (!['hotel', 'trip'].includes(b.target_type) || !db.get(`SELECT id FROM ${b.target_type === 'hotel' ? 'hotels' : 'trips'} WHERE id=?`, b.target_id)) bad('invalid_review');
  if (kind === 'review' && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) bad('invalid_review');
  const info = db.run('INSERT INTO reviews(customer_id,target_type,target_id,kind,rating,comment) VALUES (?,?,?,?,?,?)', b.customer_id, b.target_type, b.target_id, kind, kind === 'review' ? rating : null, s(b.comment, 2000));
  audit(req, 'create', 'review', Number(info.lastInsertRowid));
  res.status(201).json(db.get(`${RSEL} WHERE rv.id=?`, info.lastInsertRowid));
});
r.patch('/reviews/:id', need('reviews', 'write'), (req, res) => {
  const rv = db.get('SELECT * FROM reviews WHERE id=?', req.params.id);
  if (!rv) return res.status(404).json({ error: 'not_found' });
  const st = ['open', 'resolved', 'hidden'].includes(req.body.status) ? req.body.status : rv.status;
  db.run('UPDATE reviews SET status=?, reply=? WHERE id=?', st, req.body.reply !== undefined ? s(req.body.reply, 1000) : rv.reply, rv.id);
  audit(req, 'update', 'review', rv.id);
  res.json(db.get(`${RSEL} WHERE rv.id=?`, rv.id));
});
r.get('/reviews-summary', need('reviews', 'read'), (req, res) => res.json(db.all(`SELECT target_type, target_id, ROUND(AVG(rating),1) avg, COUNT(rating) n FROM reviews WHERE kind='review' AND status<>'hidden' GROUP BY target_type, target_id`)));

// ----- availability calendar -----
r.get('/calendar', need('calendar', 'read'), (req, res) => {
  const month = /^\d{4}-\d\d$/.test(req.query.month || '') ? req.query.month : today().slice(0, 7);
  const first = month + '-01'; const d = new Date(first + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1);
  const days = dayList(first, d.toISOString().slice(0, 10));
  const hid = Number(req.query.hotel_id) || (db.get('SELECT id FROM hotels ORDER BY id LIMIT 1') || {}).id;
  const rooms = hid ? db.all('SELECT * FROM room_types WHERE hotel_id=? ORDER BY price', hid).map(rt => ({
    id: rt.id, name: rt.name, name_ar: rt.name_ar, total: rt.total_rooms, free: days.map(n => rt.total_rooms - bookedOnNight(rt.id, n)) })) : [];
  const trips = db.all(`SELECT s.id, s.start_date, s.capacity, t.title, t.title_ar, t.duration_days FROM trip_schedules s JOIN trips t ON t.id=s.trip_id WHERE s.start_date>=? AND s.start_date<? ORDER BY s.start_date`, first, d.toISOString().slice(0, 10))
    .map(x => ({ ...x, free: seatsFree(x.id) }));
  res.json({ month, days, hotel_id: hid, rooms, trips });
});

// ----- in-app alerts -----
r.get('/alerts', need('alerts', 'read'), (req, res) => {
  const out = [], td = today(), soon = addDays(td, 7);
  const pend = db.get("SELECT COUNT(*) n FROM bookings WHERE status='pending'").n;
  if (pend) out.push({ type: 'pending_bookings', level: 'info', n: pend, link: '#/bookings' });
  const web = db.get("SELECT COUNT(*) n FROM bookings WHERE source='website' AND status='pending'").n;
  if (web) out.push({ type: 'website_bookings', level: 'info', n: web, link: '#/bookings' });
  for (const rt of db.all('SELECT rt.id, rt.name, rt.total_rooms, h.name hotel FROM room_types rt JOIN hotels h ON h.id=rt.hotel_id WHERE rt.total_rooms>0')) {
    const free = roomsFree(rt.id, td, addDays(td, 3));
    if (free / rt.total_rooms <= 0.2) out.push({ type: 'rooms_low', level: free === 0 ? 'bad' : 'warn', name: `${rt.hotel} - ${rt.name}`, n: free, link: '#/calendar' });
  }
  for (const s of db.all(`SELECT s.id, s.start_date, t.title FROM trip_schedules s JOIN trips t ON t.id=s.trip_id WHERE s.start_date BETWEEN ? AND ? AND s.capacity>0`, td, soon)) {
    const free = seatsFree(s.id), cap = db.get('SELECT capacity FROM trip_schedules WHERE id=?', s.id).capacity;
    if (free / cap <= 0.2) out.push({ type: 'seats_low', level: free === 0 ? 'bad' : 'warn', name: `${s.title} (${s.start_date})`, n: free, link: '#/trips' });
    if (!db.get('SELECT 1 x FROM trip_assignments WHERE trip_schedule_id=? AND guide_id IS NOT NULL AND driver_id IS NOT NULL', s.id)) out.push({ type: 'no_crew', level: 'warn', name: `${s.title} (${s.start_date})`, link: '#/operations' });
  }
  const unpaid = db.get(`SELECT COUNT(*) n FROM bookings b WHERE b.status='confirmed' AND b.total > COALESCE((SELECT SUM(CASE status WHEN 'paid' THEN amount WHEN 'refunded' THEN -amount ELSE 0 END) FROM payments WHERE booking_id=b.id),0) + 0.001`).n;
  if (unpaid) out.push({ type: 'unpaid', level: 'warn', n: unpaid, link: '#/finance' });
  const comp = db.get("SELECT COUNT(*) n FROM reviews WHERE kind='complaint' AND status='open'").n;
  if (comp) out.push({ type: 'open_complaints', level: 'bad', n: comp, link: '#/reviews' });
  // the signed-in user's own tasks
  const mine = db.get(`SELECT SUM(CASE WHEN status IN ('open','in_progress') AND due_date IS NOT NULL AND due_date<? THEN 1 ELSE 0 END) late,
    SUM(CASE WHEN status IN ('open','in_progress') AND due_date=? THEN 1 ELSE 0 END) today FROM tasks WHERE assignee_id=?`, td, td, req.user.id) || {};
  if (mine.late) out.push({ type: 'my_late_tasks', level: 'bad', n: mine.late, link: '#/tasks' });
  if (mine.today) out.push({ type: 'my_today_tasks', level: 'warn', n: mine.today, link: '#/tasks' });
  res.json(out);
});
module.exports = r;
