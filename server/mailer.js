// Email notifications for customers (booking confirmed / cancelled / received).
// Configure with environment variables. If SMTP_HOST is not set, emails are NOT sent (they are logged only).
//   SMTP_HOST, SMTP_PORT (587), SMTP_SECURE (true for 465), SMTP_USER, SMTP_PASS, MAIL_FROM, COMPANY_NAME
const nodemailer = require('nodemailer');
const db = require('./db');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let transport = null;
function getTransport() {
  if (!process.env.SMTP_HOST) return null;
  if (!transport) transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
  return transport;
}
const TXT = {
  received: ['We received your booking', 'استلمنا طلب الحجز', 'Your booking is waiting for confirmation.', 'حجزك في انتظار التأكيد.'],
  confirmed: ['Your booking is confirmed', 'تم تأكيد حجزك', 'Your booking is confirmed. We look forward to hosting you.', 'تم تأكيد حجزك. نتشرف باستقبالك.'],
  cancelled: ['Your booking was cancelled', 'تم إلغاء حجزك', 'Your booking was cancelled. Contact us if this is a mistake.', 'تم إلغاء حجزك. تواصل معنا لو ده بالخطأ.'],
};
async function notifyBooking(id, kind) {
  try {
    const b = db.get(`SELECT b.ref,b.type,b.total,b.check_in,b.check_out,b.quantity, c.name, c.email, h.name hotel, rt.name room, t.title trip, s.start_date
      FROM bookings b JOIN customers c ON c.id=b.customer_id LEFT JOIN room_types rt ON rt.id=b.room_type_id LEFT JOIN hotels h ON h.id=rt.hotel_id
      LEFT JOIN trip_schedules s ON s.id=b.trip_schedule_id LEFT JOIN trips t ON t.id=s.trip_id WHERE b.id=?`, id);
    if (!b || !b.email) return;
    const x = TXT[kind]; const item = b.type === 'hotel' ? `${b.hotel} - ${b.room} (${b.check_in} → ${b.check_out})` : `${b.trip} (${b.start_date})`;
    const html = `<div style="font-family:Arial,sans-serif;max-width:520px"><h2>${x[0]}</h2><p>${esc(b.name)},</p><p>${x[2]}</p><p><b>${esc(b.ref)}</b><br>${esc(item)}<br>${b.quantity} × · ${b.total}</p>
      <hr><div dir="rtl" style="text-align:right"><h2>${x[1]}</h2><p>${esc(b.name)}،</p><p>${x[3]}</p><p><b>${esc(b.ref)}</b></p></div></div>`;
    const tr = getTransport();
    if (!tr) { console.log(`[mail disabled] ${kind} -> ${b.email} (${b.ref})`); return; }
    await tr.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to: b.email, subject: `${x[0]} / ${x[1]} - ${b.ref}`, html });
  } catch (e) { console.error('mail error:', e.message); }
}
module.exports = { notifyBooking };
