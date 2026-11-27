import { Router } from 'express';
import StudyLog from '../models/StudyLog.js';
import SyllabusTopic from '../models/SyllabusTopic.js';
import Pyq from '../models/Pyq.js';
import MockTest from '../models/MockTest.js';
import Day from '../models/Day.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, dateRange, daysBetween, pct, round, today } from '../utils/helpers.js';
import { computeStreak, shift } from '../utils/streak.js';
import { syllabusSummary } from './dashboard.js';

const router = Router();
router.use(protect);

function mondayOf(dateStr) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const day = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() - (day === 0 ? 6 : day - 1));
  return d.toISOString().slice(0, 10);
}

router.get('/', asyncHandler(async (req, res) => {
  const t = today();
  const range = String(req.query.range || '30');
  let from, to;
  if (range === 'custom' && req.query.from && req.query.to) {
    from = String(req.query.from);
    to = String(req.query.to);
  } else {
    const n = ['7', '30', '90'].includes(range) ? Number(range) : 30;
    from = shift(t, -(n - 1));
    to = t;
  }
  if (daysBetween(from, to) < 0) [from, to] = [to, from];

  const uid = req.user._id;
  const [logs, topics, pyqs, mocks, days] = await Promise.all([
    StudyLog.find({ user: uid, date: { $gte: from, $lte: to } }),
    SyllabusTopic.find({ user: uid }),
    Pyq.find({ user: uid, date: { $gte: from, $lte: to } }),
    MockTest.find({ user: uid, date: { $gte: from, $lte: to } }),
    Day.find({ user: uid, date: { $gte: from, $lte: to } }),
  ]);
  const allLogs = await StudyLog.find({ user: uid });

  const dailyMap = {};
  for (const l of logs) dailyMap[l.date] = (dailyMap[l.date] || 0) + l.durationMinutes;
  const daily = dateRange(from, to).map((date) => ({ date, hours: round((dailyMap[date] || 0) / 60, 2) }));

  const weeklyMap = {}, monthlyMap = {}, subjectMap = {};
  for (const l of logs) {
    const w = mondayOf(l.date);
    weeklyMap[w] = (weeklyMap[w] || 0) + l.durationMinutes;
    const m = l.date.slice(0, 7);
    monthlyMap[m] = (monthlyMap[m] || 0) + l.durationMinutes;
    subjectMap[l.subject] = (subjectMap[l.subject] || 0) + l.durationMinutes;
  }
  const weekly = Object.entries(weeklyMap).sort((a, b) => a[0].localeCompare(b[0])).map(([week, minutes]) => ({ week, hours: round(minutes / 60, 2) }));
  const monthly = Object.entries(monthlyMap).sort((a, b) => a[0].localeCompare(b[0])).map(([month, minutes]) => ({ month, hours: round(minutes / 60, 2) }));
  const subjects = Object.entries(subjectMap).map(([subject, minutes]) => ({ subject, hours: round(minutes / 60, 2) })).sort((a, b) => b.hours - a.hours);

  const pyqByDate = {};
  const pyqBySubject = {};
  for (const p of pyqs) {
    if (p.status === 'Not Attempted') continue;
    const key = p.date || p.createdAt.toISOString().slice(0, 10);
    pyqByDate[key] ??= { total: 0, correct: 0 };
    pyqByDate[key].total += 1;
    pyqBySubject[p.subject] ??= { total: 0, correct: 0 };
    pyqBySubject[p.subject].total += 1;
    if (p.status === 'Correct') { pyqByDate[key].correct += 1; pyqBySubject[p.subject].correct += 1; }
  }
  const pyqAccuracy = Object.entries(pyqByDate).sort((a, b) => a[0].localeCompare(b[0])).map(([date, v]) => ({ date, accuracy: pct(v.correct, v.total), attempted: v.total }));
  const pyqSubjects = Object.entries(pyqBySubject).map(([subject, v]) => ({ subject, accuracy: pct(v.correct, v.total), attempted: v.total }));

  const mockTrend = [...mocks].sort((a, b) => a.date.localeCompare(b.date)).map((m) => ({
    date: m.date, name: m.name, score: round((m.marksObtained / m.totalMarks) * 100), accuracy: m.accuracy(),
  }));

  const studyDates = [...new Set(allLogs.filter((l) => l.durationMinutes > 0).map((l) => l.date))];
  const restDates = (await Day.find({ user: uid, restDay: true })).map((d) => d.date);
  const activeDays = daily.filter((d) => d.hours > 0).length;
  const rangeConsistency = pct(activeDays, daily.length);

  const totalMinutes = logs.reduce((a, l) => a + l.durationMinutes, 0);
  const totals = {
    hours: round(totalMinutes / 60),
    questions: logs.reduce((a, l) => a + l.questionsAttempted, 0),
    correct: logs.reduce((a, l) => a + l.questionsCorrect, 0),
    pyqAttempted: pyqs.filter((p) => p.status !== 'Not Attempted').length,
    mockCount: mocks.length,
    activeDays,
    rangeConsistency,
    streak: computeStreak(studyDates, restDates),
  };

  const syllabus = syllabusSummary(topics);
  const dayCompletion = days.map((d) => ({ date: d.date, percent: d.completion() }));

  res.json({
    success: true,
    range: { from, to, days: daily.length },
    daily, weekly, monthly, subjects,
    syllabus: syllabus.bySubject, overallSyllabus: syllabus.overall,
    pyqAccuracy, pyqSubjects, mockTrend, dayCompletion,
    totals,
  });
}));

export default router;
