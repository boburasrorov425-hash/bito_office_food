import { config } from '../config.js';
import { isAdmin, addAdmin } from '../admins.js';
import { getSetting, setSetting, getWorkingDays, listActiveUsers } from '../db.js';
import { nowInTz, normalizeTime, hmToMinutes } from '../time.js';
import { adminPanel, daysKeyboard, backKeyboard, DAY_NAMES } from '../keyboards.js';
import { buildReport, sendDailyQuestion } from '../report.js';

// Tracks which admin is currently typing a new value: id -> 'ask' | 'deadline'
const awaitingInput = new Map();

function panelText() {
  const days = getWorkingDays().map((d) => DAY_NAMES[d]).join(', ') || '—';
  return (
    `🛠 *Admin panel*\n\n` +
    `⏰ So'rov yuboriladi: *${getSetting('ask_time')}*\n` +
    `🔒 Javob muddati: *${getSetting('deadline_time')}*\n` +
    `📅 Ish kunlari: *${days}*\n` +
    `🌐 Vaqt mintaqasi: ${config.timezone}\n\n` +
    `Quyidagi tugmalardan foydalaning:`
  );
}

export function registerAdminHandlers(bot) {
  // /whoami — helps a person find their Telegram ID for ADMIN_IDS.
  bot.command('whoami', (ctx) =>
    ctx.reply(`Sizning Telegram ID: \`${ctx.from.id}\``, { parse_mode: 'Markdown' })
  );

  // /admin  or  /admin <setup-code>
  bot.command('admin', async (ctx) => {
    const arg = (ctx.match || '').trim();
    if (!isAdmin(ctx.from.id)) {
      if (arg && config.adminSetupCode && arg === config.adminSetupCode) {
        addAdmin(ctx.from.id);
        return ctx.reply('✅ Siz admin sifatida qo\'shildingiz.', {
          reply_markup: adminPanel(),
        }).then(() => ctx.reply(panelText(), { parse_mode: 'Markdown', reply_markup: adminPanel() }));
      }
      return ctx.reply('⛔️ Sizda admin huquqi yo\'q.');
    }
    return ctx.reply(panelText(), { parse_mode: 'Markdown', reply_markup: adminPanel() });
  });

  // /report — today's report on demand.
  bot.command('report', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    const { date } = nowInTz();
    return ctx.reply(buildReport(date));
  });

  // ---- Admin text input (must run before registration text handler) --------
  bot.on('message:text', async (ctx, next) => {
    const field = awaitingInput.get(ctx.from.id);
    if (!field || !isAdmin(ctx.from.id)) return next();
    const text = ctx.message.text.trim();
    if (text.startsWith('/')) {
      awaitingInput.delete(ctx.from.id);
      return next();
    }
    const hm = normalizeTime(text);
    if (!hm) return ctx.reply("❗️ Vaqt formati noto'g'ri. Masalan: 08:00");
    setSetting(field === 'ask' ? 'ask_time' : 'deadline_time', hm);
    // Let the new schedule take effect today (clear the "already ran" markers).
    setSetting('last_ask_date', '');
    setSetting('last_deadline_date', '');
    awaitingInput.delete(ctx.from.id);
    await ctx.reply(`✅ Saqlandi: ${hm}`);

    // Warn if the deadline is not after the ask time (auto-report won't fire).
    const askM = hmToMinutes(getSetting('ask_time'));
    const deadM = hmToMinutes(getSetting('deadline_time'));
    if (deadM <= askM) {
      await ctx.reply(
        `⚠️ Diqqat: muddat (${getSetting('deadline_time')}) so'rov vaqtidan ` +
          `(${getSetting('ask_time')}) keyin bo'lishi kerak. Aks holda avtomatik hisobot yuborilmaydi.`
      );
    }
    return ctx.reply(panelText(), { parse_mode: 'Markdown', reply_markup: adminPanel() });
  });

  // ---- Admin panel callbacks ----------------------------------------------
  bot.callbackQuery(/^adm:(.+)$/, async (ctx) => {
    if (!isAdmin(ctx.from.id)) {
      return ctx.answerCallbackQuery({ text: '⛔️', show_alert: false });
    }
    const action = ctx.match[1];
    const { date } = nowInTz();

    if (action === 'back') {
      await ctx.answerCallbackQuery();
      awaitingInput.delete(ctx.from.id);
      return ctx.editMessageText(panelText(), {
        parse_mode: 'Markdown',
        reply_markup: adminPanel(),
      });
    }

    if (action === 'report') {
      await ctx.answerCallbackQuery();
      return ctx.reply(buildReport(date));
    }

    if (action === 'set_ask' || action === 'set_deadline') {
      awaitingInput.set(ctx.from.id, action === 'set_ask' ? 'ask' : 'deadline');
      await ctx.answerCallbackQuery();
      const label = action === 'set_ask' ? "so'rov yuborish" : 'javob muddati';
      return ctx.reply(`Yangi ${label} vaqtini yozing (masalan: 08:00):`, {
        reply_markup: backKeyboard(),
      });
    }

    if (action === 'days') {
      await ctx.answerCallbackQuery();
      return ctx.editMessageText('📅 Ish kunlarini tanlang (bosib yoqing/o\'chiring):', {
        reply_markup: daysKeyboard(),
      });
    }

    if (action.startsWith('day:')) {
      const d = Number(action.split(':')[1]);
      const set = new Set(getWorkingDays());
      if (set.has(d)) set.delete(d);
      else set.add(d);
      const sorted = [...set].sort((a, b) => a - b);
      setSetting('working_days', sorted.join(','));
      await ctx.answerCallbackQuery();
      return ctx.editMessageReplyMarkup({ reply_markup: daysKeyboard() });
    }

    if (action === 'users') {
      await ctx.answerCallbackQuery();
      const users = listActiveUsers.all();
      if (!users.length) return ctx.reply("Hali hech kim ro'yxatdan o'tmagan.");
      const lines = users.map(
        (u, i) => `${i + 1}. ${u.name} — ${u.department} — ${u.phone}`
      );
      return ctx.reply(`👥 Xodimlar (${users.length}):\n\n` + lines.join('\n'));
    }

    if (action === 'send_now') {
      await ctx.answerCallbackQuery({ text: 'Yuborilmoqda...' });
      const { sent, total } = await sendDailyQuestion(bot);
      return ctx.reply(`📨 So'rov yuborildi: ${sent}/${total} xodimga.`);
    }

    await ctx.answerCallbackQuery();
  });
}
