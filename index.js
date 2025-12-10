// server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs/promises');
const path = require('path');
const multer = require('multer');
const { createWorker, PSM } = require('tesseract.js');
const sharp = require('sharp');
const Fuse = require('fuse.js');
// If Node < 18, uncomment next line and `npm i node-fetch`
// const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

// increase JSON limits if you expect big payloads
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// ---- Mount AI routes (bridges to Python FastAPI) ----
const aiRoutes = require('./aiRoutes');     // <— make sure aiRoutes.js is in same folder
app.use('/api/ai', aiRoutes);               // exposes /api/ai/recommend, /alternatives, /pill-recognize

// Multer for upload-prescription (OCR)
const upload = multer({ dest: 'uploads/' });

// ---- Types (optional JSDoc instead of TS interface) ----
/**
 * @typedef {Object} Medicine
 * @property {number} id
 * @property {string} name
 * @property {?string} genericName
 * @property {string} description
 * @property {string} dosage
 * @property {string} form
 * @property {string} category
 * @property {string[]} symptoms
 * @property {string[]} contraindications
 * @property {?string[]} sideEffects
 * @property {string[]} activeIngredients
 * @property {'OTC'|'Prescription Only'} [status]
 * @property {string[]} [availabilityRegion]
 */

// In-memory state
/** @type {Medicine[]} */
let medicines = [];
let fuse;

// util: delete temp file later
const safeUnlink = (filePath) => {
  setTimeout(() => {
    fs.unlink(filePath).catch((err) =>
      console.error(`Failed to delete temp file: ${filePath}`, err)
    );
  }, 100);
};

// ---- Gemini helper ----
async function askGemini(userMessage) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Gemini API Key not set in .env');

  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const systemPrompt = `You are "MediFind AI", a helpful assistant for a capstone project called MediFind.
Your purpose is to answer questions about the medicines and symptoms, and to give medical advice.
Project Summary: MediFind is an AI-powered platform that helps users find locally available medicines based on their symptoms and allergies.
It features a symptom search, a prescription scanner (OCR), OTC/Prescription filters, and an emergency alert for critical symptoms.
The data is currently focused on specific cities in Texas.
Give the answer in readable bullet points, each medicine in its own block.
Your tone should be helpful, concise, and professional. Also use the medicine list in the database to provide accurate information. Provide necessary medical advice and a medicine card.`;

  const payload = {
    systemInstruction: {
      role: 'system',
      parts: [{ text: systemPrompt }]
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userMessage }]
      }
    ]
  };

  const geminiResponse = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const rawResponse = await geminiResponse.text();
  if (!geminiResponse.ok) {
    throw new Error(`Gemini API request failed (${geminiResponse.status}): ${rawResponse}`);
  }

  const result = JSON.parse(rawResponse);
  return result.candidates?.[0]?.content?.parts?.[0]?.text || "I couldn’t generate a response.";
}

// ---- OCR Prescription Upload Route (auto-asks Gemini) ----
app.post('/api/upload-prescription', upload.single('prescription'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

  const worker = await createWorker('eng');
  const filePath = req.file.path;

  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });

    const preprocessedImageBuffer = await sharp(filePath)
      .grayscale()
      .modulate({ brightness: 1.2, saturation: 1.2 })
      .sharpen()
      .toBuffer();

    const { data: { text } } = await worker.recognize(preprocessedImageBuffer);
    await worker.terminate();

    const lowerCaseText = text.toLowerCase();
    const foundMedicinesMap = new Map();
    const words = lowerCaseText.split(/[\s,.\n\r]+/);
    const stopWords = new Set(['a','an','the','for','take','dr','patient','date','rx','as','to','daily']);

    for (const word of words) {
      if (word.length > 3 && !stopWords.has(word)) {
        const results = fuse.search(word);
        if (results.length > 0 && results[0].score < 0.3) {
          const matchedMedicine = results[0].item;
          if (!foundMedicinesMap.has(matchedMedicine.id)) {
            foundMedicinesMap.set(matchedMedicine.id, matchedMedicine);
          }
        }
      }
    }

    const foundMedicines = Array.from(foundMedicinesMap.values());
    const dosageRegex = /\b\d+\s?m[cg]\b/ig;
    const frequencyRegex = /\b(once|twice|three times)\s+a\s+day|every\s+\d+\s?hours\b/ig;
    const extractedDosages = lowerCaseText.match(dosageRegex) || [];
    const extractedFrequencies = lowerCaseText.match(frequencyRegex) || [];

    const geminiMessage = `Here is the extracted prescription text: "${text}".
The system also matched these medicines: ${foundMedicines.map(m => m.name).join(", ") || "None"}.
Generate a short summary for the user and list the matched medicines.`;

    let aiReply = "";
    try {
      aiReply = await askGemini(geminiMessage);
    } catch (err) {
      console.error("Gemini failed:", err);
      aiReply = "I could not generate a summary at the moment.";
    }

    res.json({
      extractedText: text,
      foundMedicines,
      extractedDosages,
      extractedFrequencies,
      aiSummary: aiReply
    });

  } catch (error) {
    console.error('Error processing prescription:', error);
    try { await worker.terminate(); } catch {}
    res.status(500).json({ error: 'Failed to process prescription.' });
  } finally {
    safeUnlink(filePath);
  }
});

// ---- Standalone Chatbot Route ----
app.post('/api/chatbot', async (req, res) => {
  const userMessage = req.body.message;
  if (!userMessage) return res.status(400).json({ error: 'Message is required.' });

  try {
    const reply = await askGemini(userMessage);
    res.json({ reply });
  } catch (err) {
    console.error("Error contacting Gemini API:", err);
    res.status(500).json({ error: "Sorry, I'm having trouble connecting. Please try again later." });
  }
});

// ---- Medicine Search ----
app.post('/api/medicines/search', (req, res) => {
  const { query, region, allergies, filter } = req.body;
  const vagueTerms = ['sick', 'unwell', 'not feeling good', 'pain', 'ill', 'bad'];
  const lowerCaseQuery = (query || '').toLowerCase().trim();

  if (lowerCaseQuery && (lowerCaseQuery.length < 4 || vagueTerms.some(term => lowerCaseQuery.includes(term)))) {
    return res.json({
      type: 'clarification',
      questions: [
        "To help you better, could you describe the main symptom? (e.g., headache, cough, stomach ache)",
        "Do you have a fever?",
        "How long have you been feeling this way?"
      ]
    });
  }

  let filteredMedicines = [...medicines];

  if (lowerCaseQuery) {
    filteredMedicines = filteredMedicines.filter(medicine =>
      medicine.symptoms.some(symptom => lowerCaseQuery.includes(symptom.toLowerCase()))
    );
  }

  if (allergies) {
    const lowerCaseAllergies = allergies.toLowerCase().split(',').map(a => a.trim()).filter(Boolean);
    if (lowerCaseAllergies.length > 0) {
      filteredMedicines = filteredMedicines.filter(medicine => {
        return !lowerCaseAllergies.some(allergy =>
          medicine.contraindications.some(c => c.toLowerCase().includes(allergy)) ||
          medicine.activeIngredients.some(i => i.toLowerCase().includes(allergy))
        );
      });
    }
  }

  if (region && region !== 'All Regions') {
    filteredMedicines = filteredMedicines.filter(medicine =>
      medicine.availabilityRegion && medicine.availabilityRegion.includes(region)
    );
  }

  if (filter && filter !== 'All') {
    filteredMedicines = filteredMedicines.filter(medicine =>
      medicine.status && medicine.status === filter
    );
  }

  res.json({ type: 'results', medicines: filteredMedicines });
});

// ---- Startup: data load + server listen ----
const startServer = async () => {
  try {
    const uploadsDir = path.join(__dirname, 'uploads');
    try { await fs.access(uploadsDir); } catch { await fs.mkdir(uploadsDir); }

    const dataPath = path.join(__dirname, './cleaned_expanded_medicine_dataset.json');
    const fileContent = await fs.readFile(dataPath, 'utf-8');
    medicines = JSON.parse(fileContent);

    const options = {
      keys: ['name', 'genericName'],
      includeScore: true,
      threshold: 0.3,
      minMatchCharLength: 4,
    };
    fuse = new Fuse(medicines, options);

    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
      console.log(`${medicines.length} medicines loaded successfully.`);
    });
  } catch (error) {
    console.error("Failed to load medicine data or start server:", error);
    process.exit(1);
  }
};

startServer();
