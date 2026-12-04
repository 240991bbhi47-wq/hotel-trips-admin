// Read + booking API for a future customer website. Same database => changes in the admin show up instantly.
const r = require('express').Router();
const db = require('../db');
const { withRooms } = require('./hotels');
const { withSchedules } = require('./trips');
const { priceDetail, newRef } = require('../lib');
const { notifyBooking } = require('../mailer');

r.get('/hotels', (req, res) => res.json(db.all('SELECT * FROM hotels WHERE active=1 ORDER BY name').map(withRooms)));
r.get('/trips', (req, res) => res.json(db.all('SELECT * FROM trips WHERE active=1 ORDER BY title').map(withSchedules)));
r.post('/quote', (req, res) => {
  try { res.json({ ok: true, ...priceDetail({ ...(req.body || {}), status: 'pending' }) }); }
  catch (e) { if (e.status) return res.json({ ok: false, error: e.error }); throw e; }
});
r.post('/bookings', (req, res) => {
  const b = req.body || {};
  if (!['hotel', 'trip'].includes(b.type)) return res.status(400).json({ error: 'invalid_type' });
  const name = String(b.customer?.name || '').trim().slice(0, 150), phone = String(b.customer?.phone || '').trim().slice(0, 40), email = String(b.customer?.email || '').trim().slice(0, 200);
  if (!name || (!phone && !email)) return res.status(400).json({ error: 'customer_required' });
  const id = db.tx(() => {
    const status = 'pending';
    const pd = priceDetail({ ...b, status });
    let c = email ? db.get('SELECT id FROM customers WHERE email=?', email) : null;
    const cid = c ? c.id : Number(db.run('INSERT INTO customers(name,email,phone) VALUES (?,?,?)', name, email || null, phone || null).lastInsertRowid);
    return Number(db.run(`INSERT INTO bookings(ref,customer_id,type,room_type_id,trip_schedule_id,check_in,check_out,quantity,subtotal,discount,coupon_code,total,status,source) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      newRef(b.type), cid, b.type, b.type === 'hotel' ? b.room_type_id : null, b.type === 'trip' ? b.trip_schedule_id : null,
      b.type === 'hotel' ? b.check_in : null, b.type === 'hotel' ? b.check_out : null, Number(b.quantity || 1), pd.subtotal, pd.discount, pd.coupon_code, pd.total, status, 'website').lastInsertRowid);
  });
  const bk = db.get('SELECT ref,status,total FROM bookings WHERE id=?', id);
  notifyBooking(id, 'received');
  res.status(201).json(bk);
});
module.exports = r;
