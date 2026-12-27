// One big number on a dashboard. color: 'red', 'yellow', 'violet', or nothing. `long` is for text instead of a number.
export default function StatTile({ value, label, color = '', long = false }) {
  return <div className={`box stat ${color}${long ? ' long' : ''}`}><b>{value}</b><span>{label}</span></div>;
}
