import { InlineKeyboard } from 'grammy';
import { t, DEPARTMENTS } from './i18n.js';
import { getWorkingDays } from './db.js';

// Department picker shown during registration. Callback data uses the index so
// slashes / special characters in names never break the callback string.
export function departmentKeyboard() {
  const kb = new InlineKeyboard();
  DEPARTMENTS.forEach((name, i) => {
    kb.text(name, `dept:${i}`);
    if (i % 2 === 1) kb.row();
  });
  return kb;
}

// Daily "coming / not coming" buttons. `date` is embedded so late taps can be
// validated against the correct day.
export function dailyKeyboard(date) {
  return new InlineKeyboard()
    .text(t.btnComing, `ans:coming:${date}`)
    .text(t.btnNotComing, `ans:not_coming:${date}`);
}

// ---- Admin panel ------------------------------------------------------------

export function adminPanel() {
  return new InlineKeyboard()
    .text("📊 Bugungi hisobot", 'adm:report').row()
    .text("⏰ So'rov vaqti", 'adm:set_ask')
    .text("🔒 Muddat (deadline)", 'adm:set_deadline').row()
    .text("📅 Ish kunlari", 'adm:days').row()
    .text("👥 Xodimlar ro'yxati", 'adm:users')
    .text("📨 Hozir so'rov yuborish", 'adm:send_now');
}

const DAY_NAMES = ['', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan', 'Yak'];

export function daysKeyboard() {
  const active = new Set(getWorkingDays());
  const kb = new InlineKeyboard();
  for (let d = 1; d <= 7; d++) {
    const mark = active.has(d) ? '✅ ' : '▫️ ';
    kb.text(`${mark}${DAY_NAMES[d]}`, `adm:day:${d}`);
    if (d === 4) kb.row();
  }
  kb.row().text('⬅️ Orqaga', 'adm:back');
  return kb;
}

export function backKeyboard() {
  return new InlineKeyboard().text('⬅️ Orqaga', 'adm:back');
}

export { DAY_NAMES };
