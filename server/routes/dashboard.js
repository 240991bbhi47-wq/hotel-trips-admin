const r = require('express').Router();
const db = require('../db');
const { need, can } = require('../auth');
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
  // front-desk: arrivals and departures today (hotel bookings)
  const FRONT = `SELECT b.id,b.ref,b.status,b.quantity,b.check_in,b.check_out,b.checked_in_at,c.name customer,h.name hotel_name,h.name_ar hotel_name_ar,rt.name room_name,rt.name_ar room_name_ar
    FROM bookings b JOIN customers c ON c.id=b.customer_id JOIN room_types rt ON rt.id=b.room_type_id JOIN hotels h ON h.id=rt.hotel_id
    WHERE b.type='hotel' AND b.status IN ('pending','confirmed')`;
  const arrivals = db.all(`${FRONT} AND b.check_in=? ORDER BY b.id DESC LIMIT 12`, t);
  const departures = db.all(`${FRONT} AND b.check_out=? ORDER BY b.id DESC LIMIT 12`, t);
  // big-hotel KPIs over the last 30 days: ADR (avg daily rate) and RevPAR (revenue per available room)
  const since = addDays(t, -30);
  const hs = db.get(`SELECT COALESCE(SUM(b.total),0) rev, COALESCE(SUM(b.quantity*(julianday(b.check_out)-julianday(b.check_in))),0) nights
    FROM bookings b WHERE b.type='hotel' AND b.status<>'cancelled' AND b.check_in>=?`, since);
  const totRooms = db.get('SELECT COALESCE(SUM(total_rooms),0) n FROM room_types rt JOIN hotels h ON h.id=rt.hotel_id WHERE h.active=1').n;
  const adr = hs.nights ? hs.rev / hs.nights : 0;
  const occRate = totRooms ? hs.nights / (totRooms * 30) : 0;
  // the signed-in user's own work list
  const myTasks = db.all(`SELECT id,title,status,priority,due_date,category FROM tasks
    WHERE assignee_id=? AND status IN ('open','in_progress')
    ORDER BY CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,
      COALESCE(due_date,'9999-12-31'), id DESC LIMIT 6`, req.user.id);
  const tc = db.get(`SELECT SUM(CASE WHEN status IN ('open','in_progress') THEN 1 ELSE 0 END) open,
    SUM(CASE WHEN status IN ('open','in_progress') AND due_date IS NOT NULL AND due_date<? THEN 1 ELSE 0 END) overdue,
    SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) done FROM tasks WHERE assignee_id=?`, t, req.user.id) || {};
  res.json({
    finance: can(req.user, 'payments', 'read'),
    myTasks, myTaskCounts: { open: tc.open || 0, overdue: tc.overdue || 0, done: tc.done || 0 },
    revenue, bookings: { active, cancelled: cnt.cancelled || 0, pending: cnt.pending || 0, confirmed: cnt.confirmed || 0, completed: cnt.completed || 0, total: Object.values(cnt).reduce((a, b) => a + b, 0) },
    occupancy, topTrips, revenueByMonth: months.map(m => ({ month: m, revenue: rev[m] || 0 })), recent, arrivals, departures,
    kpis: { adr, revpar: adr * occRate, occRate, roomNights: hs.nights },
    counts: { hotels: db.get('SELECT COUNT(*) n FROM hotels').n, trips: db.get('SELECT COUNT(*) n FROM trips').n, customers: db.get('SELECT COUNT(*) n FROM customers').n },
  });
});
module.exports = r;
