// frontend/components/DashboardLayout.js
import React from "react";

export default function DashboardLayout({ children }) {
  return (
    <div className="app-root">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">ARES</div>
          <div className="brand-sub">Administrator Access</div>
        </div>

        <nav className="side-nav">
          <button className="nav-btn active">Dashboard</button>
          <button className="nav-btn">Cameras</button>
          <button className="nav-btn">Alerts</button>
          <button className="nav-btn">Analytics</button>
          <button className="nav-btn">Settings</button>
        </nav>

        <div className="sidebar-bottom">
          <div>Status: <span className="status">Active</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="page-title">Live Surveillance</div>
          <div className="top-right">System Online</div>
        </header>

        <div className="content">{children}</div>
      </main>
    </div>
  );
}
