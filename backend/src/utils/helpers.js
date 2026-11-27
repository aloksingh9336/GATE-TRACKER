import mongoose from 'mongoose';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const today = () => new Date().toISOString().slice(0, 10);

export const isDate = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export const isTime = (value) =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export function required(value, label) {
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
    throw new ApiError(400, `${label} is required`);
  }
  return typeof value === 'string' ? value.trim() : value;
}

export function num(value, label, { min = 0, max = Infinity, integer = false } = {}) {
  if (value === '' || value === null || value === undefined) return 0;
  const n = Number(value);
  if (!Number.isFinite(n)) throw new ApiError(400, `${label} must be a number`);
  if (n < min || n > max) throw new ApiError(400, `${label} must be between ${min} and ${max}`);
  if (integer && !Number.isInteger(n)) throw new ApiError(400, `${label} must be a whole number`);
  return n;
}

export function oneOf(value, options, label) {
  if (!options.includes(value)) throw new ApiError(400, `${label} must be one of: ${options.join(', ')}`);
  return value;
}

export function durationMinutes(start, end) {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  if (diff <= 0) throw new ApiError(400, 'End time must be after start time');
  return diff;
}

export const round = (n, digits = 1) => {
  const f = 10 ** digits;
  return Math.round((Number(n) || 0) * f) / f;
};

export const pct = (part, total) => (total > 0 ? round((part / total) * 100, 1) : 0);

export const dateRange = (from, to) => {
  const dates = [];
  const cur = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cur <= end && dates.length < 400) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
};

export const daysBetween = (a, b) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

export const toObjectId = (id, label = 'id') => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, `Invalid ${label}`);
  return id;
};
