// A small rounded label. kind: 'good', 'changed', 'teacher', or nothing.
export default function Pill({ kind = '', children }) {
  return <em className={`pill ${kind}`}>{children}</em>;
}
