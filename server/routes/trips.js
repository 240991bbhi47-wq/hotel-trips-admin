const r = require('express').Router();
const db = require('../db');
const { need, audit } = require('../auth');
const { seatsFree, seatsBooked, today } = require('../lib');

const str = (v, max = 2000) => (v == null ? null : String(v).trim().slice(0, max));
function body(b) {
  const title = str(b.title, 200), dest = str(b.destination, 150);
  const price = Number(b.price), cap = Number(b.capacity), days = Number(b.duration_days || 1);
  if (!title || !dest || !(price >= 0) || !Number.isInteger(cap) || cap < 0 || !Number.isInteger(days) || days < 1) throw { status: 400, error: 'invalid_trip' };
  return [title, str(b.title_ar, 200), dest, str(b.description), str(b.description_ar), days, price, cap, str(b.image, 500), b.active === 0 || b.active === false ? 0 : 1];
}
function withSchedules(t) {
  const schedules = db.all('SELECT * FROM trip_schedules WHERE trip_id=? ORDER BY start_date', t.id)
    .map(s => ({ ...s, booked: seatsBooked(s.id), free: seatsFree(s.id), effective_price: s.price ?? t.price }));
  return { ...t, schedules };
}
r.get('/', need('trips', 'read'), (req, res) => res.json(db.all('SELECT * FROM trips ORDER BY id DESC').map(withSchedules)));
r.get('/:id', need('trips', 'read'), (req, res) => {
  const t = db.get('SELECT * FROM trips WHERE id=?', req.params.id);
  if (!t) return res.status(404).json({ error: 'not_found' });
  res.json(withSchedules(t));
});
r.post('/', need('trips', 'write'), (req, res) => {
  const v = body(req.body);
  const info = db.run('INSERT INTO trips(title,title_ar,destination,description,description_ar,duration_days,price,capacity,image,active) VALUES (?,?,?,?,?,?,?,?,?,?)', ...v);
  audit(req, 'create', 'trip', Number(info.lastInsertRowid));
  res.status(201).json(withSchedules(db.get('SELECT * FROM trips WHERE id=?', info.lastInsertRowid)));
});
r.put('/:id', need('trips', 'write'), (req, res) => {
  if (!db.get('SELECT id FROM trips WHERE id=?', req.params.id)) return res.status(404).json({ error: 'not_found' });
  db.run('UPDATE trips SET title=?,title_ar=?,destination=?,description=?,description_ar=?,duration_days=?,price=?,capacity=?,image=?,active=? WHERE id=?', ...body(req.body), req.params.id);
  audit(req, 'update', 'trip', Number(req.params.id));
  res.json(withSchedules(db.get('SELECT * FROM trips WHERE id=?', req.params.id)));
});
r.delete('/:id', need('trips', 'write'), (req, res) => {
  const used = db.get(`SELECT COUNT(*) n FROM bookings b JOIN trip_schedules s ON s.id=b.trip_schedule_id WHERE s.trip_id=?`, req.params.id).n;
  if (used) return res.status(409).json({ error: 'has_bookings' });
  db.run('DELETE FROM trips WHERE id=?', req.params.id);
  audit(req, 'delete', 'trip', Number(req.params.id));
  res.json({ ok: true });
});
// schedules
function sBody(b) {
  const cap = Number(b.capacity);
  if (!/^\d{4}-\d\d-\d\d$/.test(b.start_date || '') || !Number.isInteger(cap) || cap < 0) throw { status: 400, error: 'invalid_schedule' };
  const price = b.price === '' || b.price == null ? null : Number(b.price);
  if (price != null && !(price >= 0)) throw { status: 400, error: 'invalid_schedule' };
  return [b.start_date, cap, price];
}
r.post('/:id/schedules', need('trips', 'write'), (req, res) => {
  const t = db.get('SELECT * FROM trips WHERE id=?', req.params.id);
  if (!t) return res.status(404).json({ error: 'not_found' });
  const b = { capacity: t.capacity, ...req.body };
  db.run('INSERT INTO trip_schedules(trip_id,start_date,capacity,price) VALUES (?,?,?,?)', t.id, ...sBody(b));
  audit(req, 'create', 'schedule', t.id);
  res.status(201).json(withSchedules(t));
});
r.put('/:id/schedules/:sid', need('trips', 'write'), (req, res) => {
  const s = db.get('SELECT * FROM trip_schedules WHERE id=? AND trip_id=?', req.params.sid, req.params.id);
  if (!s) return res.status(404).json({ error: 'not_found' });
  const v = sBody(req.body);
  if (v[1] < seatsBooked(s.id)) return res.status(409).json({ error: 'capacity_below_booked' });
  db.run('UPDATE trip_schedules SET start_date=?,capacity=?,price=? WHERE id=?', ...v, s.id);
  audit(req, 'update', 'schedule', s.id);
  res.json(withSchedules(db.get('SELECT * FROM trips WHERE id=?', req.params.id)));
});
r.delete('/:id/schedules/:sid', need('trips', 'write'), (req, res) => {
  if (db.get('SELECT COUNT(*) n FROM bookings WHERE trip_schedule_id=?', req.params.sid).n) return res.status(409).json({ error: 'has_bookings' });
  db.run('DELETE FROM trip_schedules WHERE id=? AND trip_id=?', req.params.sid, req.params.id);
  audit(req, 'delete', 'schedule', Number(req.params.sid));
  res.json(withSchedules(db.get('SELECT * FROM trips WHERE id=?', req.params.id)));
});
module.exports = r;
module.exports.withSchedules = withSchedules;
