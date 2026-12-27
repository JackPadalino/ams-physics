// What a list shows when there's nothing in it yet.
export default function EmptyState({ title, icon, children }) {
  return (
    <div className="nothing">
      {icon && <span className="nothing-icon" aria-hidden="true">{icon}</span>}
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
