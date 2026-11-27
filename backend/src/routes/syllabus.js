import { Router } from 'express';
import SyllabusTopic, { STATUSES, UNDERSTANDING } from '../models/SyllabusTopic.js';
import Revision from '../models/Revision.js';
import Goal from '../models/Goal.js';
import { protect } from '../middleware/auth.js';
import { ApiError, asyncHandler, isDate, oneOf, pct, required } from '../utils/helpers.js';
import { SUBJECTS } from '../utils/syllabus.js';
import { removeRevisions, scheduleRevisions } from '../utils/revisions.js';

const router = Router();
router.use(protect);

function parse(body, partial = false) {
  const out = {};
  const set = (key, fn) => { if (body[key] !== undefined) out[key] = fn(body[key]); };
  set('subject', (v) => required(v, 'Subject'));
  set('topic', (v) => required(v, 'Topic'));
  set('subtopic', (v) => required(v, 'Subtopic'));
  set('status', (v) => oneOf(v, STATUSES, 'Status'));
  set('understanding', (v) => oneOf(v, UNDERSTANDING, 'Understanding level'));
  set('notes', (v) => String(v || '').slice(0, 10000));
  if (body.flags && typeof body.flags === 'object') {
    out.flags = {};
    for (const key of ['lecture', 'notes', 'pyq', 'revision1', 'revision2', 'revision3']) {
      if (body.flags[key] !== undefined) out.flags[key] = !!body.flags[key];
    }
  }
  if (!partial) for (const k of ['subject', 'topic', 'subtopic']) if (!out[k]) throw new ApiError(400, `${k} is required`);
  return out;
}

function summary(topics) {
  const bySubject = SUBJECTS.map((subject) => {
    const items = topics.filter((t) => t.subject === subject);
    const done = items.filter((t) => t.status === 'Completed').length;
    const active = items.filter((t) => t.status === 'In Progress').length;
    const total = items.length;
    const totalFlags = total * 6;
    const flagSum = items.reduce((acc, t) => acc + Object.values(t.flags.toObject()).filter(Boolean).length, 0);
    const score = total ? (done / total) * 60 + (active / total) * 20 + (flagSum / totalFlags) * 20 : 0;
    return { subject, total, done, inProgress: active, percent: Math.round(score * 10) / 10 };
  });
  const allFlags = topics.reduce((a, t) => a + Object.values(t.flags.toObject()).filter(Boolean).length, 0);
  const done = topics.filter((t) => t.status === 'Completed').length;
  const active = topics.filter((t) => t.status === 'In Progress').length;
  const n = topics.length;
  const overall = n ? (done / n) * 60 + (active / n) * 20 + (allFlags / (n * 6)) * 20 : 0;
  return { overall: Math.round(overall * 10) / 10, bySubject };
}

router.get('/', asyncHandler(async (req, res) => {
  const q = { user: req.user._id };
  if (req.query.subject) q.subject = String(req.query.subject);
  if (req.query.status) q.status = String(req.query.status);
  const topics = await SyllabusTopic.find(q).sort({ subject: 1, topic: 1, subtopic: 1 });
  res.json({ success: true, topics, subjects: SUBJECTS, summary: summary(topics), statuses: STATUSES, understandingLevels: UNDERSTANDING });
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = parse(req.body);
  const exists = await SyllabusTopic.findOne({ user: req.user._id, subject: data.subject, topic: data.topic, subtopic: data.subtopic });
  if (exists) throw new ApiError(409, 'This topic/subtopic already exists');
  const topic = await SyllabusTopic.create({ user: req.user._id, ...data });
  if (topic.status === 'Completed') await scheduleRevisions(topic, new Date().toISOString().slice(0, 10));
  res.status(201).json({ success: true, topic });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const topic = await SyllabusTopic.findOne({ _id: req.params.id, user: req.user._id });
  if (!topic) throw new ApiError(404, 'Topic not found');
  const beforeStatus = topic.status;
  const data = parse(req.body, true);
  if (data.subject || data.topic || data.subtopic) {
    const next = {
      subject: data.subject ?? topic.subject,
      topic: data.topic ?? topic.topic,
      subtopic: data.subtopic ?? topic.subtopic,
    };
    const clash = await SyllabusTopic.findOne({ user: req.user._id, ...next, _id: { $ne: topic._id } });
    if (clash) throw new ApiError(409, 'This topic/subtopic already exists');
  }
  Object.assign(topic, data);
  if (topic.status === 'Completed' && beforeStatus !== 'Completed') {
    topic.completedAt = new Date().toISOString().slice(0, 10);
    await topic.save();
    await scheduleRevisions(topic, topic.completedAt);
  } else if (topic.status !== 'Completed' && beforeStatus === 'Completed') {
    topic.completedAt = null;
    await topic.save();
    await removeRevisions(topic._id, req.user._id);
  } else {
    await topic.save();
  }
  res.json({ success: true, topic });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const topic = await SyllabusTopic.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!topic) throw new ApiError(404, 'Topic not found');
  await removeRevisions(topic._id, req.user._id);
  res.json({ success: true, message: 'Topic deleted' });
}));

// Bulk import/load standard topics is handled by the catalog endpoint + POST loop on client.
router.get('/catalog', asyncHandler(async (_req, res) => {
  const { SYLLABUS } = await import('../utils/syllabus.js');
  res.json({ success: true, catalog: SYLLABUS });
}));

router.get('/goals', asyncHandler(async (req, res) => {
  const goals = await Goal.find({ user: req.user._id }).sort({ deadline: 1 });
  res.json({ success: true, goals });
}));

router.put('/goals/:subject', asyncHandler(async (req, res) => {
  const subject = required(req.params.subject, 'Subject');
  const deadline = required(req.body.deadline, 'Deadline');
  if (!isDate(deadline)) throw new ApiError(400, 'Invalid deadline');
  const goal = await Goal.findOneAndUpdate(
    { user: req.user._id, subject },
    { $set: { deadline } },
    { upsert: true, new: true, runValidators: true }
  );
  res.json({ success: true, goal });
}));

router.delete('/goals/:subject', asyncHandler(async (req, res) => {
  await Goal.deleteOne({ user: req.user._id, subject: req.params.subject });
  res.json({ success: true, message: 'Deadline removed' });
}));

export default router;
