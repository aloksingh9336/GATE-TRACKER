import { Router } from 'express';
import StudyLog, { STUDY_TYPES } from '../models/StudyLog.js';
import { protect } from '../middleware/auth.js';
import {
  ApiError, asyncHandler, durationMinutes, isDate, isTime,
  num, oneOf, pct, required, round,
} from '../utils/helpers.js';

const router = Router();
router.use(protect);

function parseBody(body, partial = false) {
  const out = {};
  const set = (key, fn) => { if (body[key] !== undefined) out[key] = fn(body[key]); };
  set('date', (v) => { if (!isDate(v)) throw new ApiError(400, 'Invalid date'); return v; });
  set('subject', (v) => required(v, 'Subject'));
  set('topic', (v) => required(v, 'Topic'));
  set('startTime', (v) => { if (!isTime(v)) throw new ApiError(400, 'Invalid start time'); return v; });
  set('endTime', (v) => { if (!isTime(v)) throw new ApiError(400, 'Invalid end time'); return v; });
  set('studyType', (v) => oneOf(v, STUDY_TYPES, 'Study type'));
  set('questionsAttempted', (v) => num(v, 'Questions attempted', { integer: true }));
  set('questionsCorrect', (v) => num(v, 'Questions correct', { integer: true }));
  set('questionsIncorrect', (v) => num(v, 'Questions incorrect', { integer: true }));
  set('notes', (v) => String(v || '').slice(0, 5000));

  const start = out.startTime ?? (partial ? null : null);
  const end = out.endTime;
  if (start && end) out.durationMinutes = durationMinutes(start, end);
  if (out.questionsCorrect + out.questionsIncorrect > out.questionsAttempted) {
    throw new ApiError(400, 'Correct + incorrect cannot exceed attempted questions');
  }
  if (!partial) {
    for (const key of ['date', 'subject', 'topic', 'startTime', 'endTime']) {
      if (!out[key]) throw new ApiError(400, `${key} is required`);
    }
    if (!out.durationMinutes) throw new ApiError(400, 'End time must be after start time');
  }
  return out;
}

router.get('/', asyncHandler(async (req, res) => {
  const q = { user: req.user._id };
  if (req.query.from || req.query.to) {
    q.date = {};
    if (req.query.from) q.date.$gte = String(req.query.from);
    if (req.query.to) q.date.$lte = String(req.query.to);
  }
  if (req.query.subject) q.subject = String(req.query.subject);
  if (req.query.date) q.date = String(req.query.date);
  if (req.query.studyType) q.studyType = String(req.query.studyType);
  const logs = await StudyLog.find(q).sort({ date: -1, startTime: -1 }).limit(1000);
  res.json({ success: true, logs });
}));

router.get('/summary', asyncHandler(async (req, res) => {
  const from = req.query.from ? String(req.query.from) : '1970-01-01';
  const to = req.query.to ? String(req.query.to) : '2999-12-31';
  const logs = await StudyLog.find({ user: req.user._id, date: { $gte: from, $lte: to } });
  const byDate = {};
  const bySubject = {};
  let questions = 0, correct = 0, minutes = 0;
  for (const l of logs) {
    byDate[l.date] = (byDate[l.date] || 0) + l.durationMinutes;
    bySubject[l.subject] = (bySubject[l.subject] || 0) + l.durationMinutes;
    minutes += l.durationMinutes;
    questions += l.questionsAttempted;
    correct += l.questionsCorrect;
  }
  res.json({
    success: true,
    totalMinutes: minutes,
    totalHours: round(minutes / 60),
    questions,
    correct,
    accuracy: pct(correct, questions),
    byDate: Object.entries(byDate).map(([date, m]) => ({ date, minutes: m, hours: round(m / 60, 2) })).sort((a, b) => a.date.localeCompare(b.date)),
    bySubject: Object.entries(bySubject).map(([subject, m]) => ({ subject, minutes: m, hours: round(m / 60, 2) })).sort((a, b) => b.minutes - a.minutes),
  });
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = parseBody(req.body);
  const log = await StudyLog.create({ user: req.user._id, ...data });
  res.status(201).json({ success: true, log });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const log = await StudyLog.findOne({ _id: req.params.id, user: req.user._id });
  if (!log) throw new ApiError(404, 'Study session not found');
  const merged = { ...log.toObject(), ...req.body };
  const data = parseBody(merged, true);
  Object.assign(log, data);
  await log.save();
  res.json({ success: true, log });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const log = await StudyLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!log) throw new ApiError(404, 'Study session not found');
  res.json({ success: true, message: 'Study session deleted' });
}));

export default router;
