import { t, DEPARTMENTS } from '../i18n.js';
import { db, getUser, ensureUser, setUserField } from '../db.js';
import { departmentKeyboard } from '../keyboards.js';

const resetToNameStep = db.prepare("UPDATE users SET reg_step = 'name' WHERE telegram_id = ?");

// Basic Uzbek phone check: optional +, 9-15 digits.
function looksLikePhone(s) {
  const cleaned = s.replace(/[\s\-()]/g, '');
  return /^\+?\d{9,15}$/.test(cleaned);
}
function cleanPhone(s) {
  return s.replace(/[\s\-()]/g, '');
}

export function registerRegistrationHandlers(bot) {
  // /start begins (or restarts) registration.
  bot.command('start', async (ctx) => {
    const id = ctx.from.id;
    const existing = getUser.get(id);
    if (existing && existing.reg_step === null) {
      return ctx.reply(t.alreadyRegistered(existing));
    }
    ensureUser(id, new Date().toISOString());
    return ctx.reply(t.askName);
  });

  // /update lets a registered user re-enter their details.
  bot.command('update', async (ctx) => {
    const id = ctx.from.id;
    ensureUser(id, new Date().toISOString());
    resetToNameStep.run(id);
    return ctx.reply(t.askName);
  });

  // Free-text messages drive the registration state machine.
  // Returns true if it consumed the message.
  bot.on('message:text', async (ctx, next) => {
    const text = ctx.message.text.trim();
    if (text.startsWith('/')) return next(); // let commands through
    const user = getUser.get(ctx.from.id);
    if (!user || user.reg_step === null) return next(); // not registering

    if (user.reg_step === 'name') {
      setUserField.name.run(text, ctx.from.id);
      return ctx.reply(t.askDepartment, { reply_markup: departmentKeyboard() });
    }
    if (user.reg_step === 'department') {
      // Department is chosen via buttons now — nudge them to tap one.
      return ctx.reply(t.pickDepartment, { reply_markup: departmentKeyboard() });
    }
    if (user.reg_step === 'phone') {
      if (!looksLikePhone(text)) return ctx.reply(t.badPhone);
      setUserField.phone.run(cleanPhone(text), ctx.from.id);
      const done = getUser.get(ctx.from.id);
      return ctx.reply(t.registered(done));
    }
    return next();
  });

  // Department button tap during registration. Callback data: `dept:<index>`
  bot.callbackQuery(/^dept:(\d+)$/, async (ctx) => {
    const idx = Number(ctx.match[1]);
    const name = DEPARTMENTS[idx];
    const user = getUser.get(ctx.from.id);
    if (!name || !user || user.reg_step !== 'department') {
      return ctx.answerCallbackQuery();
    }
    setUserField.department.run(name, ctx.from.id);
    await ctx.answerCallbackQuery();
    try {
      await ctx.editMessageText(`🏢 Bo'lim: ${name}`);
    } catch {}
    return ctx.reply(t.askPhone);
  });
}
