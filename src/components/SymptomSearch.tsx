import React, { useState } from "react";
import { getRecommendations, getAlternatives, Recommendation } from "../api/aiService";

const SymptomSearch: React.FC = () => {
  const [symptoms, setSymptoms] = useState("");
  const [results, setResults] = useState<Recommendation[]>([]);
  const [alts, setAlts] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleRecommend = async () => {
    setLoading(true);
    setErr(null);
    setAlts([]);
    try {
      const data = await getRecommendations(symptoms);
      setResults(data.results || []);
      if (data.results?.length) {
        const first = data.results[0];
        if (first.availability !== "in_stock") {
          const alt = await getAlternatives(first.name, 4);
          // coerce to same shape for display
          setAlts(
            alt.alternatives.map(a => ({
              name: a.name,
              match_score: a.similarity,
              uses: a.uses,
              ingredients: a.ingredients,
              availability: a.availability as any,
            }))
          );
        }
      }
    } catch (e: any) {
      setErr(e.message || "Failed to fetch");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-10 p-6 bg-white rounded-xl shadow">
      <h3 className="text-xl font-semibold mb-3">💊 AI Medicine Recommender</h3>
      <div className="flex gap-2">
        <input
          className="flex-1 border rounded px-3 py-2"
          value={symptoms}
          onChange={(e) => setSymptoms(e.target.value)}
          placeholder="Type your symptoms (e.g., fever headache)"
        />
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          onClick={handleRecommend}
          disabled={loading || !symptoms.trim()}
        >
          {loading ? "Finding..." : "Find Medicines"}
        </button>
      </div>

      {err && <p className="text-red-500 mt-3">{err}</p>}

      {results.length > 0 && (
        <>
          <h4 className="mt-6 font-semibold">Results</h4>
          <ul className="mt-2 space-y-2">
            {results.map((r, i) => (
              <li key={i} className="border rounded p-3">
                <div className="font-semibold">{r.name}</div>
                <div className="text-sm text-gray-600">{r.uses}</div>
                <div className="text-xs text-gray-500">
                  Score: {r.match_score.toFixed(3)} · {r.availability}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {alts.length > 0 && (
        <>
          <h4 className="mt-6 font-semibold">Alternatives (top)</h4>
          <ul className="mt-2 space-y-2">
            {alts.map((a, i) => (
              <li key={i} className="border rounded p-3">
                <div className="font-semibold">{a.name}</div>
                <div className="text-sm text-gray-600">{a.uses}</div>
                <div className="text-xs text-gray-500">
                  Similarity: {a.match_score.toFixed(3)} · {a.availability}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default SymptomSearch;
