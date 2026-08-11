import Database from 'better-sqlite3';
import { config } from './config.js';

export const db = new Database(config.dbPath);
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  telegram_id INTEGER PRIMARY KEY,
  name        TEXT,
  department  TEXT,
  phone       TEXT,
  reg_step    TEXT,               -- 'name' | 'department' | 'phone' | NULL(=registered)
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT
);

-- One row per user per day: their lunch answer.
CREATE TABLE IF NOT EXISTS daily (
  date        TEXT NOT NULL,      -- YYYY-MM-DD (office timezone)
  telegram_id INTEGER NOT NULL,
  status      TEXT NOT NULL,      -- 'pending' | 'coming' | 'not_coming'
  answered_at TEXT,
  PRIMARY KEY (date, telegram_id)
);
`);

// ---- Settings helpers -------------------------------------------------------

const DEFAULT_SETTINGS = {
  ask_time: '08:00',       // when the daily question is sent
  deadline_time: '10:00',  // answers locked after this; admin gets the report
  working_days: '1,2,3,4,5', // 1=Mon ... 7=Sun (ISO)
  admin_ids: '',           // admins added live from inside the bot
  last_ask_date: '',       // scheduler bookkeeping
  last_deadline_date: '',
};

const _getSetting = db.prepare('SELECT value FROM settings WHERE key = ?');
const _setSetting = db.prepare(
  'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
);

export function getSetting(key) {
  const row = _getSetting.get(key);
  if (row) return row.value;
  return DEFAULT_SETTINGS[key] ?? null;
}

export function setSetting(key, value) {
  _setSetting.run(key, String(value));
}

// Seed defaults on first run so the admin panel shows real values.
for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
  if (_getSetting.get(k) === undefined) setSetting(k, v);
}

export function getWorkingDays() {
  return getSetting('working_days')
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => n >= 1 && n <= 7);
}

// ---- User helpers -----------------------------------------------------------

export const getUser = db.prepare('SELECT * FROM users WHERE telegram_id = ?');
export const listActiveUsers = db.prepare(
  "SELECT * FROM users WHERE is_active = 1 AND reg_step IS NULL ORDER BY name"
);

const _insertUser = db.prepare(
  `INSERT INTO users (telegram_id, reg_step, created_at) VALUES (?, 'name', ?)
   ON CONFLICT(telegram_id) DO NOTHING`
);
export function ensureUser(telegramId, nowIso) {
  _insertUser.run(telegramId, nowIso);
  return getUser.get(telegramId);
}

export const setUserField = {
  name: db.prepare("UPDATE users SET name = ?, reg_step = 'department' WHERE telegram_id = ?"),
  department: db.prepare("UPDATE users SET department = ?, reg_step = 'phone' WHERE telegram_id = ?"),
  phone: db.prepare("UPDATE users SET phone = ?, reg_step = NULL WHERE telegram_id = ?"),
};

export const setUserActive = db.prepare('UPDATE users SET is_active = ? WHERE telegram_id = ?');

// ---- Daily answer helpers ---------------------------------------------------

export const getDaily = db.prepare(
  'SELECT status FROM daily WHERE date = ? AND telegram_id = ?'
);

const _upsertPending = db.prepare(
  `INSERT INTO daily (date, telegram_id, status) VALUES (?, ?, 'pending')
   ON CONFLICT(date, telegram_id) DO NOTHING`
);
export function createPending(date, telegramId) {
  _upsertPending.run(date, telegramId);
}

const _setAnswer = db.prepare(
  `INSERT INTO daily (date, telegram_id, status, answered_at) VALUES (?, ?, ?, ?)
   ON CONFLICT(date, telegram_id) DO UPDATE SET status = excluded.status, answered_at = excluded.answered_at`
);
export function setAnswer(date, telegramId, status, nowIso) {
  _setAnswer.run(date, telegramId, status, nowIso);
}

// Report rows joined with user profile for a given date.
export const reportRows = db.prepare(`
  SELECT u.telegram_id, u.name, u.department, u.phone,
         COALESCE(d.status, 'pending') AS status
  FROM users u
  LEFT JOIN daily d ON d.telegram_id = u.telegram_id AND d.date = ?
  WHERE u.is_active = 1 AND u.reg_step IS NULL
  ORDER BY u.department, u.name
`);
