PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','booking_agent','accountant')),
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
