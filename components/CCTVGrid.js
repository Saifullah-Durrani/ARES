// frontend/components/CCTVGrid.js
import { useState, useRef, useEffect } from "react";

const TILE_IDS = [
  { id: "downtown", label: "Downtown Plaza", sub: "Main St" },
  { id: "station", label: "Station Terminal", sub: "Central Hub" },
  { id: "park", label: "Park Avenue", sub: "West Side" },
  { id: "commercial", label: "Commercial Zone", sub: "Market Rd" },
];

function storageKey(id) {
  return `cctv_tile_state_${id}`;
}

export default function CCTVGrid() {
  return (
    <div className="cctv-section">
      <div className="cctv-header">
        <div>
          <h3 className="section-title">Live Camera Feed Grid</h3>
          <div className="muted small">4 active camera feeds</div>
        </div>
        <div className="fl-right stats-box">
          <div className="muted small">Active Alert</div>
          {/* main page reads latest alert from server; small indicator only */}
          <div className="muted small">No active alerts</div>
        </div>
      </div>

      <div className="cctv-grid">
        {TILE_IDS.map((tile) => (
          <Tile key={tile.id} tile={tile} />
        ))}
      </div>
    </div>
  );
}

/* ---------------- TILE ---------------- */
function Tile({ tile }) {
  const fileRef = useRef(null);
  const videoRef = useRef(null);

  // hooks must be declared unconditionally
  const [hydrated, setHydrated] = useState(false);
  const [videoSrc, setVideoSrc] = useState(null);
  const [result, setResult] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [pct, setPct] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);

  // hydrate from localStorage on client
  useEffect(() => {
    setHydrated(true);
    try {
      const raw = localStorage.getItem(storageKey(tile.id));
      if (raw) {
        const s = JSON.parse(raw);
        setVideoSrc(s.videoSrc || null);
        setResult(s.result || null);
        setUploading(s.uploading || false);
        setPct(s.pct || 0);
        setAnalyzing(s.analyzing || false);
      }
    } catch (e) {
      /* ignore */
    }
  }, [tile.id]);

  // persist to localStorage when client state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        storageKey(tile.id),
        JSON.stringify({ videoSrc, result, uploading, pct, analyzing })
      );
    } catch {}
  }, [hydrated, videoSrc, result, uploading, pct, analyzing, tile.id]);

  // helper: capture frame from video at given time (returns dataURL)
  function captureFrameAt(timeSec) {
    return new Promise((resolve) => {
      const v = videoRef.current;
      if (!v) return resolve(null);

      const safeSeek = () => {
        const canvas = document.createElement("canvas");
        canvas.width = v.videoWidth || 320;
        canvas.height = v.videoHeight || 180;
        const ctx = canvas.getContext("2d");
        try {
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
          resolve(dataUrl);
        } catch (e) {
          resolve(null);
        }
      };

      // If video metadata not loaded, use current frame
      if (typeof timeSec === "number" && !isNaN(timeSec) && v.readyState >= 1) {
        const oldHandler = v.onseeked;
        const cleanup = () => {
          v.onseeked = oldHandler;
        };
        v.onseeked = () => {
          safeSeek();
          cleanup();
        };
        try {
          v.currentTime = Math.max(0, Math.min(timeSec, v.duration - 0.05));
        } catch (e) {
          // if seeking fails, fallback to immediate capture
          safeSeek();
          cleanup();
        }
      } else {
        // fallback: capture current frame
        try {
          safeSeek();
        } catch {
          resolve(null);
        }
      }
    });
  }

  // file selected
  function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);

    setVideoSrc(url);
    setResult(null);
    setUploading(true);
    setPct(0);
    setAnalyzing(false);

    sendVideo(file, url);
  }

  // Core: send video to backend; then create snapshot fallback and POST to /api/alert
  function sendVideo(file, localUrl) {
    const form = new FormData();
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/detect-video", true);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        const percent = Math.round((ev.loaded / ev.total) * 70); // reserve last 30% for processing
        setPct(percent);
      }
    };

    xhr.onload = async () => {
      setUploading(false);
      setAnalyzing(true);
      setPct(80);

      let json = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch (err) {
        setAnalyzing(false);
        setResult({ error: "Invalid backend response" });
        setPct(0);
        return;
      }

      // Prefer backend-provided snapshot keys
      const snapshotFromBackend =
        json.snapshot || json.snapshot_b64 || null;

      // If no backend snapshot & detection strong, capture a frame client-side
      let finalSnapshot = snapshotFromBackend || null;

      const prob = json.prob ?? json.probability ?? 0;
      // only attempt capture if detection is meaningful (>= 0.5)
      if (!finalSnapshot && prob >= 0.5 && videoRef.current) {
        try {
          // choose a sensible capture time:
          // if backend provides frames info try to estimate, otherwise use currentTime or mid
          let captureTime = null;
          if (json.snapshot_time) {
            // if backend returned a timecode (seconds), use it
            captureTime = Number(json.snapshot_time) || null;
          } else if (json.snapshot_frame && json.total_frames_in_video) {
            // estimate time by frame index
            const idx = Number(json.snapshot_frame);
            const total = Number(json.total_frames_in_video) || null;
            if (!isNaN(idx) && total && videoRef.current.duration) {
              captureTime = (idx / total) * videoRef.current.duration;
            }
          } else if (videoRef.current.duration) {
            // default: middle of the video
            captureTime = Math.min(1.0, videoRef.current.duration / 2);
          }

          const dataUrl = await captureFrameAt(captureTime);
          if (dataUrl) finalSnapshot = dataUrl;
        } catch (e) {
          // ignore capture errors
        }
      }

      // Build payload to store as alert (frontend-side metadata + snapshot)
      const payload = {
        ...json,
        snapshot: finalSnapshot,
        // allow timestamp if backend sent one
        timestamp: json.timestamp ?? new Date().toISOString(),
      };

      // POST to Next.js API to store alert (this is your existing /api/alert in Next)
      try {
        await fetch("/api/alert", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch (e) {
        // don't block UI if store fails
        console.error("Failed to POST alert to /api/alert:", e);
      }

      // update UI state
      setPct(100);
      setAnalyzing(false);
      setResult(json);

      // cleanup revoke objectURL after short delay (so video stays playable briefly)
      setTimeout(() => {
        try {
          if (localUrl) URL.revokeObjectURL(localUrl);
        } catch {}
      }, 4000);
    };

    xhr.onerror = () => {
      setUploading(false);
      setAnalyzing(false);
      setPct(0);
      setResult({ error: "Upload failed" });
    };

    // autoplay (do not loop)
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.muted = true;
        videoRef.current.play().catch(() => {});
      }
    }, 200);

    xhr.send(form);
  }

  function resetTile() {
    setVideoSrc(null);
    setResult(null);
    setUploading(false);
    setAnalyzing(false);
    setPct(0);
    try {
      localStorage.removeItem(storageKey(tile.id));
    } catch {}
  }

  // SSR placeholder until hydrated
  if (!hydrated) {
    return (
      <div className="cctv-tile">
        <div className="tile-inner">
          <div className="tile-center" />
        </div>
        <div className="tile-footer" style={{ position: "relative", zIndex: 3 }}>
          <div>{tile.label}</div>
          <small className="muted">{tile.sub}</small>
        </div>
      </div>
    );
  }

  return (
    <div className="cctv-tile">
      <div className="tile-inner">
        <div className="tile-center">
          {/* show video only after hydrated */}
          {videoSrc ? (
            <video
              ref={videoRef}
              src={videoSrc}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: 6,
                zIndex: 1,
              }}
              playsInline
              controls={false}
              autoPlay
              // loop intentionally removed
            />
          ) : null}

          {/* upload UI */}
          {!videoSrc && !uploading && !analyzing && !result && (
            <div className="upload-wrapper">
              <button
                className="upload-btn"
                onClick={() => fileRef.current && fileRef.current.click()}
              >
                Upload Footage
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="video/*"
                style={{ display: "none" }}
                onChange={onFile}
              />
            </div>
          )}

          {/* progress */}
          {(uploading || analyzing) && (
            <div style={{ width: "70%", textAlign: "center" }}>
              <div className="progress-bar-outer">
                <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="muted small" style={{ marginTop: 8 }}>
                {uploading ? `Uploading — ${pct}%` : `Analyzing — ${pct}%`}
              </div>
            </div>
          )}

          {/* brief result overlay (small) */}
          {result && !result.error && (
            <div className="station-result">
              <div className="result-detected">{result.detected}</div>
              <div className="result-percent">
                {Math.round((result.prob ?? result.probability ?? 0) * 100)}%
              </div>
            </div>
          )}
          {result && result.error && <div className="result-error">Error: {result.error}</div>}
        </div>
      </div>

      <div className="tile-footer" style={{ position: "relative", zIndex: 3 }}>
        <div>{tile.label}</div>
        <small className="muted">{tile.sub}</small>

        {/* Reset sits inside footer (footer above video) */}
        <div style={{ marginTop: 6, display: "flex", gap: 8 }}>
          <button className="btn-ghost" onClick={resetTile}>
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
