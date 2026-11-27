import { Router } from 'express';
import StudyLog from '../models/StudyLog.js';
import SyllabusTopic from '../models/SyllabusTopic.js';
import Pyq from '../models/Pyq.js';
import MockTest from '../models/MockTest.js';
import ErrorNote from '../models/ErrorNote.js';
import Revision from '../models/Revision.js';
import Day from '../models/Day.js';
import Goal from '../models/Goal.js';
import { protect } from '../middleware/auth.js';
import { ApiError, asyncHandler, isDate, round, today } from '../utils/helpers.js';
import { shift } from '../utils/streak.js';
import { syllabusSummary } from './dashboard.js';

const router = Router();
router.use(protect);

const COLLECTIONS = {
  logs: StudyLog,
  syllabus: SyllabusTopic,
  pyqs: Pyq,
  mocks: MockTest,
  errors: ErrorNote,
  revisions: Revision,
  days: Day,
  goals: Goal,
};

function csvCell(v) {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return `"${s.replace(/"/g, '""')}"`;
}

function toCsv(rows) {
  if (!rows.length) return 'No records\n';
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => k !== '__v');
  return [keys.map(csvCell).join(','), ...rows.map((r) => keys.map((k) => csvCell(r[k])).join(','))].join('\n');
}

router.get('/export', asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const entries = await Promise.all(Object.entries(COLLECTIONS).map(async ([key, Model]) => [key, await Model.find({ user: uid }).lean()]));
  const data = { version: 1, exportedAt: new Date().toISOString(), user: req.user.toJSON(), collections: Object.fromEntries(entries) };
  const format = String(req.query.format || 'json');
  if (format === 'csv') {
    const type = String(req.query.type || 'logs');
    if (!COLLECTIONS[type]) throw new ApiError(400, 'Unknown export type');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="gate-${type}-${today()}.csv"`);
    return res.send(`\uFEFF${toCsv(data.collections[type])}`);
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="gate-backup-${today()}.json"`);
  res.send(JSON.stringify(data, null, 2));
}));

router.post('/import', asyncHandler(async (req, res) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object' || !payload.collections || typeof payload.collections !== 'object') {
    throw new ApiError(400, 'Invalid backup file: missing collections');
  }
  const mode = String(req.body.mode || 'replace');
  if (!['replace', 'merge'].includes(mode)) throw new ApiError(400, 'Invalid import mode');
  const uid = req.user._id;
  const report = {};
  for (const [key, rows] of Object.entries(payload.collections)) {
    const Model = COLLECTIONS[key];
    if (!Model || !Array.isArray(rows)) continue;
    if (mode === 'replace') await Model.deleteMany({ user: uid });
    let created = 0;
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      const clean = { ...row };
      delete clean._id; delete clean.__v; delete clean.user; delete clean.createdAt; delete clean.updatedAt;
      clean.user = uid;
      try {
        if (mode === 'merge') {
          const keys = {
            syllabus: { subject: clean.subject, topic: clean.topic, subtopic: clean.subtopic },
            days: { date: clean.date },
            goals: { subject: clean.subject },
            logs: { date: clean.date, subject: clean.subject, topic: clean.topic, startTime: clean.startTime, endTime: clean.endTime },
            pyqs: { subject: clean.subject, topic: clean.topic, year: clean.year, questionNo: clean.questionNo },
            mocks: { name: clean.name, date: clean.date },
            errors: { date: clean.date, subject: clean.subject, topic: clean.topic, mistake: clean.mistake },
            revisions: clean.topicId ? { topicId: clean.topicId, stage: clean.stage } : { subject: clean.subject, topic: clean.topic, stage: clean.stage, dueDate: clean.dueDate },
          };
          if (await Model.findOne({ user: uid, ...(keys[key] || clean) })) continue;
        }
        await Model.create(clean);
        created += 1;
      } catch (err) {
        if (err.code !== 11000) console.warn('Skipped invalid import row', key, err.message);
      }
    }
    report[key] = created;
  }
  res.json({ success: true, message: mode === 'replace' ? 'Backup restored' : 'Backup merged', report });
}));

router.get('/report', asyncHandler(async (req, res) => {
  const type = String(req.query.type || 'daily');
  const t = today();
  const from = isDate(req.query.date) ? String(req.query.date) : t;
  const to = type === 'weekly' ? shift(from, 6) : from;
  const uid = req.user._id;
  const [logs, pyqs, mocks, topics, errors, days] = await Promise.all([
    StudyLog.find({ user: uid, date: { $gte: from, $lte: to } }),
    Pyq.find({ user: uid, date: { $gte: from, $lte: to } }),
    MockTest.find({ user: uid, date: { $gte: from, $lte: to } }),
    SyllabusTopic.find({ user: uid }),
    ErrorNote.find({ user: uid }),
    Day.find({ user: uid, date: { $gte: from, $lte: to } }),
  ]);
  const minutes = logs.reduce((a, l) => a + l.durationMinutes, 0);
  const q = logs.reduce((a, l) => a + l.questionsAttempted, 0);
  const correctQ = logs.reduce((a, l) => a + l.questionsCorrect, 0);
  const bySubject = {};
  for (const l of logs) bySubject[l.subject] = (bySubject[l.subject] || 0) + l.durationMinutes;
  const attempted = pyqs.filter((p) => p.status !== 'Not Attempted').length;
  const pyqCorrect = pyqs.filter((p) => p.status === 'Correct').length;
  const syllabus = syllabusSummary(topics);
  const dayLines = days.map((d) => `${d.date}: ${d.completion()}% checklist complete${d.restDay ? ' (rest day)' : ''}`);
  const text = [
    `GATE CSE 2027 — ${type === 'weekly' ? 'Weekly' : 'Daily'} Progress Report`,
    `Period: ${from} to ${to}`,
    `Study hours: ${round(minutes / 60, 2)}`,
    `Questions attempted: ${q} (${correctQ} correct)`,
    `PYQs attempted: ${attempted} (${pyqCorrect} correct, ${attempted ? round((pyqCorrect / attempted) * 100) : 0}% accuracy)`,
    `Mock tests: ${mocks.length}`,
    `Overall syllabus: ${syllabus.overall}%`,
    `Unresolved errors: ${errors.filter((e) => !e.resolved).length}`,
    '',
    'Subject-wise study time:',
    ...Object.entries(bySubject).map(([s, m]) => `  ${s}: ${round(m / 60, 2)} h`),
    '',
    'Checklist:', ...dayLines,
  ].join('\n');

  res.json({ success: true, report: { type, from, to, studyHours: round(minutes / 60, 2), questions: q, correctQuestions: correctQ, pyqsAttempted: attempted, pyqCorrect, mocks: mocks.length, syllabusPercent: syllabus.overall, bySubject, text } });
}));

export default router;
