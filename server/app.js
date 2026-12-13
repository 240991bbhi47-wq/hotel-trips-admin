require('./env');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('./db');
const { sign, cookieOpts, authenticate, need, can, permsFor, audit } = require('./auth');

const app = express();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'https:'], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], fontSrc: ["'self'", 'https://fonts.gstatic.com'], scriptSrc: ["'self'"], objectSrc: ["'none'"] } } }));
app.use(express.json({ limit: '200kb' }));

// ---- auth ----
const DUMMY = bcrypt.hashSync('dummy', 12);
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
app.post('/api/auth/login', loginLimiter, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const u = db.get('SELECT * FROM users WHERE email=? AND active=1', email);
  const ok = u ? bcrypt.compareSync(String(req.body.password || ''), u.password_hash) : bcrypt.compareSync('x', DUMMY);
  if (!ok) return res.status(401).json({ error: 'invalid_credentials' });
  res.cookie('token', sign(u), cookieOpts());
  res.json({ id: u.id, name: u.name, email: u.email, role: u.role, job_title: u.job_title, perms: permsFor(u) });
});
app.post('/api/auth/logout', (req, res) => { res.clearCookie('token', { path: '/' }); res.json({ ok: true }); });
app.get('/api/auth/me', authenticate, (req, res) => { const { perms, ...u } = req.user; res.json({ ...u, perms: permsFor(req.user) }); });
app.post('/api/auth/password', authenticate, (req, res) => {
  const u = db.get('SELECT * FROM users WHERE id=?', req.user.id);
  if (!bcrypt.compareSync(String(req.body.current || ''), u.password_hash)) return res.status(403).json({ error: 'invalid_credentials' });
  if (String(req.body.next || '').length < 8) return res.status(400).json({ error: 'weak_password' });
  db.run('UPDATE users SET password_hash=? WHERE id=?', bcrypt.hashSync(req.body.next, 12), u.id);
  res.json({ ok: true });
});

// ---- public API for the customer site (no auth, rate limited) ----
app.use('/api/public', rateLimit({ windowMs: 60 * 1000, limit: 60 }), require('./routes/public'));

// ---- uploads (images) ----
const upDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'data', 'uploads');
fs.mkdirSync(upDir, { recursive: true });
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.diskStorage({ destination: upDir, filename: (q, f, cb) => cb(null, crypto.randomBytes(12).toString('hex') + EXT[f.mimetype]) }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (q, f, cb) => cb(EXT[f.mimetype] ? null : new Error('invalid_file_type'), !!EXT[f.mimetype]),
});
app.use('/uploads', express.static(upDir, { setHeaders: r => r.setHeader('X-Content-Type-Options', 'nosniff') }));
app.post('/api/upload', authenticate, (req, res, next) => {
  if (!can(req.user, 'hotels', 'write') && !can(req.user, 'trips', 'write')) return res.status(403).json({ error: 'forbidden' });
  upload.single('file')(req, res, e => e ? res.status(400).json({ error: e.message }) : res.json({ url: '/uploads/' + req.file.filename }));
});

// ---- protected API ----
const api = express.Router();
api.use(authenticate);
api.use('/dashboard', require('./routes/dashboard'));
api.use('/hotels', require('./routes/hotels'));
api.use('/trips', require('./routes/trips'));
api.use('/bookings', require('./routes/bookings'));
api.use('/customers', require('./routes/customers'));
api.use('/', require('./routes/finance'));
api.use('/', require('./routes/documents'));
api.use('/', require('./routes/extras'));
api.use('/tasks', require('./routes/tasks'));
api.use('/users', (req, res, next) => can(req.user, 'users', 'read') ? next() : res.status(403).json({ error: 'forbidden' }), require('./routes/users'));
api.get('/backup', (req, res) => {
  if (!can(req.user, 'backup', 'read')) return res.status(403).json({ error: 'forbidden' });
  const f = path.join(require('os').tmpdir(), `backup-${Date.now()}.db`);
  db.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`);
  audit(req, 'backup', 'database');
  res.download(f, `backup-${new Date().toISOString().slice(0, 10)}.db`, () => fs.unlink(f, () => {}));
});
app.use('/api', api);
app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

// ---- static admin UI ----
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));
app.use('/vendor/chart.js', express.static(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist', 'chart.umd.js')));

app.use((err, req, res, next) => {
  if (err && err.status) return res.status(err.status).json({ error: err.error });
  console.error(err);
  res.status(500).json({ error: 'server_error' });
});
module.exports = app;
