
# Medifind AI Service (Adds Core AI/ML to Your Chatbot)

This folder adds **three AI features** requested in the Instructions docx:
1) **Symptom-based medicine recommendation** (TF‑IDF + Nearest Neighbors)
2) **Clustering-based alternatives** when a medicine is unavailable (KMeans)
3) **Computer vision pill/bottle recognition** endpoint with a lightweight baseline (ready to swap with a pretrained CNN)

> Built in **Python** (FastAPI + scikit-learn). No "just JavaScript" heuristics.

## Quickstart

```bash
cd ai_service
python3 -m venv .venv && source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Train the text models
python train_models.py

# Run the API
uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```

Endpoints:
- `POST /recommend`  → { symptoms, top_k } → symptom-based suggestions
- `GET  /alternatives?name=Paracetamol 500&top_k=4` → cluster neighbors
- `POST /pill-recognize` (multipart image upload) → predicted label

### Vision Notes
- By default, `pill-recognize` uses a **feature-baseline** (grayscale 64×64 vector + cosine similarity).
- To improve results quickly:
  - Put reference images into `ai_service/cv_samples/` (e.g., `paracetamol_500.jpg`, `ibuprofen_200.png`). The endpoint will return the **nearest** known label.
  - Or swap in a pretrained CNN (PyTorch / Keras). You only need to:
    1. Load the model at startup.
    2. Replace `image_to_vec()` with the model's embedding/extract function.
    3. Optionally build an ANN index for speed.

## Frontend/Chatbot Integration

When the user asks about symptoms, call `/recommend`. If the top result is `out_of_stock`, also call `/alternatives` with that medicine name.

When the user uploads a photo of a pill/bottle, send it to `/pill-recognize` and show the prediction + link to the medicine detail page (if present).

### Example (Node/React fetch)

```js
// Symptom → recommend
const res = await fetch('http://localhost:8000/recommend', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ symptoms: userInput, top_k: 5 })
});
const data = await res.json();

// Alternatives
const alt = await fetch(`http://localhost:8000/alternatives?name=${encodeURIComponent(selectedMed)}&top_k=4`)
  .then(r => r.json());

// Image upload → pill-recognize
const form = new FormData();
form.append('file', file); // File from <input type="file">
const pred = await fetch('http://localhost:8000/pill-recognize', { method: 'POST', body: form })
  .then(r => r.json());
```

## Files
- `meds.csv` – small demo dataset (extend with your real data)
- `train_models.py` – builds TF‑IDF, NearestNeighbors, KMeans and saves `symptom_model.pkl`
- `app.py` – FastAPI app exposing the AI endpoints
- `cv_samples/` – optional folder for reference images (create and add your images)

---

**Deliverable status:** Fully working for (1) recommendation and (2) clustering. Vision endpoint is wired and returns matches when you add reference images; also ready to swap to a pretrained CNN.
