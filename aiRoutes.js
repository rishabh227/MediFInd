// ==========================
// server/aiRoutes.js
// ==========================
// This file acts as a bridge between your Node backend and the Python FastAPI AI service.
// It forwards symptom, alternative, and image recognition requests to the Python API running on port 8000.

const express = require('express');
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const FormData = require('form-data');
const multer = require('multer'); // for handling file uploads
const router = express.Router();

const upload = multer();
const AI_BASE = process.env.AI_BASE || 'http://localhost:8000'; // FastAPI service URL

// ==========================
// 1️⃣ SYMPTOM-BASED RECOMMENDATION
// ==========================
router.post('/recommend', async (req, res) => {
  try {
    const { symptoms, top_k = 5 } = req.body;

    const r = await fetch(`${AI_BASE}/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symptoms, top_k })
    });

    const data = await r.json();
    res.json(data);
  } catch (err) {
    console.error('Error in /recommend:', err.message);
    res.status(500).json({ error: 'AI service not reachable' });
  }
});

// ==========================
// 2️⃣ MEDICINE ALTERNATIVES
// ==========================
router.get('/alternatives', async (req, res) => {
  try {
    const name = req.query.name || '';
    const top_k = req.query.top_k || 4;

    const r = await fetch(`${AI_BASE}/alternatives?name=${encodeURIComponent(name)}&top_k=${top_k}`);
    const data = await r.json();
    res.json(data);
  } catch (err) {
    console.error('Error in /alternatives:', err.message);
    res.status(500).json({ error: 'AI service not reachable' });
  }
});

// ==========================
// 3️⃣ PILL / IMAGE RECOGNITION
// ==========================
router.post('/pill-recognize', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const form = new FormData();
    form.append('file', req.file.buffer, req.file.originalname);

    const r = await fetch(`${AI_BASE}/pill-recognize`, {
      method: 'POST',
      body: form
    });

    const data = await r.json();
    res.json(data);
  } catch (err) {
    console.error('Error in /pill-recognize:', err.message);
    res.status(500).json({ error: 'AI service not reachable' });
  }
});

// ==========================
// EXPORT ROUTER
// ==========================
module.exports = router;
