import 'dotenv/config';

function parseIds(raw) {
  return (raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n));
}

export const config = {
  botToken: process.env.BOT_TOKEN,
  envAdminIds: parseIds(process.env.ADMIN_IDS),
  adminSetupCode: process.env.ADMIN_SETUP_CODE || '',
  timezone: process.env.TZ || 'Asia/Tashkent',
  dbPath: process.env.DB_PATH || './lunch.db',
};

if (!config.botToken) {
  console.error('❌ BOT_TOKEN is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}
