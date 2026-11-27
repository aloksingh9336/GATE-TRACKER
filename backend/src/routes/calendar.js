import { Router } from 'express';
import StudyLog from '../models/StudyLog.js';
import MockTest from '../models/MockTest.js';
import Day from '../models/Day.js';
import Revision from '../models/Revision.js';
import Pyq from '../models/Pyq.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, round } from '../utils/helpers.js';

const router = Router();
router.use(protect);

router.get('/', asyncHandler(async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(String(req.query.month)) ? String(req.query.month) : new Date().toISOString().slice(0, 7);
  const from = `${month}-01`;
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const to = `${month}-${String(last).padStart(2, '0')}`;
  const uid = req.user._id;

  const [logs, mocks, days, revisions, pyqs] = await Promise.all([
    StudyLog.find({ user: uid, date: { $gte: from, $lte: to } }),
    MockTest.find({ user: uid, date: { $gte: from, $lte: to } }),
    Day.find({ user: uid, date: { $gte: from, $lte: to } }),
    Revision.find({ user: uid, dueDate: { $gte: from, $lte: to } }),
    Pyq.find({ user: uid, date: { $gte: from, $lte: to } }),
  ]);

  const map = {};
  const ensure = (date) => (map[date] ??= { date, study: false, hours: 0, missed: false, mock: false, revisions: 0, revisionDone: 0, pyq: 0, completion: 0, restDay: false });
  for (const l of logs) { const e = ensure(l.date); e.study = true; e.hours += l.durationMinutes; }
  for (const m of mocks) ensure(m.date).mock = true;
  for (const d of days) { const e = ensure(d.date); e.completion = d.completion(); e.restDay = d.restDay; }
  for (const r of revisions) { const e = ensure(r.dueDate); e.revisions += 1; if (r.completedAt) e.revisionDone += 1; }
  for (const p of pyqs) { if (p.status !== 'Not Attempted') ensure(p.date).pyq += 1; }

  const cells = [];
  for (let day = 1; day <= last; day += 1) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    const e = ensure(date);
    cells.push({
      ...e,
      date,
      hours: round(e.hours / 60, 2),
      missed: !e.study && !e.restDay && !e.mock && date < new Date().toISOString().slice(0, 10),
    });
  }
  res.json({ success: true, month, days: cells, summary: { studied: cells.filter((c) => c.study).length, missed: cells.filter((c) => c.missed).length, mocks: cells.filter((c) => c.mock).length, revisions: cells.reduce((a, c) => a + c.revisions, 0) } });
}));

export default router;
