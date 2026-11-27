import { Router } from 'express';
import Revision from '../models/Revision.js';
import SyllabusTopic from '../models/SyllabusTopic.js';
import { protect } from '../middleware/auth.js';
import { ApiError, asyncHandler, isDate, num, required, today } from '../utils/helpers.js';

const router = Router();
router.use(protect);

router.get('/', asyncHandler(async (req, res) => {
  const all = await Revision.find({ user: req.user._id }).sort({ dueDate: 1 });
  const t = today();
  const groups = { today: [], overdue: [], upcoming: [], completed: [] };
  for (const r of all) {
    if (r.completedAt) groups.completed.push(r);
    else if (r.dueDate < t) groups.overdue.push(r);
    else if (r.dueDate === t) groups.today.push(r);
    else groups.upcoming.push(r);
  }
  res.json({ success: true, revisions: all, groups, count: { today: groups.today.length, overdue: groups.overdue.length, upcoming: groups.upcoming.length, completed: groups.completed.length } });
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = {
    user: req.user._id,
    subject: required(req.body.subject, 'Subject'),
    topic: required(req.body.topic, 'Topic'),
    subtopic: String(req.body.subtopic || ''),
    stage: num(req.body.stage, 'Revision stage', { min: 1, max: 3, integer: true }),
    dueDate: required(req.body.dueDate, 'Due date'),
    manual: true,
  };
  if (!isDate(data.dueDate)) throw new ApiError(400, 'Invalid due date');
  const revision = await Revision.create(data);
  res.status(201).json({ success: true, revision });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const revision = await Revision.findOne({ _id: req.params.id, user: req.user._id });
  if (!revision) throw new ApiError(404, 'Revision not found');
  if (req.body.dueDate !== undefined) {
    if (!isDate(req.body.dueDate)) throw new ApiError(400, 'Invalid due date');
    revision.dueDate = req.body.dueDate;
    revision.manual = true;
  }
  if (req.body.completed !== undefined) {
    revision.completedAt = req.body.completed ? (isDate(req.body.completedAt) ? req.body.completedAt : today()) : null;
    if (revision.topicId) {
      const topic = await SyllabusTopic.findById(revision.topicId);
      if (topic) {
        topic.flags[`revision${revision.stage}`] = !!revision.completedAt;
        await topic.save();
      }
    }
  }
  await revision.save();
  res.json({ success: true, revision });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const revision = await Revision.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!revision) throw new ApiError(404, 'Revision not found');
  if (revision.topicId) {
    const topic = await SyllabusTopic.findById(revision.topicId);
    if (topic) {
      topic.flags[`revision${revision.stage}`] = false;
      await topic.save();
    }
  }
  res.json({ success: true, message: 'Revision deleted' });
}));

export default router;
