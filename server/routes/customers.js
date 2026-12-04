const r = require('express').Router();
const db = require('../db');
const { need, audit } = require('../auth');
const str = (v, m = 300) => (v == null || v === '' ? null : String(v).trim().slice(0, m));
function body(b) {
  const name = str(b.name, 150);
  if (!name) throw { status: 400, error: 'name_required' };
  const email = str(b.email, 200);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw { status: 400, error: 'invalid_email' };
  return [name, email, str(b.phone, 40), str(b.nationality, 60), str(b.id_number, 60), b.vip === 1 || b.vip === true ? 1 : 0, str(b.notes, 1000)];
}
const LIST = `SELECT c.*, (SELECT COUNT(*) FROM bookings WHERE customer_id=c.id) bookings_count,
  (SELECT COALESCE(SUM(total),0) FROM bookings WHERE customer_id=c.id AND status<>'cancelled') spent FROM customers c`;
r.get('/', need('customers', 'read'), (req, res) => {
  if (req.query.q) { const q = `%${req.query.q}%`; return res.json(db.all(`${LIST} WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ? ORDER BY c.id DESC LIMIT 300`, q, q, q)); }
  res.json(db.all(`${LIST} ORDER BY c.id DESC LIMIT 300`));
});
r.get('/:id', need('customers', 'read'), (req, res) => {
  const c = db.get(`${LIST} WHERE c.id=?`, req.params.id);
  if (!c) return res.status(404).json({ error: 'not_found' });
  c.history = db.all(`${require('./bookings').SELECT} WHERE b.customer_id=? ORDER BY b.id DESC`, c.id);
  res.json(c);
});
r.post('/', need('customers', 'write'), (req, res) => {
  const info = db.run('INSERT INTO customers(name,email,phone,nationality,id_number,vip,notes) VALUES (?,?,?,?,?,?,?)', ...body(req.body));
  audit(req, 'create', 'customer', Number(info.lastInsertRowid));
  res.status(201).json(db.get('SELECT * FROM customers WHERE id=?', info.lastInsertRowid));
});
r.put('/:id', need('customers', 'write'), (req, res) => {
  if (!db.get('SELECT id FROM customers WHERE id=?', req.params.id)) return res.status(404).json({ error: 'not_found' });
  db.run('UPDATE customers SET name=?,email=?,phone=?,nationality=?,id_number=?,vip=?,notes=? WHERE id=?', ...body(req.body), req.params.id);
  audit(req, 'update', 'customer', Number(req.params.id));
  res.json(db.get('SELECT * FROM customers WHERE id=?', req.params.id));
});
r.delete('/:id', need('customers', 'write'), (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  if (db.get('SELECT COUNT(*) n FROM bookings WHERE customer_id=?', req.params.id).n) return res.status(409).json({ error: 'has_bookings' });
  db.run('DELETE FROM customers WHERE id=?', req.params.id);
  res.json({ ok: true });
});
module.exports = r;
