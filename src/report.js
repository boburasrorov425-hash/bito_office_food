import { reportRows, listActiveUsers, createPending, setUserActive, getSetting, getDaily } from './db.js';
import { getAdminIds } from './admins.js';
import { dailyKeyboard } from './keyboards.js';
import { t } from './i18n.js';
import { nowInTz } from './time.js';

// Build the admin report text for a given date (office timezone YYYY-MM-DD).
export function buildReport(date) {
  const rows = reportRows.all(date);
  const coming = rows.filter((r) => r.status === 'coming');
  const notComing = rows.filter((r) => r.status === 'not_coming');
  const pending = rows.filter((r) => r.status === 'pending');

  const fmt = (r, i) => `${i + 1}. ${r.name} — ${r.department} — ${r.phone}`;

  // Plain text (no Markdown) so names/phones with _ * ` etc. never break sending.
  let msg = `📊 Tushlik hisoboti — ${date}\n\n`;
  msg += `✅ Keladiganlar: ${coming.length}\n`;
  msg += `❌ Kelmaydiganlar: ${notComing.length}\n`;
  msg += `❓ Javob bermaganlar: ${pending.length}\n`;
  msg += `👥 Jami: ${rows.length}\n`;
  msg += `\n🍽 Ovqat kerak: ${coming.length} ta\n`;

  if (coming.length) msg += `\n✅ Keladiganlar:\n` + coming.map(fmt).join('\n') + '\n';
  if (notComing.length) msg += `\n❌ Kelmaydiganlar:\n` + notComing.map(fmt).join('\n') + '\n';
  if (pending.length) msg += `\n❓ Javob bermaganlar:\n` + pending.map(fmt).join('\n') + '\n';

  return msg;
}

// Send the daily question to every registered active user and mark them pending.
export async function sendDailyQuestion(bot) {
  const { date } = nowInTz();
  const users = listActiveUsers.all();
  const questionText = `${t.dailyQuestion}\n\n${t.deadlineNote(getSetting('deadline_time'))}`;
  let sent = 0;
  let skipped = 0;
  for (const u of users) {
    // If they already marked their choice today (e.g. via /tushlik), don't bother them.
    const existing = getDaily.get(date, u.telegram_id);
    if (existing && (existing.status === 'coming' || existing.status === 'not_coming')) {
      skipped++;
      continue;
    }
    createPending(date, u.telegram_id);
    try {
      await bot.api.sendMessage(u.telegram_id, questionText, {
        reply_markup: dailyKeyboard(date),
      });
      sent++;
    } catch (err) {
      // User may have blocked the bot — mark inactive so we stop bothering them.
      if (err?.error_code === 403) {
        try { setUserActive.run(0, u.telegram_id); } catch {}
      }
      console.warn(`Could not message ${u.telegram_id}: ${err?.description || err}`);
    }
  }
  return { sent, skipped, total: users.length, date };
}

// Send the report to all admins.
export async function sendReportToAdmins(bot, date) {
  const text = buildReport(date);
  for (const id of getAdminIds()) {
    try {
      await bot.api.sendMessage(id, text);
    } catch (err) {
      console.warn(`Could not send report to admin ${id}: ${err?.description || err}`);
    }
  }
}
