const API_BASE =
  import.meta.env.VITE_BACKEND_URL?.replace(/\/$/, "") ||
  "http://localhost:5000/api/ai";

export type Recommendation = {
  name: string;
  match_score: number;
  uses: string;
  ingredients: string;
  availability: "in_stock" | "out_of_stock" | string;
};

export type RecommendResponse = {
  query: string;
  results: Recommendation[];
};

export type AlternativesResponse = {
  target: string;
  cluster_id: number;
  alternatives: Array<{
    name: string;
    similarity: number;
    uses: string;
    ingredients: string;
    availability: string;
  }>;
};

export async function getRecommendations(
  symptoms: string,
  top_k = 5
): Promise<RecommendResponse> {
  const res = await fetch(`${API_BASE}/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symptoms, top_k }),
  });
  if (!res.ok) throw new Error("Failed to get recommendations");
  return res.json();
}

export async function getAlternatives(
  name: string,
  top_k = 4
): Promise<AlternativesResponse> {
  const res = await fetch(
    `${API_BASE}/alternatives?name=${encodeURIComponent(name)}&top_k=${top_k}`
  );
  if (!res.ok) throw new Error("Failed to get alternatives");
  return res.json();
}

export async function recognizePill(file: File): Promise<any> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/pill-recognize`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error("Failed to recognize pill");
  return res.json();
}
