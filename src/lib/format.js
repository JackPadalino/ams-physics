// Small helpers for showing names, dates and counts.
export const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const dateAndTime = (at) => at ? new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
export const dateOnly = (at) => at ? new Date(at).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
export const initials = (name) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
export const userName = (person) => (person.email ?? '').split('@')[0];

// "3" reads as "Period 3", but "Period 3" and "Lunch" stay as typed
export const periodLabel = (period) => /^\d/.test(period) ? `Period ${period}` : period;
export const classLabel = (c) => `${c.name}, ${periodLabel(c.period)}`;

const lastNameFirst = (p) => (p.displayName ?? '').trim().split(/\s+/).reverse().join(' ').toLowerCase();
export const byLastName = (a, b) => lastNameFirst(a).localeCompare(lastNameFirst(b));
