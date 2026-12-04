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

// staff roles. Each role is a default permission set; a single user can be given their own
// permissions instead (users.perms), which replaces the role defaults for that user only.
const ROLES = ['admin', 'manager', 'booking_agent', 'reception', 'housekeeping', 'accountant', 'tour_guide'];

// every resource the API checks, and the actions it can check
const RESOURCES = {
  dashboard: ['read'], hotels: ['read', 'write'], trips: ['read', 'write'], bookings: ['read', 'write'],
  customers: ['read', 'write'], payments: ['read', 'write'], reports: ['read'], coupons: ['read', 'write'],
  pricing: ['read', 'write'], operations: ['read', 'write'], reviews: ['read', 'write'], calendar: ['read'],
  alerts: ['read'], housekeeping: ['read', 'write'], tasks: ['read', 'write', 'assign'],
  users: ['read', 'write'], backup: ['read'],
};

// role -> resource -> allowed actions
const PERMS = {
  admin: '*',
  manager: {
    dashboard: ['read'], hotels: ['read', 'write'], trips: ['read', 'write'], bookings: ['read', 'write'],
    customers: ['read', 'write'], payments: ['read', 'write'], reports: ['read'], coupons: ['read', 'write'],
    pricing: ['read', 'write'], operations: ['read', 'write'], reviews: ['read', 'write'], calendar: ['read'],
    alerts: ['read'], housekeeping: ['read', 'write'], tasks: ['read', 'write', 'assign'],
  },
  booking_agent: {
    dashboard: ['read'], hotels: ['read'], trips: ['read'],
    bookings: ['read', 'write'], customers: ['read', 'write'], payments: ['read'],
    coupons: ['read'], pricing: ['read'], operations: ['read', 'write'], reviews: ['read', 'write'],
    calendar: ['read'], alerts: ['read'], housekeeping: ['read', 'write'], tasks: ['read', 'write'],
  },
  reception: {
    dashboard: ['read'], hotels: ['read'], trips: ['read'], bookings: ['read', 'write'],
    customers: ['read', 'write'], payments: ['read', 'write'], calendar: ['read'], alerts: ['read'],
    housekeeping: ['read', 'write'], tasks: ['read', 'write'],
  },
  housekeeping: {
    dashboard: ['read'], hotels: ['read'], alerts: ['read'], housekeeping: ['read', 'write'], tasks: ['read', 'write'],
  },
  accountant: {
    dashboard: ['read'], hotels: ['read'], trips: ['read'], bookings: ['read'],
    customers: ['read'], payments: ['read', 'write'], reports: ['read'],
    coupons: ['read'], pricing: ['read'], calendar: ['read'], alerts: ['read'], reviews: ['read'], tasks: ['read', 'write'],
  },
  tour_guide: {
    dashboard: ['read'], trips: ['read'], bookings: ['read'], operations: ['read'], calendar: ['read'],
    alerts: ['read'], tasks: ['read', 'write'],
  },
};

// a user row (or a role string) -> permission map, or '*' for full access
function permsFor(user) {
  const u = typeof user === 'string' ? { role: user } : (user || {});
  if (u.perms) {
    try {
      const p = JSON.parse(u.perms);
      if (p === '*') return '*';
      if (p && typeof p === 'object') return p;
    } catch { /* bad json: fall back to the role */ }
  }
  const p = PERMS[u.role];
  return p === '*' ? '*' : (p || {});
}
function can(user, resource, action) {
  const p = permsFor(user);
  if (p === '*') return true;
  return !!(p[resource] && p[resource].includes(action));
}
// validate a per-user permission map coming from the admin UI
function cleanPerms(input) {
  if (input == null || input === '' || input === '*') return input === '*' ? '*' : null;
  if (typeof input !== 'object') return null;
  const out = {};
  for (const res of Object.keys(RESOURCES)) {
    const acts = Array.isArray(input[res]) ? input[res].filter(a => RESOURCES[res].includes(a)) : [];
    if (acts.length) out[res] = acts;
  }
  return Object.keys(out).length ? out : null;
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
    const u = db.get('SELECT id,name,email,role,active,job_title,phone,perms FROM users WHERE id=?', d.id);
    if (!u || !u.active) return res.status(401).json({ error: 'unauthenticated' });
    req.user = u;
    next();
  } catch { return res.status(401).json({ error: 'unauthenticated' }); }
}
const need = (resource, action) => (req, res, next) =>
  can(req.user, resource, action) ? next() : res.status(403).json({ error: 'forbidden' });

function audit(req, action, entity, id) {
  db.run('INSERT INTO audit_log(user_id,action,entity,entity_id) VALUES (?,?,?,?)', req.user ? req.user.id : null, action, entity, id || null);
}
module.exports = { sign, cookieOpts, authenticate, need, can, permsFor, cleanPerms, audit, secret, ROLES, RESOURCES, PERMS };
