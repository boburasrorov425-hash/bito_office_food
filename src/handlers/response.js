import { t } from '../i18n.js';
import { getUser, setAnswer, getSetting, getDaily } from '../db.js';
import { nowInTz, hmToMinutes } from '../time.js';
import { dailyKeyboard } from '../keyboards.js';

// Handles taps on the daily ✅/❌ buttons. Callback data: `ans:<status>:<date>`
export function registerResponseHandlers(bot) {
  // /tushlik — a user can open the lunch buttons anytime (before the deadline),
  // even before the morning question is sent.
  bot.command('tushlik', async (ctx) => {
    const user = getUser.get(ctx.from.id);
    if (!user || user.reg_step !== null) return ctx.reply(t.notRegistered);
    const now = nowInTz();
    if (now.minutes >= hmToMinutes(getSetting('deadline_time'))) {
      return ctx.reply(t.deadlinePassed);
    }
    let head = `${t.dailyQuestion}\n\n${t.deadlineNote(getSetting('deadline_time'))}`;
    const cur = getDaily.get(now.date, ctx.from.id);
    if (cur && (cur.status === 'coming' || cur.status === 'not_coming')) {
      head += `\n\n${t.currentAnswer(cur.status)}`;
    }
    return ctx.reply(head, { reply_markup: dailyKeyboard(now.date) });
  });

  bot.callbackQuery(/^ans:(coming|not_coming):(\d{4}-\d{2}-\d{2})$/, async (ctx) => {
    const status = ctx.match[1];
    const msgDate = ctx.match[2];

    const user = getUser.get(ctx.from.id);
    if (!user || user.reg_step !== null) {
      await ctx.answerCallbackQuery();
      return ctx.reply(t.notRegistered);
    }

    const now = nowInTz();

    // Only today's question is answerable, and only before the deadline.
    const past =
      msgDate !== now.date || now.minutes >= hmToMinutes(getSetting('deadline_time'));

    if (past) {
      await ctx.answerCallbackQuery({ text: '⏰', show_alert: false });
      return ctx.reply(t.deadlinePassed);
    }

    setAnswer(now.date, ctx.from.id, status, new Date().toISOString());
    await ctx.answerCallbackQuery();

    const body =
      (status === 'coming' ? t.answeredComing : t.answeredNotComing) + t.changeHint;
    const header = `${t.dailyQuestion}\n\n${t.deadlineNote(getSetting('deadline_time'))}`;
    // Update the original message so the choice is visible; keep buttons for changes.
    try {
      await ctx.editMessageText(`${header}\n\n${body}`, {
        parse_mode: 'Markdown',
        reply_markup: ctx.callbackQuery.message?.reply_markup,
      });
    } catch {
      await ctx.reply(body, { parse_mode: 'Markdown' });
    }
  });
}
