import { Router } from 'express';
import MockTest from '../models/MockTest.js';
import { protect } from '../middleware/auth.js';
import { ApiError, asyncHandler, isDate, num, pct, required, round } from '../utils/helpers.js';

const router = Router();
router.use(protect);

function parse(body, partial = false) {
  const out = {};
  const set = (key, fn) => { if (body[key] !== undefined) out[key] = fn(body[key]); };
  set('name', (v) => required(v, 'Test name'));
  set('date', (v) => { if (!isDate(v)) throw new ApiError(400, 'Invalid test date'); return v; });
  set('totalMarks', (v) => num(v, 'Total marks', { min: 1 }));
  set('marksObtained', (v) => num(v, 'Marks obtained', { min: 0 }));
  set('correct', (v) => num(v, 'Correct questions', { integer: true }));
  set('incorrect', (v) => num(v, 'Incorrect questions', { integer: true }));
  set('unattempted', (v) => num(v, 'Unattempted questions', { integer: true }));
  set('durationMin', (v) => num(v, 'Duration', { min: 0 }));
  set('strongSubjects', (v) => String(v || '').slice(0, 1000));
  set('weakSubjects', (v) => String(v || '').slice(0, 1000));
  set('notes', (v) => String(v || '').slice(0, 10000));
  if (out.marksObtained !== undefined && out.totalMarks !== undefined && out.marksObtained > out.totalMarks) {
    throw new ApiError(400, 'Marks obtained cannot exceed total marks');
  }
  if (!partial) for (const k of ['name', 'date', 'totalMarks']) if (out[k] === undefined) throw new ApiError(400, `${k} is required`);
  return out;
}

function stats(rows) {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
  const scores = sorted.map((t) => round((t.marksObtained / t.totalMarks) * 100));
  const avg = scores.length ? round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const best = scores.length ? Math.max(...scores) : 0;
  const latest = scores.length ? scores[scores.length - 1] : 0;
  const subjectCount = {};
  const weakCount = {};
  for (const t of rows) {
    for (const s of String(t.strongSubjects || '').split(',').map((x) => x.trim()).filter(Boolean)) subjectCount[s] = (subjectCount[s] || 0) + 1;
    for (const s of String(t.weakSubjects || '').split(',').map((x) => x.trim()).filter(Boolean)) weakCount[s] = (weakCount[s] || 0) + 1;
  }
  return {
    count: rows.length,
    best,
    average: avg,
    latest,
    improvement: scores.length > 1 ? round(scores[scores.length - 1] - scores[0]) : 0,
    trend: sorted.map((t, i) => ({
      date: t.date, name: t.name, score: scores[i],
      accuracy: t.accuracy(), marksObtained: t.marksObtained, totalMarks: t.totalMarks,
    })),
    accuracyTrend: sorted.map((t) => ({ date: t.date, name: t.name, accuracy: t.accuracy() })),
    strongSubjects: Object.entries(subjectCount).map(([subject, count]) => ({ subject, count })).sort((a, b) => b.count - a.count),
    weakSubjects: Object.entries(weakCount).map(([subject, count]) => ({ subject, count })).sort((a, b) => b.count - a.count),
  };
}

router.get('/', asyncHandler(async (req, res) => {
  const q = { user: req.user._id };
  if (req.query.from) q.date = { $gte: String(req.query.from) };
  if (req.query.to) q.date = { ...(q.date || {}), $lte: String(req.query.to) };
  const all = await MockTest.find({ user: req.user._id });
  const tests = await MockTest.find(q).sort({ date: -1, createdAt: -1 }).limit(500);
  res.json({ success: true, tests, stats: stats(all) });
}));

router.post('/', asyncHandler(async (req, res) => {
  const test = await MockTest.create({ user: req.user._id, ...parse(req.body) });
  res.status(201).json({ success: true, test });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const test = await MockTest.findOne({ _id: req.params.id, user: req.user._id });
  if (!test) throw new ApiError(404, 'Mock test not found');
  Object.assign(test, parse(req.body, true));
  await test.save();
  res.json({ success: true, test });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const test = await MockTest.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!test) throw new ApiError(404, 'Mock test not found');
  res.json({ success: true, message: 'Mock test deleted' });
}));

export default router;
