// frontend/components/UploadFrame.js

import { useState } from "react";

export default function UploadFrame() {
  const [imageResult, setImageResult] = useState(null);
  const [videoResult, setVideoResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setImageResult(null);

    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/detect", {
      method: "POST",
      body: form,
    });

    const data = await res.json();
    setImageResult(data);
    setLoading(false);
  }

  async function handleVideoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setVideoResult(null);

    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/detect-video", {
      method: "POST",
      body: form,
    });

    const data = await res.json();
    setVideoResult(data);
    setLoading(false);
  }

  return (
    <div style={{ marginTop: 20 }}>
      <h2>Upload Media</h2>

      {/* Image */}
      <div style={{ marginBottom: 25 }}>
        <h3>Upload Image</h3>
        <input type="file" accept="image/*" onChange={handleImageUpload} />
        {imageResult && (
          <div style={{ marginTop: 10, padding: 10, border: "1px solid #ccc" }}>
            {imageResult.error ? (
              <div style={{ color: "red" }}>{imageResult.error}</div>
            ) : (
              <>
                <h4>Image Detection</h4>
                <div><b>Final:</b> {imageResult.detected} ({Math.round(imageResult.prob * 100)}%)</div>
                <div><b>Stealing (avg across models):</b> {Math.round(imageResult.stealing_prob * 100)}%</div>
                <div><b>Vandalism (avg across models):</b> {Math.round(imageResult.vandalism_prob * 100)}%</div>

                {imageResult.model1 && (
                  <div style={{ marginTop: 8 }}>
                    <small>Model1 — Steal: {Math.round(imageResult.model1.stealing * 100)}%, Vandal: {Math.round(imageResult.model1.vandalism * 100)}%</small><br/>
                    <small>Model2 — Steal: {Math.round(imageResult.model2.stealing * 100)}%, Vandal: {Math.round(imageResult.model2.vandalism * 100)}%</small>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Video */}
      <div>
        <h3>Upload Video</h3>
        <input type="file" accept="video/*" onChange={handleVideoUpload} />
        {videoResult && (
          <div style={{ marginTop: 10, padding: 10, border: "1px solid #ccc" }}>
            {videoResult.error ? (
              <div style={{ color: "red" }}>{videoResult.error}</div>
            ) : (
              <>
                <h4>Video Detection</h4>
                <div><b>Final:</b> {videoResult.detected} ({Math.round(videoResult.prob * 100)}%)</div>
                <div><b>Stealing (avg across frames & models):</b> {Math.round(videoResult.stealing_prob * 100)}%</div>
                <div><b>Vandalism (avg across frames & models):</b> {Math.round(videoResult.vandalism_prob * 100)}%</div>
                <div><b>Frames processed:</b> {videoResult.frames_analyzed} / {videoResult.total_frames_in_video || "?"}</div>
              </>
            )}
          </div>
        )}
      </div>

      {loading && <p style={{ marginTop: 10 }}>Processing… please wait…</p>}
    </div>
  );
}
