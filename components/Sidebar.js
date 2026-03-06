// frontend/components/Sidebar.js
import Link from "next/link";
import { useRouter } from "next/router";

export default function Sidebar() {
  const router = useRouter();
  const path = router.pathname;

  const isDashboard = path === "/";
  const isAlerts = path === "/alerts";

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-title">ARES</div>
        <div className="brand-sub">Administrator Access</div>
      </div>

      <nav className="nav">
        {/* Dashboard - clickable */}
        <Link href="/" className={`nav-item ${isDashboard ? "nav-active" : ""}`}>
          Dashboard
        </Link>

        {/* Cameras - greyed out (not clickable) */}
        <div className="nav-item disabled">Cameras</div>

        {/* Alerts - clickable and shown as active when on /alerts */}
        <Link
          href="/alerts"
          className={`nav-item ${isAlerts ? "nav-active" : "nav-alert"}`}
        >
          Alerts
        </Link>

        {/* Analytics - greyed out */}
        <div className="nav-item disabled">Analytics</div>

        {/* Settings - greyed out */}
        <div className="nav-item disabled">Settings</div>
      </nav>

      <div className="sidebar-bottom">
        <div className="small">
          Status: <span className="status-active">Active</span>
        </div>
        <div className="small muted">Threats: 0</div>
      </div>
    </aside>
  );
}
