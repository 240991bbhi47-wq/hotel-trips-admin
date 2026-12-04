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

// seasonal multiplier for one night / one date (rules stack additively)
function ruleFactor(target, targetId, allTarget, date) {
  const r = db.get(`SELECT COALESCE(SUM(percent),0) p FROM price_rules WHERE active=1 AND start_date<=? AND end_date>=?
    AND ((target=? AND target_id=?) OR target=?)`, date, date, target, targetId, allTarget);
  return Math.max(0, 1 + r.p / 100);
}
function checkCoupon(code, subtotal, type) {
  const c = db.get('SELECT * FROM coupons WHERE code=? COLLATE NOCASE', String(code).trim());
  if (!c || !c.active) throw { status: 400, error: 'coupon_invalid' };
  const td = today();
  if ((c.valid_from && td < c.valid_from) || (c.valid_to && td > c.valid_to)) throw { status: 400, error: 'coupon_expired' };
  if (c.applies_to !== 'any' && c.applies_to !== type) throw { status: 400, error: 'coupon_not_applicable' };
  if (subtotal < c.min_total) throw { status: 400, error: 'coupon_min_total' };
  if (c.max_uses != null && db.get("SELECT COUNT(*) n FROM bookings WHERE coupon_code=? COLLATE NOCASE AND status<>'cancelled'", c.code).n >= c.max_uses) throw { status: 400, error: 'coupon_used_up' };
  const d = c.type === 'percent' ? subtotal * Math.min(c.value, 100) / 100 : Math.min(c.value, subtotal);
  return { code: c.code, discount: Math.round(d * 100) / 100 };
}
// Price + availability check; returns {subtotal, discount, total, coupon_code}; throws {status,error}
function priceDetail(b, excludeId = 0) {
  const qty = Number(b.quantity || 1);
  if (!Number.isInteger(qty) || qty < 1) throw { status: 400, error: 'invalid_quantity' };
  let subtotal;
  if (b.type === 'hotel') {
    const rt = db.get('SELECT * FROM room_types WHERE id=?', b.room_type_id);
    if (!rt) throw { status: 400, error: 'room_type_not_found' };
    if (!/^\d{4}-\d\d-\d\d$/.test(b.check_in || '') || !/^\d{4}-\d\d-\d\d$/.test(b.check_out || '') || b.check_out <= b.check_in)
      throw { status: 400, error: 'invalid_dates' };
    const nights = dayList(b.check_in, b.check_out);
    if (nights.length > 90) throw { status: 400, error: 'stay_too_long' };
    if (['pending', 'confirmed'].includes(b.status || 'pending') && roomsFree(rt.id, b.check_in, b.check_out, excludeId) < qty) throw { status: 409, error: 'no_availability' };
    subtotal = nights.reduce((a, n) => a + rt.price * ruleFactor('room_type', rt.id, 'all_hotels', n), 0) * qty;
  } else {
    const sc = db.get('SELECT s.*, t.price AS tprice, t.id AS tid FROM trip_schedules s JOIN trips t ON t.id=s.trip_id WHERE s.id=?', b.trip_schedule_id);
    if (!sc) throw { status: 400, error: 'schedule_not_found' };
    if (['pending', 'confirmed'].includes(b.status || 'pending') && seatsFree(sc.id, excludeId) < qty) throw { status: 409, error: 'no_seats' };
    subtotal = (sc.price ?? sc.tprice) * ruleFactor('trip', sc.tid, 'all_trips', sc.start_date) * qty;
  }
  subtotal = Math.round(subtotal * 100) / 100;
  let discount = 0, coupon_code = null;
  if (b.coupon_code && String(b.coupon_code).trim()) { const c = checkCoupon(b.coupon_code, subtotal, b.type); discount = c.discount; coupon_code = c.code; }
  return { subtotal, discount, total: Math.round((subtotal - discount) * 100) / 100, coupon_code };
}
const priceBooking = (b, excludeId = 0) => priceDetail(b, excludeId).total;
const paidFor = (id) => db.get(`SELECT COALESCE(SUM(CASE status WHEN 'paid' THEN amount WHEN 'refunded' THEN -amount ELSE 0 END),0) n FROM payments WHERE booking_id=?`, id).n;
module.exports = { priceDetail, checkCoupon, ruleFactor, dayList, today, addDays, roomsFree, seatsFree, seatsBooked, bookedOnNight, newRef, priceBooking, paidFor };
