import { daysBetween, today } from './helpers.js';

export function computeStreak(studyDates, restDates = []) {
  const study = new Set(studyDates);
  const rest = new Set(restDates);
  const t = today();
  let cursor = t;
  let streak = 0;
  // A missing today does not break the streak until the day is over.
  if (!study.has(cursor)) cursor = shift(cursor, -1);
  let guard = 0;
  while (guard < 2000) {
    guard += 1;
    if (study.has(cursor)) {
      streak += 1;
    } else if (!rest.has(cursor)) {
      break;
    }
    cursor = shift(cursor, -1);
  }
  return streak;
}

export function shift(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function lastActiveGap(subjectDates, subject, ref = today()) {
  const dates = subjectDates[subject] || [];
  if (!dates.length) return null;
  const latest = dates.reduce((a, b) => (a > b ? a : b));
  return daysBetween(latest, ref);
}
