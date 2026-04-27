const cron = require('node-cron');
const { db } = require('./db');

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toHHMM(d) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function todayKey(d) {
  const yyyy = d.getFullYear();
  const mm = pad2(d.getMonth() + 1);
  const dd = pad2(d.getDate());
  return `${yyyy}-${mm}-${dd}`;
}

function getProfile() {
  return db.prepare('SELECT phone FROM profile WHERE id = 1').get();
}

function getMedicines() {
  return db.prepare('SELECT id, name, dose, times_json FROM medicines ORDER BY created_at DESC').all();
}

function markFiredOnce(key) {
  const stmt = db.prepare('INSERT OR IGNORE INTO fired (key, fired_at) VALUES (?, ?)');
  const res = stmt.run(key, Date.now());
  return res.changes === 1;
}

function cleanupOldFired() {
  // keep last 7 days
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  db.prepare('DELETE FROM fired WHERE fired_at < ?').run(cutoff);
}

function createSmsClient() {
  const sid = process.env.TWILIO_ACCOUNT_SID || '';
  const token = process.env.TWILIO_AUTH_TOKEN || '';
  const from = process.env.TWILIO_FROM || '';
  if (!sid || !token || !from) return null;
  // eslint-disable-next-line global-require
  const twilio = require('twilio');
  const client = twilio(sid, token);
  return { client, from };
}

async function sendSms(to, body) {
  const sms = createSmsClient();
  if (!sms) {
    // fallback for local dev: show in server logs
    // eslint-disable-next-line no-console
    console.log(`[SMS disabled] To: ${to} | ${body}`);
    return { ok: false, disabled: true };
  }
  await sms.client.messages.create({ to, from: sms.from, body });
  return { ok: true };
}

function startScheduler() {
  cleanupOldFired();

  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      const hhmm = toHHMM(now);
      const day = todayKey(now);
      const { phone } = getProfile() || { phone: '' };
      if (!phone) return;

      const meds = getMedicines();
      for (const m of meds) {
        let times = [];
        try {
          times = JSON.parse(m.times_json || '[]');
        } catch {
          times = [];
        }
        if (!Array.isArray(times) || !times.includes(hhmm)) continue;

        const key = `${day}|${m.id}|${hhmm}`;
        const first = markFiredOnce(key);
        if (!first) continue;

        const msg = `Remedify: Time to take ${m.name}${m.dose ? ` (${m.dose})` : ''} — ${hhmm}`;
        await sendSms(phone, msg);
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Scheduler tick error', e);
    }
  });
}

module.exports = { startScheduler };

