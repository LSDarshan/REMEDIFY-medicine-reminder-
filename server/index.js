require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const { db } = require('./db');
const { startScheduler } = require('./scheduler');

const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/profile', (_req, res) => {
  const row = db.prepare('SELECT phone FROM profile WHERE id = 1').get();
  res.json({ phone: row?.phone || '' });
});

app.post('/api/profile', (req, res) => {
  const phone = String(req.body?.phone || '').trim();
  db.prepare('UPDATE profile SET phone = ? WHERE id = 1').run(phone);
  res.json({ ok: true, phone });
});

app.get('/api/medicines', (_req, res) => {
  const rows = db
    .prepare('SELECT id, name, dose, times_json AS timesJson, created_at AS createdAt FROM medicines ORDER BY created_at DESC')
    .all();
  res.json(
    rows.map(r => ({
      id: r.id,
      name: r.name,
      dose: r.dose || '',
      times: JSON.parse(r.timesJson || '[]'),
      createdAt: r.createdAt,
    }))
  );
});

app.post('/api/medicines', (req, res) => {
  const med = req.body?.medicine || {};
  const id = String(med.id || '').trim();
  const name = String(med.name || '').trim();
  const dose = String(med.dose || '').trim();
  const times = Array.isArray(med.times) ? med.times.map(String) : [];
  const createdAt = Number(med.createdAt || Date.now());

  if (!id || !name) return res.status(400).json({ ok: false, error: 'Missing id/name' });

  db.prepare(
    `INSERT INTO medicines (id, name, dose, times_json, created_at)
     VALUES (@id, @name, @dose, @times_json, @created_at)
     ON CONFLICT(id) DO UPDATE SET
       name=excluded.name,
       dose=excluded.dose,
       times_json=excluded.times_json`
  ).run({
    id,
    name,
    dose,
    times_json: JSON.stringify(times),
    created_at: createdAt,
  });

  res.json({ ok: true });
});

app.delete('/api/medicines/:id', (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!id) return res.status(400).json({ ok: false });
  db.prepare('DELETE FROM medicines WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/medicines/replace', (req, res) => {
  const meds = Array.isArray(req.body?.medicines) ? req.body.medicines : [];
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM medicines').run();
    const stmt = db.prepare(
      'INSERT INTO medicines (id, name, dose, times_json, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    for (const m of meds) {
      const id = String(m.id || '').trim();
      const name = String(m.name || '').trim();
      if (!id || !name) continue;
      const dose = String(m.dose || '').trim();
      const times = Array.isArray(m.times) ? m.times.map(String) : [];
      const createdAt = Number(m.createdAt || Date.now());
      stmt.run(id, name, dose, JSON.stringify(times), createdAt);
    }
  });
  tx();
  res.json({ ok: true });
});

const port = Number(process.env.PORT || 5050);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Remedify server running on http://localhost:${port}`);
  startScheduler();
});

