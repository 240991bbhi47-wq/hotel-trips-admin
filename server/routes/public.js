// Read + booking API for a future customer website. Same database => changes in the admin show up instantly.
const r = require('express').Router();
const db = require('../db');
const { withRooms } = require('./hotels');
const { withSchedules } = require('./trips');
const { priceDetail, newRef, roomsFree, dayList, today, addDays } = require('../lib');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { secret } = require('../auth');
const { invoiceHtml } = require('./documents');

// ---- customer accounts (separate from staff users) ----
const cookieName = 'ctoken';
const readCookie = (req, name) => { const h = req.headers.cookie || ''; const m = h.split(';').map(s => s.trim()).find(s => s.startsWith(name + '=')); return m ? decodeURIComponent(m.slice(name.length + 1)) : null; };
function currentCustomer(req) {
  const tok = readCookie(req, cookieName);
  if (!tok) return null;
  try { const d = jwt.verify(tok, secret()); return db.get('SELECT id,name,email,phone,nationality,id_number,vip,created_at FROM customers WHERE id=?', d.cid) || null; } catch { return null; }
}
const setCustomerCookie = (res, cid) => res.cookie(cookieName, jwt.sign({ cid }, secret(), { expiresIn: '30d' }),
  { httpOnly: true, sameSite: 'strict', secure: process.env.COOKIE_SECURE === 'true', maxAge: 30 * 24 * 3600 * 1000, path: '/' });
const digits = (v) => String(v || '').replace(/\D/g, '');
const MY_SELECT = `SELECT b.id,b.ref,b.type,b.status,b.check_in,b.check_out,b.quantity,b.total,b.meal_plan,b.checked_in_at,b.checked_out_at,b.created_at,
  h.name hotel_name,h.name_ar hotel_name_ar,rt.name room_name,rt.name_ar room_name_ar,
  tr.title trip_title,tr.title_ar trip_title_ar,s.start_date trip_date,
  (SELECT COALESCE(SUM(CASE status WHEN 'paid' THEN amount WHEN 'refunded' THEN -amount ELSE 0 END),0) FROM payments WHERE booking_id=b.id) paid,
  (SELECT COALESCE(SUM(amount),0) FROM charges WHERE booking_id=b.id) charges
  FROM bookings b LEFT JOIN room_types rt ON rt.id=b.room_type_id LEFT JOIN hotels h ON h.id=rt.hotel_id
  LEFT JOIN trip_schedules s ON s.id=b.trip_schedule_id LEFT JOIN trips tr ON tr.id=s.trip_id`;
const myBookings = (cid) => db.all(`${MY_SELECT} WHERE b.customer_id=? ORDER BY b.id DESC LIMIT 200`, cid);

r.get('/me', (req, res) => {
  const c = currentCustomer(req);
  if (!c) return res.json({ customer: null });
  res.json({ customer: c, bookings: myBookings(c.id) });
});
r.post('/register', (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim().slice(0, 150), email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const phone = String(b.phone || '').trim().slice(0, 40), pass = String(b.password || '');
  if (!name) return res.status(400).json({ error: 'name_required' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'invalid_email' });
  if (pass.length < 8) return res.status(400).json({ error: 'weak_password' });
  const existing = db.get('SELECT * FROM customers WHERE lower(email)=?', email);
  if (existing && existing.password_hash) return res.status(409).json({ error: 'email_taken' });
  if (existing) {
    const hasBookings = db.get('SELECT COUNT(*) n FROM bookings WHERE customer_id=?', existing.id).n > 0;
    if (hasBookings && digits(existing.phone) && digits(existing.phone) !== digits(phone)) return res.status(409).json({ error: 'account_exists' });
    db.run('UPDATE customers SET name=?,phone=COALESCE(NULLIF(?,\'\'),phone),password_hash=? WHERE id=?', name, phone, bcrypt.hashSync(pass, 10), existing.id);
    setCustomerCookie(res, existing.id);
    return res.status(201).json({ customer: db.get('SELECT id,name,email,phone FROM customers WHERE id=?', existing.id) });
  }
  const id = Number(db.run('INSERT INTO customers(name,email,phone,password_hash) VALUES (?,?,?,?)', name, email, phone || null, bcrypt.hashSync(pass, 10)).lastInsertRowid);
  setCustomerCookie(res, id);
  res.status(201).json({ customer: db.get('SELECT id,name,email,phone FROM customers WHERE id=?', id) });
});
r.post('/login', (req, res) => {
  const email = String((req.body || {}).email || '').trim().toLowerCase(), pass = String((req.body || {}).password || '');
  const c = db.get('SELECT * FROM customers WHERE lower(email)=?', email);
  if (!c || !c.password_hash || !bcrypt.compareSync(pass, c.password_hash)) return res.status(401).json({ error: 'invalid_credentials' });
  setCustomerCookie(res, c.id);
  res.json({ customer: { id: c.id, name: c.name, email: c.email, phone: c.phone } });
});
r.post('/logout', (req, res) => { res.clearCookie(cookieName, { path: '/' }); res.json({ ok: true }); });
r.post('/bookings/:id/cancel', (req, res) => {
  const c = currentCustomer(req);
  if (!c) return res.status(401).json({ error: 'unauthenticated' });
  const b = db.get('SELECT * FROM bookings WHERE id=? AND customer_id=?', req.params.id, c.id);
  if (!b) return res.status(404).json({ error: 'not_found' });
  if (b.status !== 'pending') return res.status(409).json({ error: 'cannot_cancel' });
  db.run("UPDATE bookings SET status='cancelled' WHERE id=?", b.id);
  res.json({ ok: true });
});
r.get('/invoice/:id', (req, res) => {
  const c = currentCustomer(req);
  if (!c) return res.status(401).send('Unauthorized');
  const b = db.get(`${require('./bookings').SELECT} WHERE b.id=? AND b.customer_id=?`, req.params.id, c.id);
  if (!b) return res.status(404).send('Not found');
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'").type('html').send(invoiceHtml(b, req.query.lang));
});
const { notifyBooking } = require('../mailer');

r.get('/hotels', (req, res) => res.json(db.all('SELECT * FROM hotels WHERE active=1 ORDER BY name').map(withRooms)));
// availability search: room types free for the whole stay, priced for the dates
r.get('/search', (req, res) => {
  const { check_in, check_out } = req.query, guests = Math.max(1, Number(req.query.guests || 1));
  if (!/^\d{4}-\d\d-\d\d$/.test(check_in || '') || !/^\d{4}-\d\d-\d\d$/.test(check_out || '') || check_out <= check_in)
    return res.status(400).json({ error: 'invalid_dates' });
  if (dayList(check_in, check_out).length > 30) return res.status(400).json({ error: 'stay_too_long' });
  const out = [];
  for (const h of db.all('SELECT * FROM hotels WHERE active=1 ORDER BY name')) {
    const rooms = db.all('SELECT * FROM room_types WHERE hotel_id=? AND capacity>=? ORDER BY price', h.id, guests)
      .map(rt => ({ ...rt, free: roomsFree(rt.id, check_in, check_out) })).filter(rt => rt.free > 0)
      .map(rt => { try { return { ...rt, stay_total: priceDetail({ type: 'hotel', room_type_id: rt.id, check_in, check_out, quantity: 1, status: 'pending' }).total }; } catch { return null; } }).filter(Boolean);
    if (rooms.length) out.push({ ...h, rooms });
  }
  res.json(out);
});
// latest approved guest reviews for the public site
r.get('/reviews', (req, res) => {
  res.json(db.all(`SELECT rv.rating, rv.comment, rv.created_at, substr(c.name,1,instr(c.name||' ',' ')-1) guest,
      CASE rv.target_type WHEN 'hotel' THEN (SELECT COALESCE(name_ar,name) FROM hotels WHERE id=rv.target_id) ELSE (SELECT COALESCE(title_ar,title) FROM trips WHERE id=rv.target_id) END target,
      CASE rv.target_type WHEN 'hotel' THEN (SELECT name FROM hotels WHERE id=rv.target_id) ELSE (SELECT title FROM trips WHERE id=rv.target_id) END target_en
    FROM reviews rv JOIN customers c ON c.id=rv.customer_id
    WHERE rv.kind='review' AND rv.status='open' AND rv.rating>=4 AND rv.comment IS NOT NULL ORDER BY rv.id DESC LIMIT 9`));
});
r.get('/trips', (req, res) => res.json(db.all('SELECT * FROM trips WHERE active=1 ORDER BY title').map(withSchedules)));
r.post('/quote', (req, res) => {
  try { res.json({ ok: true, ...priceDetail({ ...(req.body || {}), status: 'pending' }) }); }
  catch (e) { if (e.status) return res.json({ ok: false, error: e.error }); throw e; }
});
r.post('/bookings', (req, res) => {
  const b = req.body || {};
  if (!['hotel', 'trip'].includes(b.type)) return res.status(400).json({ error: 'invalid_type' });
  const name = String(b.customer?.name || '').trim().slice(0, 150), phone = String(b.customer?.phone || '').trim().slice(0, 40), email = String(b.customer?.email || '').trim().slice(0, 200);
  if (!name || (!phone && !email)) return res.status(400).json({ error: 'customer_required' });
  const me = currentCustomer(req);
  const id = db.tx(() => {
    const status = 'pending';
    const pd = priceDetail({ ...b, status });
    let c = me ? { id: me.id } : (email ? db.get('SELECT id FROM customers WHERE email=?', email) : null);
    const cid = c ? c.id : Number(db.run('INSERT INTO customers(name,email,phone) VALUES (?,?,?)', name, email || null, phone || null).lastInsertRowid);
    return Number(db.run(`INSERT INTO bookings(ref,customer_id,type,room_type_id,trip_schedule_id,check_in,check_out,quantity,subtotal,discount,coupon_code,total,status,source) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      newRef(b.type), cid, b.type, b.type === 'hotel' ? b.room_type_id : null, b.type === 'trip' ? b.trip_schedule_id : null,
      b.type === 'hotel' ? b.check_in : null, b.type === 'hotel' ? b.check_out : null, Number(b.quantity || 1), pd.subtotal, pd.discount, pd.coupon_code, pd.total, status, 'website').lastInsertRowid);
  });
  const bk = db.get('SELECT ref,status,total FROM bookings WHERE id=?', id);
  notifyBooking(id, 'received');
  res.status(201).json(bk);
});
module.exports = r;

// ---------------- rule-based booking assistant (no external AI service) ----------------
const CHAT_T = {
  ar: {
    hello: 'أهلاً بيك 👋 أنا مساعد الحجز. أقدر أساعدك في الفنادق والأسعار والتوفر والرحلات والحجز. اسألني أو اختار من الاقتراحات.',
    hotels_all: 'عندنا {n} فنادق في {cities}. أرخص ليلة تبدأ من {min} {cur}. تحب أعرض فنادق مدينة معينة؟',
    hotels_city: 'في {city} عندنا: {list}. الأسعار من {min} {cur} لليلة.',
    hotels_none_city: 'مفيش فندق في {city} حاليًا. المدن المتاحة: {cities}.',
    trips_list: 'عندنا {n} رحلة: {list}. الأسعار من {min} {cur} للفرد.',
    price_rooms: 'أسعار الغرف من {min} {cur} لليلة، وأعلى سعر {max} {cur}. الأسعار بتتغير في المواسم، والسعر النهائي بيظهر في البحث بالتواريخ.',
    price_trips: 'الرحلات تبدأ من {min} {cur} للفرد. أطول رحلة {days} يوم.',
    availability: 'التوفر الليلة: {list}. لو عندك تواريخ محددة اكتبها في خانة البحث فوق وهتشوف المتاح بس.',
    availability_none: 'مفيش غرف متاحة الليلة. جرّب تواريخ تانية من البحث فوق.',
    how_book: 'الحجز بسيط: اختار التواريخ وعدد الضيوف من البحث فوق → اختار الفندق والغرفة → اكتب اسمك وتليفونك → هيوصلك رقم حجز، وفريقنا يأكد الحجز. الدفع عند الوصول.',
    cancel: 'لو عندك حساب على الموقع، ادخل "حسابي" وهتلاقي زر إلغاء الطلب لأي حجز لسه قيد الانتظار. لو الحجز مؤكد كلّمنا.',
    invoice: 'الفاتورة موجودة في "حسابي" تحت كل حجز، وبتفتح جاهزة للطباعة أو الحفظ PDF.',
    reviews: 'آراء ضيوفنا معروضة في الصفحة تحت قسم "آراء ضيوفنا" بتقييمات حقيقية من النظام.',
    meals: 'خطة الوجبات بتتحدد في الحجز: إقامة فقط، إفطار، نصف إقامة، أو إقامة كاملة. الفندق بيأكدها معاك.',
    contact: 'تقدر تتواصل معانا على {phone} أو من صفحة الحجز، وفريقنا بيرد على استفساراتك.',
    thanks: 'العفو 🌟 تحت أمرك في أي وقت.',
    fallback: 'مش متأكد إني فهمت. أقدر أساعدك في: أسعار الغرف، التوفر، الرحلات، طريقة الحجز، الفاتورة، أو إلغاء حجز. اختار من الاقتراحات.',
    q_hotels: 'الفنادق والأسعار', q_trips: 'الرحلات', q_avail: 'متاح الليلة؟', q_book: 'إزاي أحجز؟', q_cancel: 'إلغاء حجز', q_contact: 'تواصل معاكم',
  },
  en: {
    hello: 'Hi 👋 I am the booking assistant. I can help with hotels, prices, availability, tours and booking. Ask me anything or pick a suggestion.',
    hotels_all: 'We have {n} hotels in {cities}. Nights start from {min} {cur}. Want me to list a specific city?',
    hotels_city: 'In {city}: {list}. Rates from {min} {cur} per night.',
    hotels_none_city: 'No hotel in {city} yet. Available cities: {cities}.',
    trips_list: 'We run {n} tours: {list}. From {min} {cur} per person.',
    price_rooms: 'Rooms start at {min} {cur} per night, up to {max} {cur}. Seasonal rules may apply; the exact total shows when you search your dates.',
    price_trips: 'Tours start at {min} {cur} per person, up to {days} days.',
    availability: 'Available tonight: {list}. Enter your dates in the search bar above to see only what is free.',
    availability_none: 'No rooms free tonight. Try other dates in the search above.',
    how_book: 'Booking takes a minute: pick dates and guests in the search above, choose hotel and room, enter your name and phone, and you get a booking reference. Our team confirms it. Payment on arrival.',
    cancel: 'If you have an account, open "My account" and cancel any request that is still pending. If it is already confirmed, contact us.',
    invoice: 'Your invoice is under each booking in "My account" - ready to print or save as PDF.',
    reviews: 'Guest reviews are on the page under "Guest reviews", from real bookings.',
    meals: 'Meal plans: room only, breakfast, half board or full board - chosen at booking and confirmed by the hotel.',
    contact: 'Reach us on {phone} or from the booking form; our team answers quickly.',
    thanks: 'You are welcome 🌟',
    fallback: 'I did not quite get that. I can help with room prices, availability, tours, how to book, invoices or cancelling. Try a suggestion below.',
    q_hotels: 'Hotels and prices', q_trips: 'Tours', q_avail: 'Free tonight?', q_book: 'How to book', q_cancel: 'Cancel a booking', q_contact: 'Contact us',
  },
};
const norm = (s) => String(s || '').toLowerCase().replace(/[\u064B-\u0652]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const CITIES = { cairo: ['قاهره', 'cairo'], hurghada: ['غردقه', 'hurghada'], alexandria: ['اسكندريه', 'alexandria', 'اسكندرية'], luxor: ['اقصر', 'luxor'], giza: ['جيزه', 'giza'], siwa: ['سيوه', 'siwa'], aswan: ['اسوان', 'aswan'], sharm: ['شرم', 'sharm'] };
const money2 = (n) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(n || 0));
r.post('/chat', (req, res) => {
  const msg = String((req.body || {}).message || '').slice(0, 400);
  const L = CHAT_T[(req.body || {}).lang === 'en' ? 'en' : 'ar'];
  const cur = process.env.CURRENCY || 'EGP';
  const m = norm(msg);
  const has = (...kws) => kws.some(k => m.includes(norm(k)));
  const hotels = db.all('SELECT id,name,name_ar,city,stars FROM hotels WHERE active=1');
  const minRoom = (hid) => db.get('SELECT MIN(price) p, MAX(price) x FROM room_types WHERE hotel_id=?', hid) || {};
  const allRooms = db.all('SELECT price FROM room_types');
  const allPrices = allRooms.map(x => x.price).filter(p => p > 0);
  const cityMatch = Object.entries(CITIES).find(([, names]) => names.some(n => m.includes(norm(n))));
  const quick = [L.q_hotels, L.q_trips, L.q_avail, L.q_book, L.q_cancel, L.q_contact];
  const out = (text, extra) => res.json({ reply: text, quick: extra || quick });

  if (!m.trim()) return out(L.hello);
  if (has('مرحبا', 'اهلا', 'السلام', 'هاي', 'hello', 'hi', 'hey') && !has('فندق', 'hotel', 'سعر', 'price', 'رحلة', 'trip', 'متاح', 'available', 'حجز', 'book')) return out(L.hello);
  if (has('شكرا', 'متشكر', 'thanks', 'thank')) return out(L.thanks);
  if (has('تواصل', 'رقم', 'تليفون', 'واتس', 'اتصل', 'contact', 'phone', 'whatsapp')) return out(L.contact.replace('{phone}', process.env.COMPANY_PHONE || '+20 100 000 0000'));
  if (has('الغاء', 'الغي', 'الغى', 'cancel', 'refund')) return out(L.cancel);
  if (has('فاتوره', 'invoice', 'bill')) return out(L.invoice);
  if (has('تقييم', 'راي', 'review', 'rating')) return out(L.reviews);
  if (has('وجب', 'فطار', 'اكل', 'meal', 'breakfast', 'board')) return out(L.meals);
  if (has('متاح', 'توفر', 'available', 'availability', 'vacan')) {
    const t = today(), tm = addDays(t, 1);
    const rows = [];
    for (const h of hotels) {
      const rooms = db.all('SELECT id,name,name_ar,total_rooms FROM room_types WHERE hotel_id=?', h.id);
      const free = rooms.reduce((a, rt) => a + roomsFree(rt.id, t, tm), 0);
      if (free > 0) rows.push(`${L === CHAT_T.ar ? (h.name_ar || h.name) : h.name} (${free})`);
    }
    return out(rows.length ? L.availability.replace('{list}', rows.slice(0, 4).join(' · ')) : L.availability_none);
  }
  if (has('ازاي احجز', 'كيف احجز', 'طريقه الحجز', 'how to book', 'how do i book', 'reserve')) return out(L.how_book);
  if (has('رحلة', 'رحلات', 'توري', 'tour', 'trip')) {
    const trips = db.all('SELECT title,title_ar,price,duration_days FROM trips WHERE active=1 ORDER BY price LIMIT 5');
    if (!trips.length) return out(L.fallback);
    const list = trips.map(x => `${L === CHAT_T.ar ? (x.title_ar || x.title) : x.title} — ${money2(x.price)}`).join(' · ');
    return out(L.trips_list.replaceAll('{n}', trips.length).replaceAll('{list}', list).replaceAll('{min}', money2(Math.min(...trips.map(x => x.price)))).replaceAll('{cur}', cur).replaceAll('{days}', Math.max(...trips.map(x => x.duration_days))));
  }
  if (has('سعر', 'بكام', 'كام', 'price', 'cost', 'rate')) {
    if (has('رحلة', 'رحلات', 'tour', 'trip')) {
      const tr = db.all('SELECT price,duration_days FROM trips WHERE active=1');
      if (tr.length) return out(L.price_trips.replaceAll('{min}', money2(Math.min(...tr.map(x => x.price)))).replaceAll('{cur}', cur).replace('{days}', Math.max(...tr.map(x => x.duration_days))));
    }
    if (!allPrices.length) return out(L.fallback);
    return out(L.price_rooms.replaceAll('{min}', money2(Math.min(...allPrices))).replaceAll('{max}', money2(Math.max(...allPrices))).replaceAll('{cur}', cur));
  }
  if (has('فندق', 'فنادق', 'hotel', 'stay', 'غرفه', 'room')) {
    if (cityMatch) {
      const city = cityMatch[0];
      const inCity = hotels.filter(h => norm(h.city).includes(norm(city)) || norm(h.name).includes(norm(city)));
      if (!inCity.length) return out(L.hotels_none_city.replace('{city}', city).replace('{cities}', [...new Set(hotels.map(h => h.city))].join(', ')));
      const list = inCity.map(h => `${L === CHAT_T.ar ? (h.name_ar || h.name) : h.name} — ${money2(minRoom(h.id).p || 0)} ${cur}`).join(' · ');
      return out(L.hotels_city.replace('{city}', inCity[0].city).replaceAll('{list}', list).replaceAll('{min}', money2(Math.min(...inCity.map(h => minRoom(h.id).p || 0)))).replaceAll('{cur}', cur));
    }
    const cities = [...new Set(hotels.map(h => h.city))];
    return out(L.hotels_all.replace('{n}', hotels.length).replaceAll('{cities}', cities.join(', ')).replaceAll('{min}', money2(Math.min(...allPrices))).replaceAll('{cur}', cur));
  }
  return out(L.fallback);
});
