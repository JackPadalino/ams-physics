export default function ProgressBar({ value, max, label }) {
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <i style={{ width: `${max ? value / max * 100 : 0}%` }} />
    </div>
  );
}
