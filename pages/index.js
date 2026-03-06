// frontend/pages/index.js
import Sidebar from "../components/Sidebar";
import CCTVGrid from "../components/CCTVGrid";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function Home() {
  const [latestAlert, setLatestAlert] = useState(null);
  const [preview, setPreview] = useState(null);
  const [jsonPreview, setJsonPreview] = useState(null);
  const [processingStatuses, setProcessingStatuses] = useState({});

  useEffect(() => {
    let mounted = true;

    async function poll() {
      try {
        const res = await fetch("/api/alert");
        if (!res.ok) return;

        const arr = await res.json();
        if (!mounted) return;

        if (arr && arr.length > 0) setLatestAlert(arr[arr.length - 1]);
        else setLatestAlert(null);
      } catch (e) {}
    }

    poll();
    const t = setInterval(poll, 2000);

    return () => {
      mounted = false;
      clearInterval(t);
    };
  }, []);

  // polling processing-status
  useEffect(() => {
    let mounted = true;

    async function pollStatuses() {
      try {
        const res = await fetch("/api/processing-status");
        if (!res.ok) return;

        const obj = await res.json();
        if (!mounted) return;

        setProcessingStatuses(obj || {});
      } catch (e) {}
    }

    pollStatuses();
    const tt = setInterval(pollStatuses, 1000);

    return () => {
      mounted = false;
      clearInterval(tt);
    };
  }, []);

  // compute aggregate progress
  const activePct = (() => {
    const vals = Object.values(processingStatuses || {});
    if (!vals || vals.length === 0) return 0;

    let max = 0;
    vals.forEach((v) => {
      if (v && v.pct && v.pct > max) max = v.pct;
    });
    return max;
  })();

  // NEW — Detection color
  const detectionColor = (det) => {
    if (!det) return "var(--muted)";
    if (det === "Normal") return "#4CAF50";      // green
    if (det === "Stealing") return "#e74c3c";    // red
    if (det === "Vandalism") return "#f39c12";   // yellow/orange
    return "var(--muted)";
  };

  return (
    <div className="app-root">
      <Sidebar />

      <main className="main-area">
        <header className="topbar">
          <div>
            <div className="page-title">Live Surveillance</div>
            <div className="muted small">
              Real-time monitoring active • North District • ADMIN
            </div>
          </div>

          <div className="top-right">
            <div className="muted small">System Online</div>
          </div>
        </header>

        <div className="content">
          {/* TOP BANNER */}
          {latestAlert ? (
            <div className="alert-banner">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div className="alert-dot" />
                <div>
                  <div className="alert-title">Active Alert</div>
                  <div className="muted small">
                    {latestAlert.detected}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn-red">Notify Authorities</button>
                <Link href="/alerts" className="btn-ghost">View Details</Link>
              </div>
            </div>
          ) : (
            <div
              className="alert-banner muted"
              style={{ justifyContent: "space-between" }}
            >
              <div>No active alerts</div>
              <div className="muted small">All systems normal</div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 18 }}>
            <div>
              <CCTVGrid />
            </div>

            <aside>
              <div className="card">
                <div className="card-row">
                  <div>
                    <div className="stat-label">Federated Learning</div>
                    <div className="big-number">--</div>
                  </div>

                  <div>
                    <div className="stat-label">Model Accuracy</div>
                    <div className="big-number">--</div>
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <div className="stat-label muted">System Metrics</div>
                  <div className="muted small" style={{ marginTop: 8 }}>CPU Usage — --</div>
                  <div className="muted small">Memory — --</div>
                  <div className="muted small">Network — --</div>
                </div>

                {/* SNAPSHOT + RESULTS */}
                {latestAlert && (
                  <div style={{ marginTop: 18 }}>
                    <div className="stat-label">Detection Result</div>

                    {/* NEW: Snapshot from backend uses snapshot_b64 */}
                    {latestAlert.snapshot_b64 && (
                      <img
                        src={latestAlert.snapshot_b64}
                        alt="snapshot"
                        onClick={() => setPreview(latestAlert.snapshot_b64)}
                        style={{
                          width: "100%",
                          marginTop: 10,
                          borderRadius: 6,
                          cursor: "pointer",
                          transition: "0.2s",
                        }}
                      />
                    )}

                    <div className="muted small" style={{ marginTop: 8 }}>
                      <strong style={{ color: detectionColor(latestAlert.detected) }}>
                        {latestAlert.detected}
                      </strong>

                      <div>
                        Confidence:{" "}
                        {Math.round((latestAlert.prob ?? 0) * 100)}%
                      </div>

                      <div>Frames analyzed: {latestAlert.frames_analyzed ?? "--"}</div>
                      <div>Timestamp: {latestAlert.timestamp ?? "--"}</div>

                      {/* NEW: Normal Case */}
                      {latestAlert.detected === "Normal" ? (
                        <div style={{ marginTop: 6, color: "#4CAF50" }}>
                          No threat detected
                        </div>
                      ) : (
                        <>
                          <div>
                            Stealing Prob:{" "}
                            {Math.round((latestAlert.stealing_prob ?? 0) * 100)}%
                          </div>
                          <div>
                            Vandalism Prob:{" "}
                            {Math.round((latestAlert.vandalism_prob ?? 0) * 100)}%
                          </div>
                        </>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div style={{ marginTop: 10 }}>
                      <div className="progress-bar-outer">
                        <div
                          className="progress-bar-fill"
                          style={{ width: `${activePct}%` }}
                        />
                      </div>

                      {activePct > 0 && (
                        <div className="muted small" style={{ marginTop: 6 }}>
                          Processing — {activePct}%
                        </div>
                      )}
                    </div>

                    <button
                      className="btn-ghost"
                      style={{ marginTop: 10 }}
                      onClick={() => setJsonPreview(latestAlert)}
                    >
                      View Details
                    </button>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* IMAGE MODAL */}
      {preview && (
        <div
          onClick={() => setPreview(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            cursor: "zoom-out",
          }}
        >
          <img
            src={preview}
            style={{
              maxWidth: "90%",
              maxHeight: "90%",
              borderRadius: 8,
              boxShadow: "0 0 25px rgba(0,0,0,0.6)",
            }}
          />
        </div>
      )}

      {/* JSON MODAL */}
      {jsonPreview && (
        <div
          onClick={() => setJsonPreview(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.8)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 24,
            cursor: "zoom-out",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#071219",
              borderRadius: 8,
              padding: 18,
              width: "80%",
              maxHeight: "80%",
              overflow: "auto",
              border: "1px solid rgba(255,255,255,0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 800, color: "var(--accent)" }}>
                Alert JSON
              </div>
              <button className="btn-ghost" onClick={() => setJsonPreview(null)}>
                Close
              </button>
            </div>

            <pre style={{ marginTop: 12, fontSize: 13, color: "var(--muted)" }}>
              {JSON.stringify(jsonPreview, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
