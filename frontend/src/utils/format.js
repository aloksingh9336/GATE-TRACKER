import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import isToday from 'dayjs/plugin/isToday';

dayjs.extend(customParseFormat);
dayjs.extend(isToday);

export const todayStr = () => dayjs().format('YYYY-MM-DD');
export const shiftDate = (date, days) => dayjs(date).add(days, 'day').format('YYYY-MM-DD');
export const fmtDate = (date, f = 'DD MMM YYYY') => (date ? dayjs(date).format(f) : '—');
export const isTodayDate = (date) => dayjs(date).isToday();
export const daysUntil = (date) => dayjs(date).startOf('day').diff(dayjs().startOf('day'), 'day');
export const minutesToHours = (m) => Math.round((Number(m || 0) / 60) * 100) / 100;
export const fmtHours = (m) => `${minutesToHours(m)}h`;
export const fmtNumber = (n) => Number(n || 0).toLocaleString('en-IN');
export const uid = () => Math.random().toString(36).slice(2, 10);

export function duration(start, end) {
  if (!start || !end) return 0;
  const a = dayjs(`2000-01-01 ${start}`, 'YYYY-MM-DD HH:mm');
  const b = dayjs(`2000-01-01 ${end}`, 'YYYY-MM-DD HH:mm');
  return Math.max(0, b.diff(a, 'minute'));
}

export const STATUS_COLORS = {
  'Not Started': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  'In Progress': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  Completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  Correct: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  Incorrect: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  Skipped: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  'Not Attempted': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  Easy: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  Hard: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  Weak: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  Average: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  Strong: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
};

export const SUBJECT_COLORS = ['#6366f1', '#0ea5e9', '#14b8a6', '#f59e0b', '#ef4444', '#a855f7', '#22c55e', '#f97316', '#64748b', '#ec4899', '#3b82f6', '#84cc16'];

export const downloadText = (filename, text, type = 'text/plain;charset=utf-8') => {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
