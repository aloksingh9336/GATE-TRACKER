import { Router } from 'express';
import ErrorNote, { MISTAKE_TYPES } from '../models/ErrorNote.js';
import { protect } from '../middleware/auth.js';
import { ApiError, asyncHandler, isDate, oneOf, required } from '../utils/helpers.js';

const router = Router();
router.use(protect);

function parse(body, partial = false) {
  const out = {};
  const set = (key, fn) => { if (body[key] !== undefined) out[key] = fn(body[key]); };
  set('date', (v) => { if (!isDate(v)) throw new ApiError(400, 'Invalid date'); return v; });
  set('subject', (v) => required(v, 'Subject'));
  set('topic', (v) => required(v, 'Topic'));
  set('question', (v) => String(v || '').slice(0, 2000));
  set('mistake', (v) => required(v, 'Mistake'));
  set('explanation', (v) => String(v || '').slice(0, 10000));
  set('mistakeType', (v) => oneOf(v, MISTAKE_TYPES, 'Mistake type'));
  set('resolved', (v) => !!v);
  if (!partial) for (const k of ['subject', 'topic', 'mistake']) if (!out[k]) throw new ApiError(400, `${k} is required`);
  return out;
}

router.get('/', asyncHandler(async (req, res) => {
  const q = { user: req.user._id };
  for (const key of ['subject', 'topic', 'mistakeType']) if (req.query[key]) q[key] = String(req.query[key]);
  if (req.query.resolved === 'true') q.resolved = true;
  if (req.query.resolved === 'false') q.resolved = false;
  if (req.query.search) {
    const term = String(req.query.search);
    q.$or = ['question', 'mistake', 'explanation', 'topic'].map((k) => ({ [k]: { $regex: term, $options: 'i' } }));
  }
  const notes = await ErrorNote.find(q).sort({ date: -1, createdAt: -1 }).limit(1000);
  res.json({ success: true, errors: notes, mistakeTypes: MISTAKE_TYPES });
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = parse(req.body);
  if (!data.date) data.date = new Date().toISOString().slice(0, 10);
  if (data.resolved) data.resolvedAt = data.date;
  const note = await ErrorNote.create({ user: req.user._id, ...data });
  res.status(201).json({ success: true, error: note });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const note = await ErrorNote.findOne({ _id: req.params.id, user: req.user._id });
  if (!note) throw new ApiError(404, 'Error note not found');
  const wasResolved = note.resolved;
  Object.assign(note, parse(req.body, true));
  if (note.resolved && !wasResolved) note.resolvedAt = new Date().toISOString().slice(0, 10);
  if (!note.resolved) note.resolvedAt = null;
  await note.save();
  res.json({ success: true, error: note });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const note = await ErrorNote.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!note) throw new ApiError(404, 'Error note not found');
  res.json({ success: true, message: 'Error note deleted' });
}));

export default router;
