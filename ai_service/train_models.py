
import pandas as pd
import numpy as np
import pickle
from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors
from sklearn.cluster import KMeans

here = Path(__file__).parent
data = pd.read_csv(here / "meds.csv")

# Build a 'text' field combining symptoms + uses + ingredients for better signal
data["text"] = (data["symptoms"].fillna('') + " " + 
                data["uses"].fillna('') + " " + 
                data["ingredients"].fillna(''))

# TF-IDF
vectorizer = TfidfVectorizer(ngram_range=(1,2), min_df=1, stop_words='english')
X = vectorizer.fit_transform(data["text"].values)

# Nearest neighbors (cosine) for symptom-based recommendation
nn = NearestNeighbors(n_neighbors=min(5, len(data)), metric='cosine')
nn.fit(X)

# KMeans clustering for alternatives (group similar meds)
k = min(4, len(data))  # small demo
kmeans = KMeans(n_clusters=k, n_init=10, random_state=42)
kmeans.fit(X)

artifacts = {
    "vectorizer": vectorizer,
    "X": X,
    "nn": nn,
    "kmeans": kmeans,
    "records": data.to_dict(orient="records"),
    "name_to_index": {row["name"].lower(): i for i, row in data.reset_index().iterrows()}
}

with open(here / "symptom_model.pkl", "wb") as f:
    pickle.dump(artifacts, f)

print("Training complete. Artifacts saved to symptom_model.pkl")
