const db = require('./db');

const dayList = (from, to) => {
  const out = []; const d = new Date(from + 'T00:00:00Z'); const e = new Date(to + 'T00:00:00Z');
  for (; d < e; d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
};
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// rooms of a type already taken on a given night (pending + confirmed)
function bookedOnNight(roomTypeId, night, excludeId = 0) {
  return db.get(`SELECT COALESCE(SUM(quantity),0) n FROM bookings
    WHERE type='hotel' AND room_type_id=? AND status IN ('pending','confirmed')
    AND check_in<=? AND check_out>? AND id<>?`, roomTypeId, night, night, excludeId).n;
}
// minimum rooms free across all nights of a stay
function roomsFree(roomTypeId, ci, co, excludeId = 0) {
  const rt = db.get('SELECT total_rooms FROM room_types WHERE id=?', roomTypeId);
  if (!rt) return 0;
  let min = rt.total_rooms;
  for (const n of dayList(ci, co)) min = Math.min(min, rt.total_rooms - bookedOnNight(roomTypeId, n, excludeId));
  return Math.max(0, min);
}
function seatsBooked(scheduleId, excludeId = 0) {
  return db.get(`SELECT COALESCE(SUM(quantity),0) n FROM bookings
    WHERE type='trip' AND trip_schedule_id=? AND status IN ('pending','confirmed','completed') AND id<>?`, scheduleId, excludeId).n;
}
function seatsFree(scheduleId, excludeId = 0) {
  const s = db.get('SELECT capacity FROM trip_schedules WHERE id=?', scheduleId);
  return s ? Math.max(0, s.capacity - seatsBooked(scheduleId, excludeId)) : 0;
}
const newRef = (type) => (type === 'hotel' ? 'H' : 'T') + '-' + require('crypto').randomBytes(4).toString('hex').toUpperCase();

// Price + availability check; throws {status,msg} on failure
function priceBooking(b, excludeId = 0) {
  const qty = Number(b.quantity || 1);
  if (!Number.isInteger(qty) || qty < 1) throw { status: 400, error: 'invalid_quantity' };
  if (b.type === 'hotel') {
    const rt = db.get('SELECT * FROM room_types WHERE id=?', b.room_type_id);
    if (!rt) throw { status: 400, error: 'room_type_not_found' };
    if (!/^\d{4}-\d\d-\d\d$/.test(b.check_in || '') || !/^\d{4}-\d\d-\d\d$/.test(b.check_out || '') || b.check_out <= b.check_in)
      throw { status: 400, error: 'invalid_dates' };
    if (dayList(b.check_in, b.check_out).length > 90) throw { status: 400, error: 'stay_too_long' };
    const active = ['pending', 'confirmed'].includes(b.status || 'pending');
    if (active && roomsFree(rt.id, b.check_in, b.check_out, excludeId) < qty) throw { status: 409, error: 'no_availability' };
    return rt.price * qty * dayList(b.check_in, b.check_out).length;
  }
  const sc = db.get('SELECT s.*, t.price AS tprice FROM trip_schedules s JOIN trips t ON t.id=s.trip_id WHERE s.id=?', b.trip_schedule_id);
  if (!sc) throw { status: 400, error: 'schedule_not_found' };
  if (['pending', 'confirmed'].includes(b.status || 'pending') && seatsFree(sc.id, excludeId) < qty) throw { status: 409, error: 'no_seats' };
  return (sc.price ?? sc.tprice) * qty;
}
const paidFor = (id) => db.get(`SELECT COALESCE(SUM(CASE status WHEN 'paid' THEN amount WHEN 'refunded' THEN -amount ELSE 0 END),0) n FROM payments WHERE booking_id=?`, id).n;
module.exports = { dayList, today, addDays, roomsFree, seatsFree, seatsBooked, bookedOnNight, newRef, priceBooking, paidFor };
