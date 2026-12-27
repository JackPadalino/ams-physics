export default function WriteFields({ draft, onChange }) {
  return (
    <>
      <label>Fewest words <input className="short" type="number" min="1" max="300" value={draft.min} onChange={(e) => onChange({ min: e.target.value })} /></label>
      <label>Did you… (optional)
        <textarea rows={3} placeholder="say what sound needs to travel?" value={draft.look} onChange={(e) => onChange({ look: e.target.value })} />
        <small>One on each line. Students check their answer against this list after they submit it.</small>
      </label>
    </>
  );
}
