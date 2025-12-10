
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
from typing import List, Optional
import numpy as np
import pickle
from PIL import Image
import io

here = Path(__file__).parent
artifacts_path = here / "symptom_model.pkl"
artifacts = None

def load_artifacts():
    global artifacts
    if artifacts is None:
        with open(artifacts_path, "rb") as f:
            artifacts = pickle.load(f)
    return artifacts

app = FastAPI(title="Medifind AI Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RecommendIn(BaseModel):
    symptoms: str
    top_k: int = 5

@app.post("/recommend")
def recommend(inp: RecommendIn):
    A = load_artifacts()
    vec = A["vectorizer"].transform([inp.symptoms])
    dists, idxs = A["nn"].kneighbors(vec, n_neighbors=min(inp.top_k, len(A["records"])))
    results = []
    for dist, idx in zip(dists[0], idxs[0]):
        rec = A["records"][int(idx)]
        results.append({
            "name": rec["name"],
            "match_score": float(1.0 - dist),
            "uses": rec["uses"],
            "ingredients": rec["ingredients"],
            "availability": rec["availability"]
        })
    # Sort by availability preference (in_stock first), then score
    results.sort(key=lambda r: (r["availability"]!="in_stock", -r["match_score"]))
    return {"query": inp.symptoms, "results": results}

@app.get("/alternatives")
def alternatives(name: str, top_k: int = 4):
    A = load_artifacts()
    name_l = name.strip().lower()
    if name_l not in A["name_to_index"]:
        return JSONResponse(status_code=404, content={"error": "Medicine not found"})
    idx = A["name_to_index"][name_l]
    X = A["X"]
    kmeans = A["kmeans"]
    cluster = int(kmeans.labels_[idx])
    # get meds in same cluster
    cluster_idxs = np.where(kmeans.labels_ == cluster)[0]
    # rank by cosine similarity
    base = X[idx]
    sims = (X[cluster_idxs] @ base.T).toarray().reshape(-1)  # since TF-IDF is L2 norm by default, dot ~ cosine
    order = np.argsort(-sims)
    results = []
    for j in order[:top_k+1]:  # include self; we'll filter out
        ridx = int(cluster_idxs[j])
        rec = A["records"][ridx]
        if rec["name"].strip().lower() == name_l:
            continue
        results.append({
            "name": rec["name"],
            "similarity": float(sims[j]),
            "uses": rec["uses"],
            "ingredients": rec["ingredients"],
            "availability": rec["availability"]
        })
        if len(results) >= top_k:
            break
    return {"target": name, "cluster_id": cluster, "alternatives": results}

def image_to_vec(im: Image.Image):
    # Lightweight "vision" baseline: resize, convert to grayscale, flatten
    im = im.convert("L").resize((64,64))
    arr = np.asarray(im, dtype=np.float32).flatten()
    arr = (arr - arr.mean()) / (arr.std() + 1e-6)
    return arr

# Simple image index (optional) for demo purposes
cv_index_dir = here / "cv_samples"
cv_index = []
if cv_index_dir.exists():
    for p in cv_index_dir.glob("*.*"):
        try:
            im = Image.open(p).copy()
            vec = image_to_vec(im)
            cv_index.append((p.name, vec))
        except Exception:
            pass

@app.post("/pill-recognize")
async def pill_recognize(file: UploadFile = File(...)):
    content = await file.read()
    try:
        im = Image.open(io.BytesIO(content)).copy()
    except Exception:
        return JSONResponse(status_code=400, content={"error":"Invalid image"})
    qvec = image_to_vec(im)
    # If no index, return a placeholder response with guidance
    if not cv_index:
        return {
            "prediction": "unknown",
            "confidence": 0.0,
            "note": "No vision index found. Add reference images to ai_service/cv_samples to enable nearest-match recognition. This endpoint is wired and ready for a pretrained CNN if provided."
        }
    # nearest neighbor by cosine similarity
    sims = []
    for name, vec in cv_index:
        sim = float(np.dot(qvec, vec) / (np.linalg.norm(qvec)*np.linalg.norm(vec) + 1e-9))
        sims.append((name, sim))
    sims.sort(key=lambda x: -x[1])
    best_name, best_sim = sims[0]
    # Try to map file name to medicine name by stem
    best_label = Path(best_name).stem.replace("_"," ").title()
    return {"prediction": best_label, "confidence": best_sim}

@app.get("/health")
def health():
    return {"ok": True}
