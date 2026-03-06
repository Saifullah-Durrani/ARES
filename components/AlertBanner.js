// frontend/components/AlertBanner.js
export default function AlertBanner() {
  // This is just a static banner. Later you can wire this to real alerts.
  return (
    <div className="alert-banner">
      <div className="alert-left">
        <div className="alert-dot" />
        <div>
          <div className="alert-title">Active Alert</div>
          <div className="muted">Fight detected at Station Terminal</div>
        </div>
      </div>
      <div className="alert-actions">
        <button className="btn-red">Notify Authorities</button>
        <button className="btn-ghost">View Details</button>
      </div>
    </div>
  );
}
