import React, { useState } from "react";
import { recognizePill } from "../api/aiService";

const PillUpload: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [resp, setResp] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const onUpload = async () => {
    if (!file) return;
    setLoading(true);
    setErr(null);
    setResp(null);
    try {
      const data = await recognizePill(file);
      setResp(data);
    } catch (e: any) {
      setErr(e.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-10 p-6 bg-white rounded-xl shadow">
      <h3 className="text-xl font-semibold mb-3">📷 Pill / Bottle Recognition</h3>
      <div className="flex items-center gap-3">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
          onClick={onUpload}
          disabled={!file || loading}
        >
          {loading ? "Identifying..." : "Identify"}
        </button>
      </div>

      {err && <p className="text-red-500 mt-3">{err}</p>}

      {resp && (
        <pre className="mt-4 text-sm bg-slate-100 p-3 rounded overflow-auto">
{JSON.stringify(resp, null, 2)}
        </pre>
      )}
    </div>
  );
};

export default PillUpload;
