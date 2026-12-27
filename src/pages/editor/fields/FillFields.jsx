export default function FillFields({ draft, onChange }) {
  return (
    <>
      <label>Sentence
        <textarea rows={4} placeholder="Sound travels through the air as a [wave, sound wave]." value={draft.text} onChange={(e) => onChange({ text: e.target.value })} />
        <small>Put each answer in [square brackets]. To accept more than one answer, separate them with commas.</small>
      </label>
      <label>Word bank (optional)
        <input placeholder="wave, particle, echo" value={draft.bank} onChange={(e) => onChange({ bank: e.target.value })} />
        <small>Separate the words with commas.</small>
      </label>
      <label>Hints (optional)
        <textarea rows={3} value={draft.hints} onChange={(e) => onChange({ hints: e.target.value })} />
        <small>One line for each blank, in order. Students see it when that blank is wrong.</small>
      </label>
    </>
  );
}
