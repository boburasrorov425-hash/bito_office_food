import { config } from './config.js';
import { getSetting, setSetting } from './db.js';

// Admins = those listed in .env (ADMIN_IDS) plus any added live via /admin <code>.
export function getAdminIds() {
  const live = (getSetting('admin_ids') || '')
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  return [...new Set([...config.envAdminIds, ...live])];
}

export function isAdmin(telegramId) {
  return getAdminIds().includes(Number(telegramId));
}

export function addAdmin(telegramId) {
  const live = (getSetting('admin_ids') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!live.includes(String(telegramId))) {
    live.push(String(telegramId));
    setSetting('admin_ids', live.join(','));
  }
}
