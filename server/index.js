require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Anthropic = require('@anthropic-ai/sdk');
const db = require('./db');

const app = express();
const PORT = 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// GET /api/jobs - return all jobs ordered by created_at DESC
app.get('/api/jobs', (req, res) => {
  try {
    const jobs = db.prepare('SELECT * FROM jobs ORDER BY created_at DESC').all();
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/jobs - insert new job
app.post('/api/jobs', (req, res) => {
  try {
    const { company, role, job_description, status, notes, date_applied } = req.body;
    const stmt = db.prepare(`
      INSERT INTO jobs (company, role, job_description, status, notes, date_applied)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      company,
      role,
      job_description,
      status || 'Applied',
      notes || '',
      date_applied
    );
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(job);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/jobs/:id - update any fields
app.put('/api/jobs/:id', (req, res) => {
  try {
    const { id } = req.params;
    const fields = req.body;
    const allowed = ['status', 'notes', 'ai_analysis', 'company', 'role', 'job_description', 'date_applied'];
    const updates = Object.keys(fields).filter(k => allowed.includes(k));

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const setClause = updates.map(k => `${k} = ?`).join(', ');
    const values = updates.map(k => fields[k]);
    values.push(id);

    db.prepare(`UPDATE jobs SET ${setClause} WHERE id = ?`).run(...values);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/jobs/:id - delete job
app.delete('/api/jobs/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM jobs WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/jobs/:id/analyze - AI analysis via Claude
app.post('/api/jobs/:id/analyze', async (req, res) => {
  try {
    const { id } = req.params;
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const message = await anthropic.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 1024,
      system: 'You are a career advisor helping a software engineering student optimize their job applications. Analyze job descriptions and provide actionable, specific advice.',
      messages: [
        {
          role: 'user',
          content: `Analyze this job description and provide: 1) Top 5 key skills/keywords the employer is looking for, 2) Match score (0-100%) based on a CS student profile with Java, Python, JavaScript, React, Node.js, Azure, SQL, API Security, SDLC experience, 3) Top 3 resume bullet points to emphasize for this role, 4) One sentence tip for the cover letter. Format your response in clear sections with headers.\n\nJob Description:\n${job.job_description}`
        }
      ]
    });

    const ai_analysis = message.content[0].text;
    db.prepare('UPDATE jobs SET ai_analysis = ? WHERE id = ?').run(ai_analysis, id);
    const updatedJob = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
    res.json(updatedJob);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`SmartHire server running on http://localhost:${PORT}`);
});
