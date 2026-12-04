// Run: npm test  (uses a temporary database)
process.env.DB_FILE = require('path').join(require('os').tmpdir(), 'test-' + process.pid + '.db');
const test = require('node:test'); const assert = require('node:assert');
const bcrypt = require('bcryptjs');
const db = require('../server/db'); const app = require('../server/app');
const { addDays, today } = require('../server/lib');
let base, cookie = {}, server;
test.after(() => server && server.close());
test.before(async () => {
  for (const [e, r] of [['admin@t.io', 'admin'], ['acc@t.io', 'accountant'], ['agent@t.io', 'booking_agent']]) db.run('INSERT INTO users(name,email,password_hash,role) VALUES (?,?,?,?)', r, e, bcrypt.hashSync('Passw0rd!x', 4), r);
  await new Promise(r => { server = app.listen(0, '127.0.0.1', () => { base = 'http://127.0.0.1:' + server.address().port; r(); }); });
  for (const e of ['admin', 'acc', 'agent']) { const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: e + '@t.io', password: 'Passw0rd!x' }) }); cookie[e] = r.headers.get('set-cookie').split(';')[0]; }
});
const call = (who, method, path, body) => fetch(base + '/api' + path, { method, headers: { 'content-type': 'application/json', cookie: cookie[who] }, body: body ? JSON.stringify(body) : undefined }).then(async r => ({ status: r.status, body: await r.json().catch(() => ({})) }));
test('unauthenticated and bad login are rejected', async () => {
  assert.equal((await fetch(base + '/api/hotels')).status, 401);
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'admin@t.io', password: 'nope' }) });
  assert.equal(r.status, 401);
});
test('roles are enforced', async () => {
  assert.equal((await call('acc', 'POST', '/hotels', { name: 'x', city: 'y' })).status, 403);
  assert.equal((await call('agent', 'GET', '/users')).status, 403);
  assert.equal((await call('acc', 'GET', '/reports/sales')).status, 200);
  assert.equal((await call('agent', 'GET', '/reports/sales')).status, 403);
});
test('hotel CRUD, booking, overbooking prevention, coupon, seasonal price, payments', async () => {
  const h = (await call('admin', 'POST', '/hotels', { name: 'Test Hotel', city: 'Cairo', stars: 4 })).body;
  const hr = (await call('admin', 'POST', `/hotels/${h.id}/rooms`, { name: 'Std', price: 100, total_rooms: 2, capacity: 2 })).body.rooms[0];
  const c = (await call('agent', 'POST', '/customers', { name: 'Tester', email: 't@x.io' })).body;
  const ci = addDays(today(), 10), co = addDays(today(), 12);
  const q = await call('agent', 'POST', '/bookings/quote', { type: 'hotel', room_type_id: hr.id, check_in: ci, check_out: co, quantity: 1 });
  assert.equal(q.body.total, 200);
  await call('admin', 'POST', '/price-rules', { name: 'High', target: 'room_type', target_id: hr.id, start_date: ci, end_date: ci, percent: 50 });
  await call('admin', 'POST', '/coupons', { code: 'save10', type: 'percent', value: 10 });
  const b1 = await call('agent', 'POST', '/bookings', { type: 'hotel', customer_id: c.id, room_type_id: hr.id, check_in: ci, check_out: co, quantity: 2, coupon_code: 'SAVE10' });
  assert.equal(b1.status, 201, JSON.stringify(b1.body)); assert.equal(b1.body.subtotal, 500); assert.equal(b1.body.total, 450); // (150+100)*2, -10%
  const over = await call('agent', 'POST', '/bookings', { type: 'hotel', customer_id: c.id, room_type_id: hr.id, check_in: ci, check_out: co, quantity: 1 });
  assert.equal(over.status, 409);
  assert.equal((await call('agent', 'POST', '/bookings', { type: 'hotel', customer_id: c.id, room_type_id: hr.id, check_in: addDays(today(), 30), check_out: addDays(today(), 31), quantity: 1, coupon_code: 'NOPE' })).status, 400);
  const p = await call('acc', 'POST', '/payments', { booking_id: b1.body.id, amount: 1000 });
  assert.equal(p.status, 409);
  assert.equal((await call('acc', 'POST', '/payments', { booking_id: b1.body.id, amount: 450 })).status, 201);
  await call('agent', 'PATCH', `/bookings/${b1.body.id}/status`, { status: 'cancelled' });
  assert.equal((await call('agent', 'POST', '/bookings', { type: 'hotel', customer_id: c.id, room_type_id: hr.id, check_in: ci, check_out: co, quantity: 2 })).status, 201);
  assert.equal((await call('admin', 'DELETE', `/hotels/${h.id}`)).status, 409);
});
test('trip seats and crew clash', async () => {
  const t = (await call('admin', 'POST', '/trips', { title: 'T', destination: 'D', price: 50, capacity: 3, duration_days: 2 })).body;
  const s1 = (await call('admin', 'POST', `/trips/${t.id}/schedules`, { start_date: addDays(today(), 5), capacity: 3 })).body.schedules[0];
  const s2 = (await call('admin', 'POST', `/trips/${t.id}/schedules`, { start_date: addDays(today(), 6), capacity: 3 })).body.schedules[1];
  const c = (await call('agent', 'POST', '/customers', { name: 'C2' })).body;
  assert.equal((await call('agent', 'POST', '/bookings', { type: 'trip', customer_id: c.id, trip_schedule_id: s1.id, quantity: 4 })).status, 409);
  assert.equal((await call('agent', 'POST', '/bookings', { type: 'trip', customer_id: c.id, trip_schedule_id: s1.id, quantity: 3 })).status, 201);
  const g = (await call('admin', 'POST', '/guides', { name: 'Guide' })).body;
  assert.equal((await call('agent', 'PUT', `/assignments/${s1.id}`, { guide_id: g.id })).status, 200);
  assert.equal((await call('agent', 'PUT', `/assignments/${s2.id}`, { guide_id: g.id })).status, 409); // overlaps 2-day trip
});
