import { Bot } from 'grammy';
import { config } from './config.js';
import './db.js'; // ensure schema is created
import { registerRegistrationHandlers } from './handlers/registration.js';
import { registerResponseHandlers } from './handlers/response.js';
import { registerAdminHandlers } from './handlers/admin.js';
import { startScheduler } from './scheduler.js';

const bot = new Bot(config.botToken);

// Order matters: admin handlers (commands + admin text input) get first crack,
// then the daily-answer callbacks, then the registration state machine.
registerAdminHandlers(bot);
registerResponseHandlers(bot);
registerRegistrationHandlers(bot);

bot.catch((err) => {
  console.error('Bot error:', err?.error || err);
});

// Register the command menu users see in Telegram.
await bot.api.setMyCommands([
  { command: 'start', description: "Ro'yxatdan o'tish" },
  { command: 'tushlik', description: 'Bugungi tushlikni belgilash' },
  { command: 'update', description: "Ma'lumotlarni yangilash" },
  { command: 'whoami', description: 'Telegram ID' },
  { command: 'admin', description: 'Admin panel' },
  { command: 'report', description: 'Bugungi hisobot (admin)' },
]);

startScheduler(bot);

console.log(`✅ Bot started. Timezone: ${config.timezone}`);
bot.start({
  onStart: (info) => console.log(`🤖 Running as @${info.username}`),
});
