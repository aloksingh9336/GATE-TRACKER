import { Router } from 'express';
import { randomUUID } from 'crypto';
import Day, { DEFAULT_TASKS } from '../models/Day.js';
import { protect } from '../middleware/auth.js';
import { ApiError, asyncHandler, isDate, required } from '../utils/helpers.js';
import { getOrCreateDay } from '../utils/day.js';

const router = Router();
router.use(protect);

router.get('/', asyncHandler(async (req, res) => {
  const query = {};
  if (req.query.from) query.date = { $gte: String(req.query.from) };
  if (req.query.to) query.date = { ...(query.date || {}), $lte: String(req.query.to) };
  const days = await Day.find({ user: req.user._id, ...query }).sort({ date: 1 });
  res.json({ success: true, days, defaultTasks: DEFAULT_TASKS });
}));

router.get('/:date', asyncHandler(async (req, res) => {
  if (!isDate(req.params.date)) throw new ApiError(400, 'Invalid date');
  const day = await getOrCreateDay(req.user._id, req.params.date);
  res.json({ success: true, day, completion: day.completion() });
}));

router.put('/:date', asyncHandler(async (req, res) => {
  if (!isDate(req.params.date)) throw new ApiError(400, 'Invalid date');
  const day = await getOrCreateDay(req.user._id, req.params.date);
  if (req.body.restDay !== undefined) day.restDay = !!req.body.restDay;
  if (Array.isArray(req.body.tasks)) {
    for (const t of req.body.tasks) {
      if (!t) continue;
      const existing = day.tasks.find((x) => x.id === String(t.id));
      if (existing) existing.done = !!t.done;
    }
  }
  await day.save();
  res.json({ success: true, day, completion: day.completion() });
}));

router.post('/:date/tasks', asyncHandler(async (req, res) => {
  if (!isDate(req.params.date)) throw new ApiError(400, 'Invalid date');
  const title = required(req.body.title, 'Task title');
  const day = await getOrCreateDay(req.user._id, req.params.date);
  day.tasks.push({ id: `custom-${randomUUID()}`, title, done: false, custom: true });
  await day.save();
  res.status(201).json({ success: true, day, completion: day.completion() });
}));

router.put('/:date/tasks/:id', asyncHandler(async (req, res) => {
  const day = await Day.findOne({ user: req.user._id, date: req.params.date });
  if (!day) throw new ApiError(404, 'Day not found');
  const task = day.tasks.find((t) => t.id === req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  if (req.body.title !== undefined) task.title = required(req.body.title, 'Task title');
  if (req.body.done !== undefined) task.done = !!req.body.done;
  await day.save();
  res.json({ success: true, day, completion: day.completion() });
}));

router.delete('/:date/tasks/:id', asyncHandler(async (req, res) => {
  const day = await Day.findOne({ user: req.user._id, date: req.params.date });
  if (!day) throw new ApiError(404, 'Day not found');
  const task = day.tasks.find((t) => t.id === req.params.id);
  if (!task || !task.custom) throw new ApiError(400, 'Only custom tasks can be deleted');
  day.tasks.pull(task._id);
  await day.save();
  res.json({ success: true, day, completion: day.completion() });
}));

router.post('/reset-defaults', asyncHandler(async (req, res) => {
  const date = req.body.date;
  if (!isDate(date)) throw new ApiError(400, 'Invalid date');
  const day = await getOrCreateDay(req.user._id, date);
  const existing = day.tasks.filter((t) => !t.custom);
  for (const def of DEFAULT_TASKS) {
    const found = existing.find((t) => t.id === def.key);
    if (found) { found.title = def.title; }
    else day.tasks.push({ id: def.key, title: def.title, done: false, custom: false });
  }
  await day.save();
  res.json({ success: true, day, completion: day.completion() });
}));

export default router;
