const r = require('express').Router();
const db = require('../db');
const { need, audit } = require('../auth');
const { priceDetail, newRef, paidFor } = require('../lib');
const { notifyBooking } = require('../mailer');

const SELECT = `SELECT b.*, c.name customer_name, c.phone customer_phone, c.email customer_email,
  h.name hotel_name, h.name_ar hotel_name_ar, rt.name room_name, rt.name_ar room_name_ar,
  t.title trip_title, t.title_ar trip_title_ar, s.start_date trip_date,
  (SELECT COALESCE(SUM(CASE status WHEN 'paid' THEN amount WHEN 'refunded' THEN -amount ELSE 0 END),0) FROM payments WHERE booking_id=b.id) paid
  FROM bookings b JOIN customers c ON c.id=b.customer_id
  LEFT JOIN room_types rt ON rt.id=b.room_type_id LEFT JOIN hotels h ON h.id=rt.hotel_id
  LEFT JOIN trip_schedules s ON s.id=b.trip_schedule_id LEFT JOIN trips t ON t.id=s.trip_id`;
const STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'];
const MEALS = ['RO', 'BB', 'HB', 'FB'];

r.get('/', need('bookings', 'read'), (req, res) => {
  const w = [], p = [];
  if (req.query.status && STATUSES.includes(req.query.status)) { w.push('b.status=?'); p.push(req.query.status); }
  if (['hotel', 'trip'].includes(req.query.type)) { w.push('b.type=?'); p.push(req.query.type); }
  if (req.query.customer_id) { w.push('b.customer_id=?'); p.push(Number(req.query.customer_id)); }
  if (req.query.q) { w.push('(b.ref LIKE ? OR c.name LIKE ? OR c.phone LIKE ?)'); const q = `%${req.query.q}%`; p.push(q, q, q); }
  res.json(db.all(`${SELECT} ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY b.id DESC LIMIT 500`, ...p));
});
// price + availability preview for the booking form
r.post('/quote', need('bookings', 'read'), (req, res) => {
  const b = req.body || {};
  try {
    const d = priceDetail({ ...b, status: 'pending' }, Number(b.exclude_id || 0));
    res.json({ ok: true, ...d });
  } catch (e) { if (e.status) return res.json({ ok: false, error: e.error }); throw e; }
});
r.get('/:id', need('bookings', 'read'), (req, res) => {
  const b = db.get(`${SELECT} WHERE b.id=?`, req.params.id);
  if (!b) return res.status(404).json({ error: 'not_found' });
  b.payments = db.all('SELECT * FROM payments WHERE booking_id=? ORDER BY id', b.id);
  b.charges = db.all('SELECT * FROM charges WHERE booking_id=? ORDER BY id', b.id);
  res.json(b);
});
r.post('/', need('bookings', 'write'), (req, res) => {
  const b = req.body;
  if (!['hotel', 'trip'].includes(b.type)) return res.status(400).json({ error: 'invalid_type' });
  if (!db.get('SELECT id FROM customers WHERE id=?', b.customer_id)) return res.status(400).json({ error: 'customer_not_found' });
  const status = STATUSES.includes(b.status) ? b.status : 'pending';
  const id = db.tx(() => {
    const pd = priceDetail({ ...b, status });
    const info = db.run(`INSERT INTO bookings(ref,customer_id,type,room_type_id,trip_schedule_id,check_in,check_out,quantity,subtotal,discount,coupon_code,total,status,source,notes,meal_plan) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      newRef(b.type), b.customer_id, b.type, b.type === 'hotel' ? b.room_type_id : null, b.type === 'trip' ? b.trip_schedule_id : null,
      b.type === 'hotel' ? b.check_in : null, b.type === 'hotel' ? b.check_out : null, Number(b.quantity || 1), pd.subtotal, pd.discount, pd.coupon_code, pd.total, status, 'admin', b.notes ? String(b.notes).slice(0, 1000) : null,
      b.type === 'hotel' && MEALS.includes(b.meal_plan) ? b.meal_plan : 'RO');
    return Number(info.lastInsertRowid);
  });
  audit(req, 'create', 'booking', id);
  res.status(201).json(db.get(`${SELECT} WHERE b.id=?`, id));
});
// edit details (dates / qty / notes) – recalculates the total and rechecks availability
r.put('/:id', need('bookings', 'write'), (req, res) => {
  const cur = db.get('SELECT * FROM bookings WHERE id=?', req.params.id);
  if (!cur) return res.status(404).json({ error: 'not_found' });
  const m = { ...cur, ...req.body, type: cur.type, id: cur.id };
  db.tx(() => {
    const pd = priceDetail(m, cur.id);
    db.run('UPDATE bookings SET check_in=?,check_out=?,quantity=?,subtotal=?,discount=?,coupon_code=?,total=?,notes=?,room_type_id=?,trip_schedule_id=?,meal_plan=? WHERE id=?',
      cur.type === 'hotel' ? m.check_in : null, cur.type === 'hotel' ? m.check_out : null, Number(m.quantity), pd.subtotal, pd.discount, pd.coupon_code, pd.total, m.notes ? String(m.notes).slice(0, 1000) : null,
      cur.type === 'hotel' ? m.room_type_id : null, cur.type === 'trip' ? m.trip_schedule_id : null,
      cur.type === 'hotel' && MEALS.includes(m.meal_plan) ? m.meal_plan : cur.meal_plan, cur.id);
  });
  audit(req, 'update', 'booking', cur.id);
  res.json(db.get(`${SELECT} WHERE b.id=?`, cur.id));
});
// status change: confirm / pending(on hold) / cancel / complete
r.patch('/:id/status', need('bookings', 'write'), (req, res) => {
  const cur = db.get('SELECT * FROM bookings WHERE id=?', req.params.id);
  const st = req.body.status;
  if (!cur) return res.status(404).json({ error: 'not_found' });
  if (!STATUSES.includes(st)) return res.status(400).json({ error: 'invalid_status' });
  db.tx(() => {
    if (['pending', 'confirmed'].includes(st) && !['pending', 'confirmed'].includes(cur.status)) priceDetail({ ...cur, status: st }, cur.id); // re-reserve capacity
    db.run('UPDATE bookings SET status=? WHERE id=?', st, cur.id);
  });
  audit(req, 'status:' + st, 'booking', cur.id);
  if (['confirmed', 'cancelled'].includes(st) && st !== cur.status) notifyBooking(cur.id, st);
  res.json(db.get(`${SELECT} WHERE b.id=?`, cur.id));
});
// front desk: check-in / check-out
r.post('/:id/checkin', need('bookings', 'write'), (req, res) => {
  const cur = db.get('SELECT * FROM bookings WHERE id=?', req.params.id);
  if (!cur) return res.status(404).json({ error: 'not_found' });
  if (cur.type !== 'hotel' || cur.status !== 'confirmed' || cur.checked_in_at) return res.status(409).json({ error: 'invalid_state' });
  db.run("UPDATE bookings SET checked_in_at=datetime('now') WHERE id=?", cur.id);
  audit(req, 'checkin', 'booking', cur.id);
  res.json(db.get(`${SELECT} WHERE b.id=?`, cur.id));
});
r.post('/:id/checkout', need('bookings', 'write'), (req, res) => {
  const cur = db.get('SELECT * FROM bookings WHERE id=?', req.params.id);
  if (!cur) return res.status(404).json({ error: 'not_found' });
  if (!cur.checked_in_at || cur.checked_out_at) return res.status(409).json({ error: 'invalid_state' });
  db.tx(() => {
    db.run("UPDATE bookings SET checked_out_at=datetime('now'), status='completed' WHERE id=?", cur.id);
    if (cur.room_type_id) db.run("UPDATE room_types SET hk_status='dirty' WHERE id=?", cur.room_type_id);
  });
  audit(req, 'checkout', 'booking', cur.id);
  res.json(db.get(`${SELECT} WHERE b.id=?`, cur.id));
});
// extra charges (restaurant, laundry, transfers...) posted on the booking
r.post('/:id/charges', need('bookings', 'write'), (req, res) => {
  const cur = db.get('SELECT id,status FROM bookings WHERE id=?', req.params.id);
  if (!cur) return res.status(404).json({ error: 'not_found' });
  const label = String(req.body.label || '').trim().slice(0, 120), amount = Number(req.body.amount);
  if (!label || !(amount > 0) || amount > 1e6) return res.status(400).json({ error: 'invalid_charge' });
  if (cur.status === 'cancelled') return res.status(409).json({ error: 'invalid_state' });
  const info = db.run('INSERT INTO charges(booking_id,label,amount) VALUES (?,?,?)', cur.id, label, Math.round(amount * 100) / 100);
  audit(req, 'charge', 'booking', cur.id);
  res.status(201).json(db.get('SELECT * FROM charges WHERE id=?', info.lastInsertRowid));
});
r.delete('/:id/charges/:cid', need('bookings', 'write'), (req, res) => {
  db.run('DELETE FROM charges WHERE id=? AND booking_id=?', req.params.cid, req.params.id);
  audit(req, 'charge:delete', 'booking', Number(req.params.id));
  res.json({ ok: true });
});
r.delete('/:id', need('bookings', 'write'), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  db.run('DELETE FROM bookings WHERE id=?', req.params.id);
  audit(req, 'delete', 'booking', Number(req.params.id));
  res.json({ ok: true });
});
module.exports = r;
module.exports.SELECT = SELECT;
