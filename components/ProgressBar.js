// frontend/components/ProgressBar.js
export default function ProgressBar({ percent = 0 }) {
  return (
    <div className="progress-wrap" aria-hidden>
      <div className="progress-bg">
        <div
          className="progress-fill"
          style={{ width: `${percent}%`, boxShadow: `0 0 12px rgba(255,0,60,${Math.min(0.9, percent/120)})` }}
        />
      </div>
      <div className="progress-text">{percent}%</div>
    </div>
  );
}
