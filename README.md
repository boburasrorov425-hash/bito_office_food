# 🍽 Bito-Food — Office Lunch Attendance Bot

A Telegram bot that asks every registered office employee, on each working day,
whether they will eat lunch at the office. The office admin gets a report with
the exact head-count to order food, plus who still hasn't answered.

## How it works

1. An employee opens the bot and sends `/start`, then registers:
   **name → department → phone number**.
2. On each **working day** at the configured **ask time** (default `08:00`,
   timezone `Asia/Tashkent`), the bot messages everyone:
   *"🍽 Bugun ofisda tushlik qilasizmi?"* with **✅ Kelaman / ❌ Kelmayman**.
3. Employees can change their answer any time until the **deadline**
   (default `10:00`). After that, answers are locked.
4. At the deadline the **admin** automatically receives a report:
   - ✅ how many are coming (= how much food to order)
   - ❌ how many are not coming
   - ❓ **who hasn't answered** — each with name, department and phone
5. The admin can change the ask time, deadline, and working days from an
   in-bot **admin panel** — no code editing required.

## Setup

### 1. Create the bot & get a token
Message [@BotFather](https://t.me/BotFather) on Telegram → `/newbot` →
copy the token it gives you.

### 2. Configure
```bash
cp .env.example .env
```
Edit `.env`:
- `BOT_TOKEN` — the token from BotFather.
- `ADMIN_SETUP_CODE` — any secret you choose (used once to claim admin).
- `ADMIN_IDS` — optional; leave empty and claim admin from inside the bot.

### 3. Install & run
```bash
npm install
npm start
```

### 4. Become the admin
- Message your bot: `/whoami` to see your Telegram ID (optional).
- Send `/admin <your-ADMIN_SETUP_CODE>` — you're now an admin.
- Send `/admin` any time to open the panel.

## Admin panel

| Button | What it does |
|---|---|
| 📊 Bugungi hisobot | Today's report on demand |
| ⏰ So'rov vaqti | Change the daily ask time |
| 🔒 Muddat (deadline) | Change the answer deadline |
| 📅 Ish kunlari | Toggle which days the bot asks (Mon–Sun) |
| 👥 Xodimlar ro'yxati | List all registered employees |
| 📨 Hozir so'rov yuborish | Send the question right now (manual) |

Commands: `/report` (today's report), `/whoami`, `/update` (employee re-registers).

## Deploy on Railway

Railway keeps the bot online 24/7 and redeploys on every git push.

> ⚠️ **Important:** Railway's normal filesystem is wiped on each redeploy. The
> SQLite database (all registrations & answers) **must** live on a persistent
> Volume, or you lose your data every deploy.

1. Push this repo to GitHub (see below).
2. On [railway.app](https://railway.app): **New Project → Deploy from GitHub repo**
   → pick your repo. It auto-detects Node and runs `npm start`.
3. **Add a Volume:** in the service, **Settings → Volumes → New Volume**, mount
   path `/data`.
4. **Set variables** (service → **Variables**):
   | Key | Value |
   |---|---|
   | `BOT_TOKEN` | your BotFather token |
   | `ADMIN_IDS` | your Telegram ID (e.g. `5871947715`) |
   | `ADMIN_SETUP_CODE` | any secret |
   | `TZ` | `Asia/Tashkent` |
   | `DB_PATH` | `/data/lunch.db`  ← must be inside the Volume |
5. Redeploy. Check the **Deploy Logs** for `🤖 Running as @your_bot`.

Every `git push` to `main` now auto-deploys. Env vars are **not** in git.

## Keeping it online 24/7 (self-hosted VPS alternative)

The bot must stay running for the scheduled messages to fire. Options:

- **Cheapest reliable:** a small VPS (e.g. Hetzner CX22, DigitalOcean, or a
  local always-on mini-PC). Run under a process manager so it restarts:
  ```bash
  npm install -g pm2
  pm2 start src/index.js --name bito-food
  pm2 save && pm2 startup
  ```
- The scheduler is **restart-safe**: if the process was down at the ask time
  and comes back before the deadline, it still sends the question on boot.

## Data

Everything is stored locally in a single SQLite file (`lunch.db`) — no external
database needed. Back it up by copying that file.
