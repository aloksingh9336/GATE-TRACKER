import { Router } from 'express';
import Pyq, { DIFFICULTIES, PYQ_STATUSES, MISTAKE_CATEGORIES } from '../models/Pyq.js';
import { protect } from '../middleware/auth.js';
import { ApiError, asyncHandler, isDate, num, oneOf, pct, required, round } from '../utils/helpers.js';

const router = Router();
router.use(protect);

function parse(body, partial = false) {
  const out = {};
  const set = (key, fn) => { if (body[key] !== undefined) out[key] = fn(body[key]); };
  set('subject', (v) => required(v, 'Subject'));
  set('topic', (v) => required(v, 'Topic'));
  set('year', (v) => num(v, 'Year', { min: 1990, max: 2100, integer: true }));
  set('questionNo', (v) => String(v || ''));
  set('marks', (v) => num(v, 'Marks', { min: 0, max: 100 }));
  set('difficulty', (v) => oneOf(v, DIFFICULTIES, 'Difficulty'));
  set('status', (v) => oneOf(v, PYQ_STATUSES, 'Status'));
  set('timeTakenMin', (v) => num(v, 'Time taken', { min: 0, max: 10000 }));
  set('mistakeCategory', (v) => oneOf(v, MISTAKE_CATEGORIES, 'Mistake category'));
  set('solutionNotes', (v) => String(v || '').slice(0, 10000));
  set('date', (v) => { if (!isDate(v)) throw new ApiError(400, 'Invalid date'); return v; });
  if (!partial) for (const k of ['subject', 'topic', 'year']) if (!out[k]) throw new ApiError(400, `${k} is required`);
  return out;
}

function stats(rows) {
  const attempted = rows.filter((r) => r.status !== 'Not Attempted');
  const correct = rows.filter((r) => r.status === 'Correct').length;
  const incorrect = rows.filter((r) => r.status === 'Incorrect').length;
  const skipped = rows.filter((r) => r.status === 'Skipped').length;
  const bySubject = {};
  const byYear = {};
  const byDifficulty = {};
  for (const r of attempted) {
    bySubject[r.subject] ??= { total: 0, correct: 0, incorrect: 0, accuracy: 0 };
    bySubject[r.subject].total += 1;
    if (r.status === 'Correct') bySubject[r.subject].correct += 1;
    if (r.status === 'Incorrect') bySubject[r.subject].incorrect += 1;
    byYear[r.year] = (byYear[r.year] || 0) + 1;
    byDifficulty[r.difficulty] = (byDifficulty[r.difficulty] || 0) + 1;
  }
  for (const s of Object.values(bySubject)) s.accuracy = pct(s.correct, s.total);
  return {
    total: rows.length,
    attempted: attempted.length,
    correct,
    incorrect,
    skipped,
    accuracy: pct(correct, attempted.length),
    bySubject: Object.entries(bySubject).map(([subject, v]) => ({ subject, ...v })).sort((a, b) => b.total - a.total),
    byYear: Object.entries(byYear).map(([year, count]) => ({ year: Number(year), count })).sort((a, b) => a.year - b.year),
    byDifficulty: Object.entries(byDifficulty).map(([difficulty, count]) => ({ difficulty, count })),
  };
}

router.get('/', asyncHandler(async (req, res) => {
  const q = { user: req.user._id };
  for (const key of ['subject', 'topic', 'difficulty', 'status']) if (req.query[key]) q[key] = String(req.query[key]);
  if (req.query.year) q.year = Number(req.query.year);
  if (req.query.search) q.$or = [
    { topic: { $regex: String(req.query.search), $options: 'i' } },
    { questionNo: { $regex: String(req.query.search), $options: 'i' } },
    { solutionNotes: { $regex: String(req.query.search), $options: 'i' } },
  ];
  const all = await Pyq.find({ user: req.user._id });
  const rows = await Pyq.find(q).sort({ year: -1, questionNo: 1, createdAt: -1 }).limit(2000);
  res.json({ success: true, pyqs: rows, stats: stats(all), options: { difficulties: DIFFICULTIES, statuses: PYQ_STATUSES, mistakeCategories: MISTAKE_CATEGORIES } });
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = parse(req.body);
  if (!data.date) data.date = new Date().toISOString().slice(0, 10);
  const pyq = await Pyq.create({ user: req.user._id, ...data });
  res.status(201).json({ success: true, pyq });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const pyq = await Pyq.findOne({ _id: req.params.id, user: req.user._id });
  if (!pyq) throw new ApiError(404, 'PYQ record not found');
  Object.assign(pyq, parse(req.body, true));
  await pyq.save();
  res.json({ success: true, pyq });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const pyq = await Pyq.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!pyq) throw new ApiError(404, 'PYQ record not found');
  res.json({ success: true, message: 'PYQ record deleted' });
}));

export default router;
