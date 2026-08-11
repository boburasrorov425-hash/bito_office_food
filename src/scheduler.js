import { getSetting, setSetting, getWorkingDays } from './db.js';
import { nowInTz, hmToMinutes } from './time.js';
import { sendDailyQuestion, sendReportToAdmins } from './report.js';

// Runs every minute. Uses "fire once we're at/past the target and haven't fired
// today" logic so a busy or briefly-offline process still triggers on catch-up.
export function startScheduler(bot) {
  const tick = async () => {
    try {
      const now = nowInTz();
      if (!getWorkingDays().includes(now.isoWeekday)) return;

      const askMin = hmToMinutes(getSetting('ask_time'));
      const deadlineMin = hmToMinutes(getSetting('deadline_time'));

      if (now.minutes >= askMin && getSetting('last_ask_date') !== now.date) {
        setSetting('last_ask_date', now.date); // mark first to avoid double-fire
        const res = await sendDailyQuestion(bot);
        console.log(`[${now.date} ${now.hm}] Daily question sent to ${res.sent}/${res.total}.`);
      }

      if (
        now.minutes >= deadlineMin &&
        deadlineMin > askMin &&
        getSetting('last_deadline_date') !== now.date
      ) {
        // Only report if the question actually went out today.
        if (getSetting('last_ask_date') === now.date) {
          setSetting('last_deadline_date', now.date);
          await sendReportToAdmins(bot, now.date);
          console.log(`[${now.date} ${now.hm}] Deadline report sent to admins.`);
        }
      }
    } catch (err) {
      console.error('Scheduler tick error:', err);
    }
  };

  tick(); // run immediately on boot (handles restart-after-target)
  return setInterval(tick, 60 * 1000);
}
