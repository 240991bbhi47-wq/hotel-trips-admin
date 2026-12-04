PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','manager','booking_agent','reception','housekeeping','accountant','tour_guide')),
  job_title TEXT,
  phone TEXT,
  perms TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS hotels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_ar TEXT,
  city TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Egypt',
  address TEXT,
  stars INTEGER NOT NULL DEFAULT 3 CHECK (stars BETWEEN 1 AND 5),
  description TEXT,
  description_ar TEXT,
  amenities TEXT,
  image TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS room_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hotel_id INTEGER NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_ar TEXT,
  description TEXT,
  capacity INTEGER NOT NULL DEFAULT 2,
  price REAL NOT NULL CHECK (price >= 0),
  total_rooms INTEGER NOT NULL CHECK (total_rooms >= 0),
  amenities TEXT,
  image TEXT
);

CREATE TABLE IF NOT EXISTS trips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  title_ar TEXT,
  destination TEXT NOT NULL,
  description TEXT,
  description_ar TEXT,
  duration_days INTEGER NOT NULL DEFAULT 1,
  price REAL NOT NULL CHECK (price >= 0),
  capacity INTEGER NOT NULL CHECK (capacity >= 0),
  image TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trip_schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity >= 0),
  price REAL
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  nationality TEXT,
  password_hash TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  type TEXT NOT NULL CHECK (type IN ('hotel','trip')),
  room_type_id INTEGER REFERENCES room_types(id),
  trip_schedule_id INTEGER REFERENCES trip_schedules(id),
  check_in TEXT,
  check_out TEXT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  subtotal REAL,
  discount REAL NOT NULL DEFAULT 0,
  coupon_code TEXT,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','cancelled','completed')),
  source TEXT NOT NULL DEFAULT 'admin',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK ((type='hotel' AND room_type_id IS NOT NULL AND check_in IS NOT NULL AND check_out IS NOT NULL)
      OR (type='trip' AND trip_schedule_id IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  amount REAL NOT NULL CHECK (amount >= 0),
  method TEXT NOT NULL DEFAULT 'cash' CHECK (method IN ('cash','card','transfer','online')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('paid','pending','refunded')),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT,
  entity_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_rooms_hotel ON room_types(hotel_id);
CREATE INDEX IF NOT EXISTS idx_sched_trip ON trip_schedules(trip_id);
CREATE INDEX IF NOT EXISTS idx_book_cust ON bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_book_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_book_room ON bookings(room_type_id, check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_pay_book ON payments(booking_id);

-- ===== extras: pricing, operations, feedback =====
CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('percent','fixed')),
  value REAL NOT NULL CHECK (value > 0),
  min_total REAL NOT NULL DEFAULT 0,
  applies_to TEXT NOT NULL DEFAULT 'any' CHECK (applies_to IN ('any','hotel','trip')),
  valid_from TEXT,
  valid_to TEXT,
  max_uses INTEGER,
  active INTEGER NOT NULL DEFAULT 1
);
-- seasonal pricing: percent adjustment (+30 = high season, -15 = low season) for a date range
CREATE TABLE IF NOT EXISTS price_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  target TEXT NOT NULL CHECK (target IN ('all_hotels','all_trips','room_type','trip')),
  target_id INTEGER,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  percent REAL NOT NULL CHECK (percent > -100 AND percent <= 500),
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS guides (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT, languages TEXT, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS drivers (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT, license_no TEXT, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, plate TEXT, seats INTEGER NOT NULL DEFAULT 4 CHECK (seats > 0), active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS trip_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trip_schedule_id INTEGER NOT NULL UNIQUE REFERENCES trip_schedules(id) ON DELETE CASCADE,
  guide_id INTEGER REFERENCES guides(id) ON DELETE SET NULL,
  driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
  vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
  notes TEXT
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('hotel','trip')),
  target_id INTEGER NOT NULL,
  kind TEXT NOT NULL DEFAULT 'review' CHECK (kind IN ('review','complaint')),
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','hidden')),
  reply TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_rules_dates ON price_rules(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_reviews_target ON reviews(target_type, target_id);

-- extra charges posted on a booking (restaurant, laundry, transfers...)
CREATE TABLE IF NOT EXISTS charges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_charges_book ON charges(booking_id);

-- ===== staff tasks (work assigned to a specific user) =====
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  details TEXT,
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('front_desk','housekeeping','finance','trips','sales','general')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','done','cancelled')),
  assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_by INTEGER REFERENCES users(id),
  due_date TEXT,
  booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
  room_type_id INTEGER REFERENCES room_types(id) ON DELETE SET NULL,
  trip_schedule_id INTEGER REFERENCES trip_schedules(id) ON DELETE SET NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);
