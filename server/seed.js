require('./env');
// Demo data. WARNING: demo passwords are public - change them (or delete these users) before real use.
const bcrypt = require('bcryptjs');
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo@12345';
const db = require('./db');
const { priceBooking, newRef, today, addDays } = require('./lib');

// Optional separate administrator for a walkthrough. Set DOCTOR_EMAIL and DOCTOR_PASSWORD and the
// account is created (or refreshed) on every start, so it survives restarts of a host without a
// persistent disk. Full admin access, its own login - the manager password is never reused.
function provisionDemoAdmin() {
  const email = (process.env.DOCTOR_EMAIL || '').trim().toLowerCase();
  const password = process.env.DOCTOR_PASSWORD || '';
  if (!email || password.length < 8) return;
  const hash = bcrypt.hashSync(password, 12);
  const ex = db.get('SELECT id FROM users WHERE email=?', email);
  if (ex) { db.run('UPDATE users SET password_hash=?, role=?, perms=NULL, active=1 WHERE id=?', hash, 'admin', ex.id); return; }
  db.run('INSERT INTO users(name,email,password_hash,role,job_title) VALUES (?,?,?,?,?)',
    'د. عرض', email, hash, 'admin', 'مدير');
}
if (db.get('SELECT 1 x FROM users LIMIT 1') && !process.argv.includes('--force')) { provisionDemoAdmin(); console.log('Database not empty. Use --force to add demo data anyway.'); process.exit(0); }
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const img = id => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=70`;

db.tx(() => {
  for (const [n, e, r, job] of [
    ['General Manager', 'admin@example.com', 'admin', 'مدير عام'],
    ['Operations Manager', 'manager@example.com', 'manager', 'مدير تشغيل'],
    ['Booking Agent', 'agent@example.com', 'booking_agent', 'مسؤول حجوزات'],
    ['Front Desk', 'reception@example.com', 'reception', 'موظف استقبال'],
    ['Housekeeping', 'housekeeping@example.com', 'housekeeping', 'مشرف تدبير منزلي'],
    ['Accountant', 'accountant@example.com', 'accountant', 'محاسب'],
    ['Tour Guide', 'guide@example.com', 'tour_guide', 'مرشد رحلات'],
  ])
    db.run('INSERT INTO users(name,email,password_hash,role,job_title) VALUES (?,?,?,?,?)', n, e, bcrypt.hashSync(DEMO_PASSWORD, 10), r, job);

  const hotels = [
    ['Nile View Palace', 'قصر النيل', 'Cairo', 'Egypt', 5, 'photo-1566073771259-6a8506099945', 'Wifi,Pool,Spa,Breakfast'],
    ['Red Sea Pearl Resort', 'لؤلؤة البحر الأحمر', 'Hurghada', 'Egypt', 5, 'photo-1520250497591-112f2f40a3f4', 'Beach,Pool,All inclusive'],
    ['Alexandria Corniche Hotel', 'فندق كورنيش الإسكندرية', 'Alexandria', 'Egypt', 4, 'photo-1551882547-ff40c63fe5fa', 'Wifi,Sea view,Breakfast'],
    ['Luxor Sands Inn', 'نزل رمال الأقصر', 'Luxor', 'Egypt', 3, 'photo-1564501049412-61c2a3083791', 'Wifi,Garden,Breakfast'],
  ];
  const rooms = [['Standard', 'عادية', 2, 80, 20], ['Deluxe', 'ديلوكس', 3, 130, 12], ['Suite', 'جناح', 4, 240, 5]];
  for (const h of hotels) {
    const id = Number(db.run('INSERT INTO hotels(name,name_ar,city,country,stars,image,amenities,description,description_ar) VALUES (?,?,?,?,?,?,?,?,?)', h[0], h[1], h[2], h[3], h[4], img(h[5]), h[6], 'Comfortable stay in the heart of ' + h[2] + '.', 'إقامة مريحة في قلب ' + h[2] + '.').lastInsertRowid);
    for (const r of rooms) db.run('INSERT INTO room_types(hotel_id,name,name_ar,capacity,price,total_rooms) VALUES (?,?,?,?,?,?)', id, r[0], r[1], r[2], Math.round(r[3] * (0.6 + h[4] * 0.15) * 25), r[4]);
  }
  const trips = [
    ['Pyramids & Sphinx Day Tour', 'جولة الأهرامات وأبو الهول', 'Giza', 1, 1100, 30, 'photo-1539650116574-8efeb43e2750'],
    ['Luxor & Aswan 4 Days', 'الأقصر وأسوان 4 أيام', 'Luxor', 4, 8000, 20, 'photo-1568322445389-f64ac2515020'],
    ['Diving in Hurghada', 'غوص في الغردقة', 'Hurghada', 2, 3700, 12, 'photo-1544551763-46a013bb70d5'],
    ['Siwa Oasis Escape', 'واحة سيوة', 'Siwa', 3, 5200, 16, 'photo-1547234935-80c7145ec969'],
  ];
  for (const t of trips) {
    const id = Number(db.run('INSERT INTO trips(title,title_ar,destination,duration_days,price,capacity,image,description,description_ar) VALUES (?,?,?,?,?,?,?,?,?)', t[0], t[1], t[2], t[3], t[4], t[5], img(t[6]), 'Guided package with transport and guide.', 'باقة بمرشد ومواصلات.').lastInsertRowid);
    for (let i = -6; i < 8; i++) db.run('INSERT INTO trip_schedules(trip_id,start_date,capacity) VALUES (?,?,?)', id, addDays(today(), i * 12 + 3), t[5]);
  }
  const names = ['Ahmed Samir', 'Mona Adel', 'John Carter', 'Laura Schmidt', 'Omar Khaled', 'Sara Nabil', 'Youssef Hany', 'Nour Ali', 'Karim Fathy', 'Hana Mostafa', 'Marco Rossi', 'Dina Salah'];
  names.forEach((n, i) => db.run('INSERT INTO customers(name,email,phone,nationality) VALUES (?,?,?,?)', n, `cust${i + 1}@example.com`, '+2010' + String(10000000 + i * 137), i % 3 ? 'Egypt' : 'Other'));
  const rts = db.all('SELECT id FROM room_types'), scs = db.all('SELECT id FROM trip_schedules');
  for (let i = 0; i < 90; i++) {
    const hotel = rnd() < 0.6, st = pick(['confirmed', 'confirmed', 'confirmed', 'pending', 'cancelled', 'completed']);
    const back = i < 24 ? Math.floor(rnd() * 4) : Math.floor(rnd() * 170) - 20;
    const b = hotel ? { type: 'hotel', room_type_id: pick(rts).id, check_in: addDays(today(), -back), check_out: addDays(today(), -back + 1 + Math.floor(rnd() * 4)), quantity: 1 + Math.floor(rnd() * 2), status: st }
      : { type: 'trip', trip_schedule_id: pick(scs).id, quantity: 1 + Math.floor(rnd() * 4), status: st };
    try {
      const total = priceBooking(b);
      const id = Number(db.run(`INSERT INTO bookings(ref,customer_id,type,room_type_id,trip_schedule_id,check_in,check_out,quantity,total,status,source,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        newRef(b.type), 1 + Math.floor(rnd() * names.length), b.type, b.room_type_id || null, b.trip_schedule_id || null, b.check_in || null, b.check_out || null, b.quantity, total, st, 'admin', addDays(today(), -Math.max(back, 0) - 2) + ' 10:00:00').lastInsertRowid);
      const cd = addDays(today(), -Math.max(back, 0) - 2) + ' 12:00:00';
      if (st === 'confirmed' || st === 'completed') db.run('INSERT INTO payments(booking_id,amount,method,status,created_at) VALUES (?,?,?,?,?)', id, total, pick(['cash', 'card', 'transfer']), 'paid', cd);
      else if (st === 'pending') db.run('INSERT INTO payments(booking_id,amount,method,status,created_at) VALUES (?,?,?,?,?)', id, Math.round(total / 3), 'cash', 'pending', cd);
      else if (rnd() < 0.5) { db.run('INSERT INTO payments(booking_id,amount,method,status,created_at) VALUES (?,?,?,?,?)', id, Math.round(total / 2), 'card', 'paid', cd); db.run('INSERT INTO payments(booking_id,amount,method,status,created_at) VALUES (?,?,?,?,?)', id, Math.round(total / 2), 'card', 'refunded', cd); }
    } catch (e) { if (!e.status) throw e; }
  }
});
db.tx(() => {
  db.run("INSERT INTO coupons(code,type,value,min_total,applies_to) VALUES ('WELCOME10','percent',10,0,'any'),('TRIP500','fixed',500,3000,'trip')");
  db.run("INSERT INTO price_rules(name,target,start_date,end_date,percent) VALUES ('Winter high season','all_hotels',?,?,25),('Summer low season','all_trips',?,?,-15)", addDays(today(), 10), addDays(today(), 40), addDays(today(), 100), addDays(today(), 160));
  db.run("INSERT INTO guides(name,phone,languages) VALUES ('Hassan Ali','+201001112223','Arabic, English'),('Mariam Adel','+201001112224','Arabic, English, German')");
  db.run("INSERT INTO drivers(name,phone,license_no) VALUES ('Mahmoud Saad','+201001112225','L-10293'),('Tarek Gamal','+201001112226','L-55841')");
  db.run("INSERT INTO vehicles(name,plate,seats) VALUES ('Mini bus','ABC 1234',14),('Van','XYZ 5678',8)");
  const sc = db.all('SELECT id FROM trip_schedules WHERE start_date>=? ORDER BY start_date LIMIT 2', today());
  if (sc[0]) db.run('INSERT INTO trip_assignments(trip_schedule_id,guide_id,driver_id,vehicle_id) VALUES (?,1,1,1)', sc[0].id);
  db.run("INSERT INTO reviews(customer_id,target_type,target_id,kind,rating,comment) VALUES (1,'hotel',1,'review',5,'Great stay, friendly staff.'),(2,'trip',1,'review',4,'Good tour, a bit crowded.'),(3,'hotel',2,'complaint',NULL,'Air conditioning in the room was not working.')");
  db.run("UPDATE customers SET id_number=?,vip=? WHERE id IN (1,2)", 'A12345678', 1);
  db.run("INSERT INTO reviews(customer_id,target_type,target_id,kind,rating,comment) VALUES (4,'hotel',1,'review',5,'Amazing Nile view, breakfast was excellent.'),(5,'trip',3,'review',5,'Best diving experience ever, great crew.'),(6,'hotel',2,'review',4,'Beautiful resort, rooms very clean.'),(7,'trip',2,'review',5,'Luxor temples with Hassan were unforgettable.'),(8,'hotel',3,'review',4,'Sea view room worth every pound.')");
  // front-desk demo: arrivals and a departure today
  const rt1 = db.get('SELECT id FROM room_types ORDER BY id LIMIT 1'), rt2 = db.get('SELECT id FROM room_types ORDER BY id LIMIT 1 OFFSET 3');
  const mk = (rt, ci, co, st, ckin) => { const b = { type: 'hotel', room_type_id: rt, check_in: ci, check_out: co, quantity: 1, status: st }; try { return Number(db.run(`INSERT INTO bookings(ref,customer_id,type,room_type_id,check_in,check_out,quantity,total,status,source,meal_plan,checked_in_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, newRef('hotel'), 1 + Math.floor(rnd() * 12), 'hotel', rt, ci, co, 1, priceBooking(b), st, 'website', pick(['RO', 'BB', 'HB', 'FB']), ckin).lastInsertRowid); } catch (e) { if (!e.status) throw e; return 0; } };
  const a1 = mk(rt1.id, today(), addDays(today(), 3), 'confirmed', null);
  const a2 = mk(rt2.id, today(), addDays(today(), 2), 'confirmed', new Date().toISOString().slice(0, 19).replace('T', ' '));
  mk(rt1.id, addDays(today(), -2), today(), 'confirmed', addDays(today(), -2) + ' 14:00:00');
  if (a1) { db.run('INSERT INTO charges(booking_id,label,amount) VALUES (?,?,?)', a1, 'Airport transfer', 450); db.run('INSERT INTO charges(booking_id,label,amount) VALUES (?,?,?)', a1, 'Minibar', 180); }
  if (a2) db.run('INSERT INTO charges(booking_id,label,amount) VALUES (?,?,?)', a2, 'Laundry', 120);
  // staff tasks: what each person has to do today
  const uid = (e) => (db.get('SELECT id FROM users WHERE email=?', e) || {}).id;
  const T = (title, cat, prio, who, due, status, extra = {}) => db.run(
    `INSERT INTO tasks(title,details,category,priority,status,assignee_id,created_by,due_date,booking_id,room_type_id,completed_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`, title, extra.details || null, cat, prio, status, uid(who), uid('manager@example.com'), due,
    extra.booking_id || null, extra.room_type_id || null, status === 'done' ? addDays(today(), -1) + ' 16:20:00' : null);
  T('تجهيز غرف الوصول قبل الظهر', 'housekeeping', 'high', 'housekeeping@example.com', today(), 'in_progress', { room_type_id: rt1.id, details: '3 غرف وصول اليوم - تنظيف كامل وتغيير المفروشات.' });
  T('تسكين نزلاء اليوم ومراجعة أوراقهم', 'front_desk', 'urgent', 'reception@example.com', today(), 'open', { booking_id: a1 || null, details: 'مراجعة الجوازات وتسليم المفاتيح.' });
  T('متابعة الحجوزات غير المؤكدة على الموقع', 'sales', 'high', 'agent@example.com', today(), 'open');
  T('تسجيل مدفوعات الأسبوع في الدفتر', 'finance', 'normal', 'accountant@example.com', addDays(today(), 1), 'open');
  T('تأكيد مرشد وسائق رحلة الأقصر', 'trips', 'high', 'manager@example.com', addDays(today(), 2), 'open');
  T('صيانة التكييف في الغرفة 12', 'housekeeping', 'urgent', 'housekeeping@example.com', addDays(today(), -1), 'open', { details: 'الشكوى من العميل لسه مفتوحة.' });
  T('الرد على شكوى التكييف وإبلاغ العميل', 'front_desk', 'high', 'reception@example.com', addDays(today(), -2), 'done');
  T('تسليم فاتورة الشركة للعميل', 'finance', 'normal', 'accountant@example.com', addDays(today(), -3), 'done');
  T('تحديث صور الغرف على الموقع', 'sales', 'low', 'agent@example.com', addDays(today(), 5), 'open');
  T('جولة الأهرامات - تأكيد نقطة التجمع', 'trips', 'normal', 'guide@example.com', addDays(today(), 1), 'in_progress');
  T('مراجعة مخزون المستلزمات', 'housekeeping', 'low', 'housekeeping@example.com', addDays(today(), 3), 'open');
  T('إقفال حسابات الشهر الماضي', 'finance', 'high', 'accountant@example.com', addDays(today(), 4), 'open');
  T('مراجعة تقرير الإشغال الأسبوعي', 'general', 'normal', 'admin@example.com', addDays(today(), 1), 'open');
  T('اعتماد خطة عروض الشهر القادم', 'sales', 'high', 'admin@example.com', today(), 'open');
  db.run("UPDATE room_types SET hk_status='dirty' WHERE id IN (SELECT id FROM room_types ORDER BY id LIMIT 1 OFFSET 1)");
  db.run("UPDATE room_types SET hk_status='maintenance' WHERE id IN (SELECT id FROM room_types ORDER BY id LIMIT 1 OFFSET 5)");
});
console.log('Demo data created. Users: admin@example.com / agent@example.com / accountant@example.com  password: ' + (process.env.DEMO_PASSWORD ? '(from DEMO_PASSWORD)' : 'Demo@12345'));
provisionDemoAdmin();
