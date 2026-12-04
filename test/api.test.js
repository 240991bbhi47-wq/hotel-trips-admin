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
test('front desk: check-in, charges, check-out, housekeeping, meal plan', async () => {
  const h = (await call('admin', 'POST', '/hotels', { name: 'FD Hotel', city: 'Cairo' })).body;
  const hr = (await call('admin', 'POST', `/hotels/${h.id}/rooms`, { name: 'Std', price: 100, total_rooms: 2, capacity: 2 })).body.rooms[0];
  const c = (await call('agent', 'POST', '/customers', { name: 'Guest', vip: 1, id_number: 'A99' })).body;
  assert.equal(c.vip, 1);
  const ci = addDays(today(), 1), co = addDays(today(), 3);
  const b = (await call('agent', 'POST', '/bookings', { type: 'hotel', customer_id: c.id, room_type_id: hr.id, check_in: ci, check_out: co, quantity: 1, status: 'confirmed', meal_plan: 'HB' })).body;
  assert.equal(b.meal_plan, 'HB');
  assert.equal((await call('agent', 'POST', `/bookings/${b.id}/checkin`)).status, 200); // allowed on confirmed
  assert.equal((await call('agent', 'POST', `/bookings/${b.id}/checkin`)).status, 409); // no double check-in
  assert.equal((await call('agent', 'POST', `/bookings/${b.id}/charges`, { label: 'Minibar', amount: 75 })).status, 201);
  assert.equal((await call('agent', 'POST', `/bookings/${b.id}/charges`, { label: '', amount: 10 })).status, 400);
  const det = (await call('agent', 'GET', `/bookings/${b.id}`)).body;
  assert.equal(det.charges.length, 1);
  assert.ok(det.checked_in_at);
  assert.equal((await call('agent', 'POST', `/bookings/${b.id}/checkout`)).status, 200);
  const after = (await call('agent', 'GET', `/bookings/${b.id}`)).body;
  assert.equal(after.status, 'completed');
  const rt = (await call('admin', 'GET', `/hotels/${h.id}`)).body.rooms[0];
  assert.equal(rt.hk_status, 'dirty'); // checkout flags the room for housekeeping
  assert.equal((await call('agent', 'PATCH', `/hotels/${h.id}/rooms/${hr.id}/hk`, { hk_status: 'clean' })).status, 200);
  assert.equal((await call('agent', 'PATCH', `/hotels/${h.id}/rooms/${hr.id}/hk`, { hk_status: 'nope' })).status, 400);
});
test('public site: availability search and guest reviews', async () => {
  const ci = addDays(today(), 40), co = addDays(today(), 42);
  const r = await fetch(base + `/api/public/search?check_in=${ci}&check_out=${co}&guests=2`).then(x => x.json());
  assert.ok(Array.isArray(r) && r.length > 0);
  assert.ok(r[0].rooms[0].stay_total > 0);
  assert.equal((await fetch(base + `/api/public/search?check_in=${co}&check_out=${ci}&guests=2`)).status, 400);
  assert.equal((await fetch(base + '/api/public/search?check_in=2026-01-01&check_out=2026-01-02&guests=99').then(x => x.json())).length, 0);
  assert.ok(Array.isArray(await fetch(base + '/api/public/reviews').then(x => x.json())));
});
test('customer accounts: register, login, my bookings, cancel, invoice', async () => {
  const p = (path, body, cookie) => fetch(base + '/api/public' + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(async r => ({ status: r.status, body: await r.json().catch(() => ({})), set: r.headers.get('set-cookie') }));
  assert.equal((await p('/register', { name: 'A', email: 'bad', password: 'x' })).status, 400);
  assert.equal((await p('/register', { name: 'A', email: 'me@c.io', password: 'short' })).status, 400);
  const reg = await p('/register', { name: 'Mona Guest', email: 'mona@c.io', password: 'Passw0rd!x', phone: '+201000000001' });
  assert.equal(reg.status, 201);
  const ck = reg.set.split(';')[0];
  assert.equal((await p('/register', { name: 'X', email: 'mona@c.io', password: 'Passw0rd!x' })).status, 409);
  assert.equal((await p('/login', { email: 'mona@c.io', password: 'wrong-pass' })).status, 401);
  const login = await p('/login', { email: 'mona@c.io', password: 'Passw0rd!x' });
  assert.equal(login.status, 200);
  assert.equal((await p('/me')).body.customer, null);
  assert.equal((await p('/me', null, ck)).body.customer.email, 'mona@c.io');
  const hotels = (await p('/hotels')).body, room = hotels[0].rooms[0];
  const ci = addDays(today(), 60), co = addDays(today(), 62);
  const bk = await p('/bookings', { type: 'hotel', room_type_id: room.id, check_in: ci, check_out: co, quantity: 1, customer: { name: 'Someone Else', email: 'other@x.io' } }, ck);
  assert.equal(bk.status, 201);
  const mine = await p('/me', null, ck);
  assert.equal(mine.body.bookings.length, 1);
  assert.equal(mine.body.bookings[0].ref, bk.body.ref);
  assert.equal((await p(`/invoice/${mine.body.bookings[0].id}?lang=ar`, null, ck)).status, 200);
  assert.equal((await p(`/bookings/${mine.body.bookings[0].id}/cancel`, {}, ck)).status, 200);
  assert.equal((await p(`/bookings/${mine.body.bookings[0].id}/cancel`, {}, ck)).status, 409);
  const other = await p('/register', { name: 'Other', email: 'o2@c.io', password: 'Passw0rd!x' });
  const ck2 = other.set.split(';')[0];
  assert.equal((await p(`/invoice/${mine.body.bookings[0].id}`, null, ck2)).status, 404);
});
test('rule-based booking assistant answers without any external AI service', async () => {
  const ask = (message, lang = 'ar') => fetch(base + '/api/public/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message, lang }) }).then(r => r.json());
  const hello = await ask('');
  assert.ok(hello.reply && hello.quick.length >= 4);
  const hotels = await ask('عايز فندق في القاهرة');
  assert.ok(/EGP/.test(hotels.reply));
  const prices = await ask('الأسعار كام؟');
  assert.ok(/EGP/.test(prices.reply) && !prices.reply.includes('{cur}'));
  const avail = await ask('متاح الليلة؟');
  assert.ok(avail.reply.length > 20);
  const trips = await ask('عندكم رحلات؟');
  assert.ok(trips.reply.length > 20);
  const en = await ask('how much is a room', 'en');
  assert.ok(/EGP/.test(en.reply));
  const fallback = await ask('blah blah random');
  assert.ok(fallback.reply.length > 10);
});

test('staff tasks: assign to a user, work it, and per-user permissions', async () => {
  const login = async (email) => {
    const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'Passw0rd!x' }) });
    return r.headers.get('set-cookie').split(';')[0];
  };
  // a housekeeping account: sees its own work, not the front office
  const hk = await call('admin', 'POST', '/users', { name: 'Cleaner', email: 'hk@t.io', password: 'Passw0rd!x', role: 'housekeeping', job_title: 'Housekeeping' });
  assert.equal(hk.status, 201, JSON.stringify(hk.body));
  cookie.hk = await login('hk@t.io');
  assert.equal((await call('hk', 'GET', '/tasks')).status, 200);
  assert.equal((await call('hk', 'GET', '/bookings')).status, 403);
  assert.equal((await call('hk', 'GET', '/users')).status, 403);

  // only an assigner may hand work to someone else
  assert.equal((await call('agent', 'POST', '/tasks', { title: 'x', assignee_id: hk.body.id })).status, 403);
  const t = await call('admin', 'POST', '/tasks', { title: 'Clean room 12', assignee_id: hk.body.id, category: 'housekeeping', priority: 'high', due_date: today() });
  assert.equal(t.status, 201, JSON.stringify(t.body));
  assert.equal(t.body.assignee_name, 'Cleaner');
  const mine = await call('hk', 'GET', '/tasks');
  assert.ok(mine.body.some(x => x.id === t.body.id));
  assert.equal((await call('agent', 'GET', '/tasks?scope=all')).status, 403);
  assert.ok(!(await call('agent', 'GET', '/tasks')).body.some(x => x.id === t.body.id));
  assert.equal((await call('agent', 'PATCH', `/tasks/${t.body.id}/status`, { status: 'done' })).status, 404);
  assert.equal((await call('hk', 'PATCH', `/tasks/${t.body.id}/status`, { status: 'done' })).status, 200);
  assert.equal((await call('hk', 'PATCH', `/tasks/${t.body.id}/status`, { status: 'nope' })).status, 400);
  assert.equal((await call('hk', 'PATCH', `/tasks/${t.body.id}/assign`, { assignee_id: hk.body.id })).status, 403);
  // the team view lists staff with their open task counts, without staff-page access
  const team = await call('hk', 'GET', '/tasks/team');
  assert.equal(team.status, 200);
  assert.ok(team.body.find(u => u.email === 'hk@t.io'));
  // a personal permission set replaces the role defaults for that one user
  assert.equal((await call('admin', 'GET', '/users/catalog')).status, 200);
  const agentId = (await call('admin', 'GET', '/users')).body.find(u => u.email === 'agent@t.io').id;
  assert.equal((await call('admin', 'PATCH', `/users/${agentId}/perms`, { perms: { reports: ['read'] } })).status, 200);
  assert.equal((await call('agent', 'GET', '/reports/sales')).status, 200);
  assert.equal((await call('agent', 'GET', '/customers')).status, 403);
  assert.equal((await call('agent', 'GET', '/auth/me')).body.perms.reports[0], 'read');
  assert.equal((await call('admin', 'PATCH', `/users/${agentId}/perms`, { perms: null })).status, 200);
  assert.equal((await call('agent', 'GET', '/customers')).status, 200);
  // an admin cannot lock themselves out
  const adminId = (await call('admin', 'GET', '/users')).body.find(u => u.email === 'admin@t.io').id;
  assert.equal((await call('admin', 'PATCH', `/users/${adminId}/perms`, { perms: {} })).status, 409);
  assert.equal((await call('admin', 'DELETE', `/tasks/${t.body.id}`)).status, 200);
});
