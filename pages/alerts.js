// frontend/pages/alerts.js
import Sidebar from "../components/Sidebar";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch("/api/alert");
        const arr = await res.json();
        if (!mounted) return;
        setAlerts((arr || []).slice().reverse()); // latest first
      } catch (e) {
        console.error("Error fetching alerts:", e);
      }
    }
    load();
    const t = setInterval(load, 2000);
    return () => {
      mounted = false;
      clearInterval(t);
    };
  }, []);

  return (
    <div className="app-root">
      <Sidebar />
      <main className="main-area">
        <header className="topbar">
          <div>
            <div className="page-title">Alerts</div>
            <div className="muted small">All stored alerts</div>
          </div>

          <div className="top-right">
            <Link href="/" className="btn-ghost">Back to Dashboard</Link>
          </div>
        </header>

        <div className="content">
          <div className="card">
            {alerts.length === 0 ? (
              <div className="muted">No alerts recorded yet.</div>
            ) : (
              alerts.map((a, i) => (
                <div className="alert-record" key={i} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ width: 110, flex: "0 0 110px" }}>
                    {a.snapshot ? (
                      <img
                        src={a.snapshot}
                        alt="thumb"
                        style={{ width: 110, height: 64, objectFit: "cover", borderRadius: 6, cursor: "pointer" }}
                        onClick={() => setPreview(a.snapshot)}
                      />
                    ) : (
                      <div style={{ width: 110, height: 64, borderRadius: 6, background: "rgba(255,255,255,0.02)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--muted)" }}>
                        No image
                      </div>
                    )}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ fontWeight: 800, color: "var(--accent)" }}>{a.detected}</div>
                      <div style={{ fontSize: 16 }}>{Math.round((a.prob ?? 0) * 100)}%</div>
                    </div>

                    <div className="muted small" style={{ marginTop: 6 }}>
                      {a.timestamp || a.snapshot_time || "--"}
                    </div>

                    <div style={{ marginTop: 8, display: "flex", gap: 12, fontSize: 13 }}>
                      <div>Frame: {a.snapshot_frame ?? (a.frames_analyzed ? "see details" : "--")}</div>
                      {a.stealing_prob !== undefined && (
                        <div>Steal: {Math.round(a.stealing_prob * 100)}%</div>
                      )}
                      {a.vandalism_prob !== undefined && (
                        <div>Vandal: {Math.round(a.vandalism_prob * 100)}%</div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {/* preview modal */}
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
    </div>
  );
}
