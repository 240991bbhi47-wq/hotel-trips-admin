const r = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { audit, ROLES, RESOURCES, PERMS, cleanPerms } = require('../auth');

const s = (v, m = 120) => (v == null || v === '' ? null : String(v).trim().slice(0, m));
const SELECT = `SELECT u.id,u.name,u.email,u.role,u.job_title,u.phone,u.perms,u.active,u.created_at,
  (SELECT COUNT(*) FROM tasks t WHERE t.assignee_id=u.id AND t.status IN ('open','in_progress')) open_tasks
  FROM users u`;
function check(b, creating) {
  const name = String(b.name || '').trim(), email = String(b.email || '').trim().toLowerCase();
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw { status: 400, error: 'invalid_input' };
  if (!ROLES.includes(b.role)) throw { status: 400, error: 'invalid_role' };
  if ((creating || b.password) && String(b.password || '').length < 8) throw { status: 400, error: 'weak_password' };
  return { name, email };
}
const permsJson = (b, self) => {
  if (self) return null; // an admin editing themselves always keeps full access
  const p = cleanPerms(b.perms);
  return p === '*' ? '*' : p ? JSON.stringify(p) : null;
};

// the catalog the permission editor renders: roles + their defaults + every resource/action
r.get('/catalog', (req, res) => res.json({ roles: ROLES, resources: RESOURCES, defaults: Object.fromEntries(ROLES.map(x => [x, PERMS[x]])) }));
r.get('/', (req, res) => res.json(db.all(`${SELECT} ORDER BY u.id`)));
r.post('/', (req, res) => {
  const { name, email } = check(req.body, true);
  if (db.get('SELECT id FROM users WHERE email=?', email)) return res.status(409).json({ error: 'email_taken' });
  const info = db.run('INSERT INTO users(name,email,password_hash,role,job_title,phone,perms) VALUES (?,?,?,?,?,?,?)',
    name, email, bcrypt.hashSync(req.body.password, 12), req.body.role, s(req.body.job_title), s(req.body.phone, 40), permsJson(req.body, false));
  audit(req, 'create', 'user', Number(info.lastInsertRowid));
  res.status(201).json(db.get(`${SELECT} WHERE u.id=?`, info.lastInsertRowid));
});
r.put('/:id', (req, res) => {
  const u = db.get('SELECT * FROM users WHERE id=?', req.params.id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  const { name, email } = check(req.body, false);
  const active = req.body.active === 0 || req.body.active === false ? 0 : 1;
  const self = u.id === req.user.id;
  if (self && ((req.body.role !== 'admin' && u.role === 'admin') || !active)) return res.status(409).json({ error: 'cannot_demote_self' });
  if (db.get('SELECT id FROM users WHERE email=? AND id<>?', email, u.id)) return res.status(409).json({ error: 'email_taken' });
  db.run('UPDATE users SET name=?,email=?,role=?,active=?,job_title=?,phone=?,perms=? WHERE id=?',
    name, email, req.body.role, active, s(req.body.job_title), s(req.body.phone, 40),
    req.body.perms !== undefined ? permsJson(req.body, self) : u.perms, u.id);
  if (req.body.password) db.run('UPDATE users SET password_hash=? WHERE id=?', bcrypt.hashSync(req.body.password, 12), u.id);
  audit(req, 'update', 'user', u.id);
  res.json(db.get(`${SELECT} WHERE u.id=?`, u.id));
});
// permissions only: {perms: {resource:[actions]} | null}
r.patch('/:id/perms', (req, res) => {
  const u = db.get('SELECT * FROM users WHERE id=?', req.params.id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  if (u.id === req.user.id) return res.status(409).json({ error: 'cannot_demote_self' });
  const p = permsJson(req.body, false);
  db.run('UPDATE users SET perms=? WHERE id=?', p, u.id);
  audit(req, 'perms', 'user', u.id);
  res.json(db.get(`${SELECT} WHERE u.id=?`, u.id));
});
r.delete('/:id', (req, res) => {
  if (Number(req.params.id) === req.user.id) return res.status(409).json({ error: 'cannot_delete_self' });
  try { db.run('DELETE FROM users WHERE id=?', req.params.id); } catch { db.run('UPDATE users SET active=0 WHERE id=?', req.params.id); }
  audit(req, 'delete', 'user', Number(req.params.id));
  res.json({ ok: true });
});
r.get('/audit/log', (req, res) => res.json(db.all('SELECT a.*, u.name user_name FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 200')));
module.exports = r;
