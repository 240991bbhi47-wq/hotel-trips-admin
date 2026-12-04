const r = require('express').Router();
const db = require('../db');
const { need, audit, can } = require('../auth');
const { roomsFree, today, addDays } = require('../lib');

const str = (v, max = 2000) => (v == null ? null : String(v).trim().slice(0, max));
function hotelBody(b) {
  const name = str(b.name, 200), city = str(b.city, 100);
  if (!name || !city) throw { status: 400, error: 'name_and_city_required' };
  const stars = Number(b.stars || 3);
  if (!(stars >= 1 && stars <= 5)) throw { status: 400, error: 'invalid_stars' };
  return [name, str(b.name_ar, 200), city, str(b.country, 100) || 'Egypt', str(b.address, 300), stars,
    str(b.description), str(b.description_ar), str(b.amenities, 500), str(b.image, 500), b.active === 0 || b.active === false ? 0 : 1];
}
function roomBody(b) {
  const name = str(b.name, 150);
  const price = Number(b.price), total = Number(b.total_rooms), cap = Number(b.capacity || 2);
  if (!name || !(price >= 0) || !Number.isInteger(total) || total < 0 || !Number.isInteger(cap) || cap < 1) throw { status: 400, error: 'invalid_room' };
  return [name, str(b.name_ar, 150), str(b.description), cap, price, total, str(b.amenities, 500), str(b.image, 500)];
}
function withRooms(h) {
  const t = today(), tm = addDays(t, 1);
  const rooms = db.all('SELECT * FROM room_types WHERE hotel_id=? ORDER BY price', h.id)
    .map(rt => ({ ...rt, available_now: roomsFree(rt.id, t, tm) }));
  return { ...h, rooms };
}

r.get('/', need('hotels', 'read'), (req, res) => {
  const hs = db.all('SELECT * FROM hotels ORDER BY id DESC').map(withRooms);
  res.json(hs);
});
r.get('/:id', need('hotels', 'read'), (req, res) => {
  const h = db.get('SELECT * FROM hotels WHERE id=?', req.params.id);
  if (!h) return res.status(404).json({ error: 'not_found' });
  res.json(withRooms(h));
});
r.post('/', need('hotels', 'write'), (req, res) => {
  const v = hotelBody(req.body);
  const info = db.run(`INSERT INTO hotels(name,name_ar,city,country,address,stars,description,description_ar,amenities,image,active) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, ...v);
  audit(req, 'create', 'hotel', Number(info.lastInsertRowid));
  res.status(201).json(withRooms(db.get('SELECT * FROM hotels WHERE id=?', info.lastInsertRowid)));
});
r.put('/:id', need('hotels', 'write'), (req, res) => {
  if (!db.get('SELECT id FROM hotels WHERE id=?', req.params.id)) return res.status(404).json({ error: 'not_found' });
  const v = hotelBody(req.body);
  db.run(`UPDATE hotels SET name=?,name_ar=?,city=?,country=?,address=?,stars=?,description=?,description_ar=?,amenities=?,image=?,active=? WHERE id=?`, ...v, req.params.id);
  audit(req, 'update', 'hotel', Number(req.params.id));
  res.json(withRooms(db.get('SELECT * FROM hotels WHERE id=?', req.params.id)));
});
r.delete('/:id', need('hotels', 'write'), (req, res) => {
  const used = db.get(`SELECT COUNT(*) n FROM bookings b JOIN room_types rt ON rt.id=b.room_type_id WHERE rt.hotel_id=?`, req.params.id).n;
  if (used) return res.status(409).json({ error: 'has_bookings' });
  db.run('DELETE FROM hotels WHERE id=?', req.params.id);
  audit(req, 'delete', 'hotel', Number(req.params.id));
  res.json({ ok: true });
});

// rooms
r.post('/:id/rooms', need('hotels', 'write'), (req, res) => {
  if (!db.get('SELECT id FROM hotels WHERE id=?', req.params.id)) return res.status(404).json({ error: 'not_found' });
  const v = roomBody(req.body);
  const info = db.run(`INSERT INTO room_types(hotel_id,name,name_ar,description,capacity,price,total_rooms,amenities,image) VALUES (?,?,?,?,?,?,?,?,?)`, req.params.id, ...v);
  audit(req, 'create', 'room_type', Number(info.lastInsertRowid));
  res.status(201).json(withRooms(db.get('SELECT * FROM hotels WHERE id=?', req.params.id)));
});
r.put('/:id/rooms/:rid', need('hotels', 'write'), (req, res) => {
  const rt = db.get('SELECT * FROM room_types WHERE id=? AND hotel_id=?', req.params.rid, req.params.id);
  if (!rt) return res.status(404).json({ error: 'not_found' });
  const v = roomBody(req.body);
  db.run(`UPDATE room_types SET name=?,name_ar=?,description=?,capacity=?,price=?,total_rooms=?,amenities=?,image=? WHERE id=?`, ...v, rt.id);
  audit(req, 'update', 'room_type', rt.id);
  res.json(withRooms(db.get('SELECT * FROM hotels WHERE id=?', req.params.id)));
});
// housekeeping status per room type: clean / dirty / maintenance
r.patch('/:id/rooms/:rid/hk', (req, res, next) => (can(req.user, 'housekeeping', 'write') || can(req.user, 'hotels', 'write') || can(req.user, 'bookings', 'write')) ? next() : res.status(403).json({ error: 'forbidden' }), (req, res) => {
  const rt = db.get('SELECT id FROM room_types WHERE id=? AND hotel_id=?', req.params.rid, req.params.id);
  if (!rt) return res.status(404).json({ error: 'not_found' });
  if (!['clean', 'dirty', 'maintenance'].includes(req.body.hk_status)) return res.status(400).json({ error: 'invalid_hk' });
  db.run('UPDATE room_types SET hk_status=? WHERE id=?', req.body.hk_status, rt.id);
  audit(req, 'hk:' + req.body.hk_status, 'room_type', rt.id);
  res.json({ ok: true });
});
r.delete('/:id/rooms/:rid', need('hotels', 'write'), (req, res) => {
  const used = db.get('SELECT COUNT(*) n FROM bookings WHERE room_type_id=?', req.params.rid).n;
  if (used) return res.status(409).json({ error: 'has_bookings' });
  db.run('DELETE FROM room_types WHERE id=? AND hotel_id=?', req.params.rid, req.params.id);
  audit(req, 'delete', 'room_type', Number(req.params.rid));
  res.json(withRooms(db.get('SELECT * FROM hotels WHERE id=?', req.params.id)));
});
module.exports = r;
module.exports.withRooms = withRooms;
