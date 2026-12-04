// Read + booking API for a future customer website. Same database => changes in the admin show up instantly.
const r = require('express').Router();
const db = require('../db');
const { withRooms } = require('./hotels');
const { withSchedules } = require('./trips');
const { priceDetail, newRef, roomsFree, dayList } = require('../lib');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { secret } = require('../auth');
const { invoiceHtml } = require('./documents');

// ---- customer accounts (separate from staff users) ----
const cookieName = 'ctoken';
const readCookie = (req, name) => { const h = req.headers.cookie || ''; const m = h.split(';').map(s => s.trim()).find(s => s.startsWith(name + '=')); return m ? decodeURIComponent(m.slice(name.length + 1)) : null; };
function currentCustomer(req) {
  const tok = readCookie(req, cookieName);
  if (!tok) return null;
  try { const d = jwt.verify(tok, secret()); return db.get('SELECT id,name,email,phone,nationality,id_number,vip,created_at FROM customers WHERE id=?', d.cid) || null; } catch { return null; }
}
const setCustomerCookie = (res, cid) => res.cookie(cookieName, jwt.sign({ cid }, secret(), { expiresIn: '30d' }),
  { httpOnly: true, sameSite: 'strict', secure: process.env.COOKIE_SECURE === 'true', maxAge: 30 * 24 * 3600 * 1000, path: '/' });
const digits = (v) => String(v || '').replace(/\D/g, '');
const MY_SELECT = `SELECT b.id,b.ref,b.type,b.status,b.check_in,b.check_out,b.quantity,b.total,b.meal_plan,b.checked_in_at,b.checked_out_at,b.created_at,
  h.name hotel_name,h.name_ar hotel_name_ar,rt.name room_name,rt.name_ar room_name_ar,
  tr.title trip_title,tr.title_ar trip_title_ar,s.start_date trip_date,
  (SELECT COALESCE(SUM(CASE status WHEN 'paid' THEN amount WHEN 'refunded' THEN -amount ELSE 0 END),0) FROM payments WHERE booking_id=b.id) paid,
  (SELECT COALESCE(SUM(amount),0) FROM charges WHERE booking_id=b.id) charges
  FROM bookings b LEFT JOIN room_types rt ON rt.id=b.room_type_id LEFT JOIN hotels h ON h.id=rt.hotel_id
  LEFT JOIN trip_schedules s ON s.id=b.trip_schedule_id LEFT JOIN trips tr ON tr.id=s.trip_id`;
const myBookings = (cid) => db.all(`${MY_SELECT} WHERE b.customer_id=? ORDER BY b.id DESC LIMIT 200`, cid);

r.get('/me', (req, res) => {
  const c = currentCustomer(req);
  if (!c) return res.json({ customer: null });
  res.json({ customer: c, bookings: myBookings(c.id) });
});
r.post('/register', (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim().slice(0, 150), email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const phone = String(b.phone || '').trim().slice(0, 40), pass = String(b.password || '');
  if (!name) return res.status(400).json({ error: 'name_required' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'invalid_email' });
  if (pass.length < 8) return res.status(400).json({ error: 'weak_password' });
  const existing = db.get('SELECT * FROM customers WHERE lower(email)=?', email);
  if (existing && existing.password_hash) return res.status(409).json({ error: 'email_taken' });
  if (existing) {
    const hasBookings = db.get('SELECT COUNT(*) n FROM bookings WHERE customer_id=?', existing.id).n > 0;
    if (hasBookings && digits(existing.phone) && digits(existing.phone) !== digits(phone)) return res.status(409).json({ error: 'account_exists' });
    db.run('UPDATE customers SET name=?,phone=COALESCE(NULLIF(?,\'\'),phone),password_hash=? WHERE id=?', name, phone, bcrypt.hashSync(pass, 10), existing.id);
    setCustomerCookie(res, existing.id);
    return res.status(201).json({ customer: db.get('SELECT id,name,email,phone FROM customers WHERE id=?', existing.id) });
  }
  const id = Number(db.run('INSERT INTO customers(name,email,phone,password_hash) VALUES (?,?,?,?)', name, email, phone || null, bcrypt.hashSync(pass, 10)).lastInsertRowid);
  setCustomerCookie(res, id);
  res.status(201).json({ customer: db.get('SELECT id,name,email,phone FROM customers WHERE id=?', id) });
});
r.post('/login', (req, res) => {
  const email = String((req.body || {}).email || '').trim().toLowerCase(), pass = String((req.body || {}).password || '');
  const c = db.get('SELECT * FROM customers WHERE lower(email)=?', email);
  if (!c || !c.password_hash || !bcrypt.compareSync(pass, c.password_hash)) return res.status(401).json({ error: 'invalid_credentials' });
  setCustomerCookie(res, c.id);
  res.json({ customer: { id: c.id, name: c.name, email: c.email, phone: c.phone } });
});
r.post('/logout', (req, res) => { res.clearCookie(cookieName, { path: '/' }); res.json({ ok: true }); });
r.post('/bookings/:id/cancel', (req, res) => {
  const c = currentCustomer(req);
  if (!c) return res.status(401).json({ error: 'unauthenticated' });
  const b = db.get('SELECT * FROM bookings WHERE id=? AND customer_id=?', req.params.id, c.id);
  if (!b) return res.status(404).json({ error: 'not_found' });
  if (b.status !== 'pending') return res.status(409).json({ error: 'cannot_cancel' });
  db.run("UPDATE bookings SET status='cancelled' WHERE id=?", b.id);
  res.json({ ok: true });
});
r.get('/invoice/:id', (req, res) => {
  const c = currentCustomer(req);
  if (!c) return res.status(401).send('Unauthorized');
  const b = db.get(`${require('./bookings').SELECT} WHERE b.id=? AND b.customer_id=?`, req.params.id, c.id);
  if (!b) return res.status(404).send('Not found');
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'").type('html').send(invoiceHtml(b, req.query.lang));
});
const { notifyBooking } = require('../mailer');

r.get('/hotels', (req, res) => res.json(db.all('SELECT * FROM hotels WHERE active=1 ORDER BY name').map(withRooms)));
// availability search: room types free for the whole stay, priced for the dates
r.get('/search', (req, res) => {
  const { check_in, check_out } = req.query, guests = Math.max(1, Number(req.query.guests || 1));
  if (!/^\d{4}-\d\d-\d\d$/.test(check_in || '') || !/^\d{4}-\d\d-\d\d$/.test(check_out || '') || check_out <= check_in)
    return res.status(400).json({ error: 'invalid_dates' });
  if (dayList(check_in, check_out).length > 30) return res.status(400).json({ error: 'stay_too_long' });
  const out = [];
  for (const h of db.all('SELECT * FROM hotels WHERE active=1 ORDER BY name')) {
    const rooms = db.all('SELECT * FROM room_types WHERE hotel_id=? AND capacity>=? ORDER BY price', h.id, guests)
      .map(rt => ({ ...rt, free: roomsFree(rt.id, check_in, check_out) })).filter(rt => rt.free > 0)
      .map(rt => { try { return { ...rt, stay_total: priceDetail({ type: 'hotel', room_type_id: rt.id, check_in, check_out, quantity: 1, status: 'pending' }).total }; } catch { return null; } }).filter(Boolean);
    if (rooms.length) out.push({ ...h, rooms });
  }
  res.json(out);
});
// latest approved guest reviews for the public site
r.get('/reviews', (req, res) => {
  res.json(db.all(`SELECT rv.rating, rv.comment, rv.created_at, substr(c.name,1,instr(c.name||' ',' ')-1) guest,
      CASE rv.target_type WHEN 'hotel' THEN (SELECT COALESCE(name_ar,name) FROM hotels WHERE id=rv.target_id) ELSE (SELECT COALESCE(title_ar,title) FROM trips WHERE id=rv.target_id) END target,
      CASE rv.target_type WHEN 'hotel' THEN (SELECT name FROM hotels WHERE id=rv.target_id) ELSE (SELECT title FROM trips WHERE id=rv.target_id) END target_en
    FROM reviews rv JOIN customers c ON c.id=rv.customer_id
    WHERE rv.kind='review' AND rv.status='open' AND rv.rating>=4 AND rv.comment IS NOT NULL ORDER BY rv.id DESC LIMIT 9`));
});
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
  const me = currentCustomer(req);
  const id = db.tx(() => {
    const status = 'pending';
    const pd = priceDetail({ ...b, status });
    let c = me ? { id: me.id } : (email ? db.get('SELECT id FROM customers WHERE email=?', email) : null);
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
