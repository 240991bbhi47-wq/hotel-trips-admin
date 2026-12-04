const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('./db');

function secret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const f = path.join(__dirname, '..', 'data', '.jwt_secret');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(48).toString('hex'), { mode: 0o600 });
  return fs.readFileSync(f, 'utf8');
}
const SECRET = secret();

// role -> resource -> allowed actions
const PERMS = {
  admin: '*',
  booking_agent: {
    dashboard: ['read'], hotels: ['read'], trips: ['read'],
    bookings: ['read', 'write'], customers: ['read', 'write'], payments: ['read'],
    coupons: ['read'], pricing: ['read'], operations: ['read', 'write'], reviews: ['read', 'write'], calendar: ['read'], alerts: ['read'],
  },
  accountant: {
    dashboard: ['read'], hotels: ['read'], trips: ['read'], bookings: ['read'],
    customers: ['read'], payments: ['read', 'write'], reports: ['read'],
    coupons: ['read'], pricing: ['read'], calendar: ['read'], alerts: ['read'], reviews: ['read'],
  },
};
function can(role, resource, action) {
  const p = PERMS[role];
  if (p === '*') return true;
  return !!(p && p[resource] && p[resource].includes(action));
}
function permsFor(role) {
  const p = PERMS[role];
  if (p === '*') return '*';
  return p || {};
}

function sign(user) {
  return jwt.sign({ id: user.id, role: user.role }, SECRET, { expiresIn: '8h' });
}
function cookieOpts() {
  return { httpOnly: true, sameSite: 'strict', secure: process.env.COOKIE_SECURE === 'true', maxAge: 8 * 3600 * 1000, path: '/' };
}
function parseCookie(req) {
  const h = req.headers.cookie || '';
  const m = h.split(';').map(s => s.trim()).find(s => s.startsWith('token='));
  return m ? decodeURIComponent(m.slice(6)) : null;
}
function authenticate(req, res, next) {
  const t = parseCookie(req);
  if (!t) return res.status(401).json({ error: 'unauthenticated' });
  try {
    const d = jwt.verify(t, SECRET);
    const u = db.get('SELECT id,name,email,role,active FROM users WHERE id=?', d.id);
    if (!u || !u.active) return res.status(401).json({ error: 'unauthenticated' });
    req.user = u;
    next();
  } catch { res.status(401).json({ error: 'unauthenticated' }); }
}
const need = (resource, action) => (req, res, next) =>
  can(req.user.role, resource, action) ? next() : res.status(403).json({ error: 'forbidden' });

function audit(req, action, entity, id) {
  db.run('INSERT INTO audit_log(user_id,action,entity,entity_id) VALUES (?,?,?,?)', req.user ? req.user.id : null, action, entity, id || null);
}
module.exports = { sign, cookieOpts, authenticate, need, can, permsFor, audit, secret };
