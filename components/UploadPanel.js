// frontend/components/UploadPanel.js

import { useState } from "react";

export default function UploadPanel() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    setResult(null);

    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/detect-video", {
      method: "POST",
      body: form,
    });

    const data = await res.json();
    setResult(data);
    setLoading(false);
  }

  return (
    <div style={styles.wrapper}>
      <h2 style={styles.title}>CCTV Footage</h2>

      <div style={styles.cctvFrame}>
        {!loading && !result && (
          <label style={styles.uploadBtn}>
            Upload Footage
            <input type="file" accept="video/*" onChange={handleUpload} hidden />
          </label>
        )}

        {loading && <p style={styles.loading}>Analyzing video…</p>}

        {result && (
          <div style={styles.resultBox}>
            <div style={styles.finalDetection}>
              {result.detected}
              <span style={styles.percent}>
                {Math.round(result.prob * 100)}%
              </span>
            </div>

            <div style={styles.stats}>
              <div>Stealing: {Math.round(result.stealing_prob * 100)}%</div>
              <div>Vandalism: {Math.round(result.vandalism_prob * 100)}%</div>
              <div>Frames: {result.frames_analyzed}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  wrapper: { marginTop: "20px" },
  title: { color: "white", fontSize: "22px" },
  cctvFrame: {
    marginTop: "10px",
    width: "100%",
    height: "350px",
    borderRadius: "10px",
    border: "2px solid #1f2937",
    background: "#0c121f",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  uploadBtn: {
    padding: "14px 24px",
    background: "#22c55e",
    color: "black",
    fontSize: "18px",
    borderRadius: "8px",
    cursor: "pointer",
  },
  loading: { color: "white", fontSize: "20px" },

  resultBox: { textAlign: "center" },

  finalDetection: {
    fontSize: "40px",
    color: "#22c55e",
    fontWeight: "bold",
  },

  percent: { marginLeft: "10px", fontSize: "30px", color: "#60a5fa" },

  stats: {
    marginTop: "10px",
    fontSize: "18px",
    color: "#9ca3af",
  },
};
