const r = require('express').Router();
const db = require('../db');
const { need, audit } = require('../auth');
const { paidFor } = require('../lib');

const METHODS = ['cash', 'card', 'transfer', 'online'], PST = ['paid', 'pending', 'refunded'];
r.get('/payments', need('payments', 'read'), (req, res) => {
  const w = [], p = [];
  if (PST.includes(req.query.status)) { w.push('p.status=?'); p.push(req.query.status); }
  if (req.query.booking_id) { w.push('p.booking_id=?'); p.push(Number(req.query.booking_id)); }
  res.json(db.all(`SELECT p.*, b.ref, b.total booking_total, c.name customer_name FROM payments p JOIN bookings b ON b.id=p.booking_id JOIN customers c ON c.id=b.customer_id
    ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY p.id DESC LIMIT 500`, ...p));
});
r.post('/payments', need('payments', 'write'), (req, res) => {
  const b = req.body, amount = Number(b.amount);
  const bk = db.get('SELECT * FROM bookings WHERE id=?', b.booking_id);
  if (!bk) return res.status(400).json({ error: 'booking_not_found' });
  if (!(amount > 0)) return res.status(400).json({ error: 'invalid_amount' });
  const method = METHODS.includes(b.method) ? b.method : 'cash', status = PST.includes(b.status) ? b.status : 'paid';
  if (status === 'paid' && paidFor(bk.id) + amount > bk.total + 0.001) return res.status(409).json({ error: 'exceeds_total' });
  if (status === 'refunded' && amount > paidFor(bk.id) + 0.001) return res.status(409).json({ error: 'refund_exceeds_paid' });
  const info = db.run('INSERT INTO payments(booking_id,amount,method,status,note) VALUES (?,?,?,?,?)', bk.id, amount, method, status, b.note ? String(b.note).slice(0, 300) : null);
  audit(req, 'create', 'payment', Number(info.lastInsertRowid));
  res.status(201).json(db.get('SELECT * FROM payments WHERE id=?', info.lastInsertRowid));
});
r.patch('/payments/:id', need('payments', 'write'), (req, res) => {
  const p = db.get('SELECT * FROM payments WHERE id=?', req.params.id);
  if (!p) return res.status(404).json({ error: 'not_found' });
  const st = req.body.status;
  if (!PST.includes(st)) return res.status(400).json({ error: 'invalid_status' });
  if (st === 'paid') {
    const bk = db.get('SELECT * FROM bookings WHERE id=?', p.booking_id);
    const others = paidFor(bk.id) - (p.status === 'paid' ? p.amount : p.status === 'refunded' ? -p.amount : 0);
    if (others + p.amount > bk.total + 0.001) return res.status(409).json({ error: 'exceeds_total' });
  }
  db.run('UPDATE payments SET status=? WHERE id=?', st, p.id);
  audit(req, 'status:' + st, 'payment', p.id);
  res.json(db.get('SELECT * FROM payments WHERE id=?', p.id));
});

// Financial report: ?from=YYYY-MM-DD&to=YYYY-MM-DD&group=day|month
r.get('/reports/sales', need('reports', 'read'), (req, res) => {
  const re = /^\d{4}-\d\d-\d\d$/;
  const from = re.test(req.query.from || '') ? req.query.from : '0000-01-01';
  const to = re.test(req.query.to || '') ? req.query.to : '9999-12-31';
  const len = req.query.group === 'day' ? 10 : 7;
  const net = `SUM(CASE p.status WHEN 'paid' THEN p.amount WHEN 'refunded' THEN -p.amount ELSE 0 END)`;
  const series = db.all(`SELECT substr(p.created_at,1,${len}) period,
      SUM(CASE p.status WHEN 'paid' THEN p.amount ELSE 0 END) paid,
      SUM(CASE p.status WHEN 'refunded' THEN p.amount ELSE 0 END) refunded,
      SUM(CASE p.status WHEN 'pending' THEN p.amount ELSE 0 END) pending, ${net} net
    FROM payments p WHERE substr(p.created_at,1,10) BETWEEN ? AND ? GROUP BY period ORDER BY period`, from, to);
  const byType = db.all(`SELECT b.type, ${net} net, COUNT(DISTINCT b.id) bookings
    FROM payments p JOIN bookings b ON b.id=p.booking_id WHERE substr(p.created_at,1,10) BETWEEN ? AND ? GROUP BY b.type`, from, to);
  const byMethod = db.all(`SELECT p.method, ${net} net FROM payments p WHERE substr(p.created_at,1,10) BETWEEN ? AND ? GROUP BY p.method`, from, to);
  // Profit = net collected - cost. Cost is estimated from each product's configured cost ratio (default 70%)
  const costRatio = Number(process.env.COST_RATIO || 0.7);
  const sales = series.reduce((a, s) => a + s.net, 0);
  const outstanding = db.get(`SELECT COALESCE(SUM(b.total - COALESCE((SELECT SUM(CASE status WHEN 'paid' THEN amount WHEN 'refunded' THEN -amount ELSE 0 END) FROM payments WHERE booking_id=b.id),0)),0) n
    FROM bookings b WHERE b.status IN ('pending','confirmed','completed')`).n;
  res.json({ from, to, series, byType, byMethod, totals: { sales, estimated_cost: sales * costRatio, profit: sales * (1 - costRatio), cost_ratio: costRatio, outstanding } });
});
r.get('/reports/sales.csv', need('reports', 'read'), (req, res) => {
  const rows = db.all(`SELECT p.id, b.ref, c.name customer, p.amount, p.method, p.status, p.created_at FROM payments p JOIN bookings b ON b.id=p.booking_id JOIN customers c ON c.id=b.customer_id ORDER BY p.id`);
  const esc = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  res.type('text/csv').set('Content-Disposition', 'attachment; filename="payments.csv"')
    .send('\ufeff' + ['id,ref,customer,amount,method,status,date', ...rows.map(r => [r.id, r.ref, r.customer, r.amount, r.method, r.status, r.created_at].map(esc).join(','))].join('\n'));
});
module.exports = r;
