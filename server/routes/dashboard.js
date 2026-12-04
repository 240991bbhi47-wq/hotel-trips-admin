const r = require('express').Router();
const db = require('../db');
const { need } = require('../auth');
const { today, addDays } = require('../lib');

r.get('/', need('dashboard', 'read'), (req, res) => {
  const t = today();
  const revenue = db.get(`SELECT COALESCE(SUM(CASE status WHEN 'paid' THEN amount WHEN 'refunded' THEN -amount ELSE 0 END),0) n FROM payments`).n;
  const cnt = Object.fromEntries(db.all('SELECT status, COUNT(*) n FROM bookings GROUP BY status').map(x => [x.status, x.n]));
  const active = (cnt.pending || 0) + (cnt.confirmed || 0);
  const occupancy = db.all(`SELECT h.id, h.name, h.name_ar,
      COALESCE((SELECT SUM(total_rooms) FROM room_types WHERE hotel_id=h.id),0) total,
      COALESCE((SELECT SUM(b.quantity) FROM bookings b JOIN room_types rt ON rt.id=b.room_type_id
        WHERE rt.hotel_id=h.id AND b.type='hotel' AND b.status IN ('pending','confirmed') AND b.check_in<=? AND b.check_out>?),0) occupied
    FROM hotels h WHERE h.active=1 ORDER BY h.name`, t, t)
    .map(h => ({ ...h, rate: h.total ? Math.round(h.occupied * 100 / h.total) : 0 }));
  const topTrips = db.all(`SELECT tr.id, tr.title, tr.title_ar, COALESCE(SUM(b.quantity),0) seats, COUNT(b.id) bookings
    FROM trips tr LEFT JOIN trip_schedules s ON s.trip_id=tr.id
    LEFT JOIN bookings b ON b.trip_schedule_id=s.id AND b.status IN ('pending','confirmed','completed')
    GROUP BY tr.id ORDER BY seats DESC LIMIT 5`);
  const months = [];
  const d = new Date(); d.setUTCDate(1);
  for (let i = 5; i >= 0; i--) { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)); months.push(x.toISOString().slice(0, 7)); }
  const rev = Object.fromEntries(db.all(`SELECT substr(created_at,1,7) m, SUM(CASE status WHEN 'paid' THEN amount WHEN 'refunded' THEN -amount ELSE 0 END) n FROM payments GROUP BY m`).map(x => [x.m, x.n]));
  const recent = db.all(`SELECT b.id,b.ref,b.type,b.status,b.total,b.created_at,c.name customer FROM bookings b JOIN customers c ON c.id=b.customer_id ORDER BY b.id DESC LIMIT 6`);
  res.json({
    revenue, bookings: { active, cancelled: cnt.cancelled || 0, pending: cnt.pending || 0, confirmed: cnt.confirmed || 0, completed: cnt.completed || 0, total: Object.values(cnt).reduce((a, b) => a + b, 0) },
    occupancy, topTrips, revenueByMonth: months.map(m => ({ month: m, revenue: rev[m] || 0 })), recent,
    counts: { hotels: db.get('SELECT COUNT(*) n FROM hotels').n, trips: db.get('SELECT COUNT(*) n FROM trips').n, customers: db.get('SELECT COUNT(*) n FROM customers').n },
  });
});
module.exports = r;
