// A list of rows in a form that can be added to, changed and removed. Each row needs a `key`.
// The newest added row has isNew, so it can take the keyboard.
export function useRows(rows, onChange) {
  return {
    add: (row) => onChange([...rows.map((r) => ({ ...r, isNew: false })), { ...row, isNew: true }]),
    change: (key, part) => onChange(rows.map((r) => r.key === key ? { ...r, ...part } : r)),
    remove: (key) => onChange(rows.filter((r) => r.key !== key)),
  };
}
