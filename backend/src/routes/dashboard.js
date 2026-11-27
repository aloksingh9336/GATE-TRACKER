import { Router } from 'express';
import StudyLog from '../models/StudyLog.js';
import SyllabusTopic from '../models/SyllabusTopic.js';
import Pyq from '../models/Pyq.js';
import MockTest from '../models/MockTest.js';
import Day from '../models/Day.js';
import Revision from '../models/Revision.js';
import ErrorNote from '../models/ErrorNote.js';
import Goal from '../models/Goal.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, daysBetween, pct, round, today } from '../utils/helpers.js';
import { computeStreak, shift } from '../utils/streak.js';
import { getOrCreateDay } from '../utils/day.js';
import { SUBJECTS } from '../utils/syllabus.js';

const router = Router();
router.use(protect);

const MOTIVATIONS = [
  'Small steps every day beat occasional heroics. Show up today.',
  'Discipline is choosing what you want most over what you want now.',
  'Every PYQ you solve is one less surprise in the exam hall.',
  'You do not have to be great to start, but you have to start to be great.',
  'Focus on progress, not perfection. Consistency compounds.',
  'The syllabus is finite. Your effort is the only variable.',
  'Today’s revision is tomorrow’s confidence.',
];

export function syllabusSummary(topics) {
  const bySubject = SUBJECTS.map((subject) => {
    const items = topics.filter((t) => t.subject === subject);
    const n = items.length;
    const done = items.filter((t) => t.status === 'Completed').length;
    const active = items.filter((t) => t.status === 'In Progress').length;
    const flags = items.reduce((a, t) => a + Object.values(t.flags.toObject()).filter(Boolean).length, 0);
    return { subject, total: n, completed: done, inProgress: active, percent: n ? round(((done / n) * 60 + (active / n) * 20 + (flags / (n * 6)) * 20)) : 0 };
  });
  const n = topics.length;
  const done = topics.filter((t) => t.status === 'Completed').length;
  const active = topics.filter((t) => t.status === 'In Progress').length;
  const flags = topics.reduce((a, t) => a + Object.values(t.flags.toObject()).filter(Boolean).length, 0);
  const overall = n ? round((done / n) * 60 + (active / n) * 20 + (flags / (n * 6)) * 20) : 0;
  return { overall, bySubject };
}

router.get('/', asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const t = today();
  const [logs, topics, pyqs, mocks, days, revisions, errors, goals] = await Promise.all([
    StudyLog.find({ user: uid }),
    SyllabusTopic.find({ user: uid }),
    Pyq.find({ user: uid }),
    MockTest.find({ user: uid }),
    Day.find({ user: uid }),
    Revision.find({ user: uid, completedAt: null }),
    ErrorNote.find({ user: uid }),
    Goal.find({ user: uid }),
  ]);

  const totalMinutes = logs.reduce((a, l) => a + l.durationMinutes, 0);
  const todayLogs = logs.filter((l) => l.date === t);
  const todayMinutes = todayLogs.reduce((a, l) => a + l.durationMinutes, 0);
  const todayBySubject = {};
  for (const l of todayLogs) todayBySubject[l.subject] = (todayBySubject[l.subject] || 0) + l.durationMinutes;

  const attempted = pyqs.filter((p) => p.status !== 'Not Attempted').length;
  const correct = pyqs.filter((p) => p.status === 'Correct').length;
  const mockScores = mocks.map((m) => (m.marksObtained / m.totalMarks) * 100);
  const avgMock = mockScores.length ? round(mockScores.reduce((a, b) => a + b, 0) / mockScores.length) : 0;

  const studyDates = [...new Set(logs.filter((l) => l.durationMinutes > 0).map((l) => l.date))];
  const restDates = days.filter((d) => d.restDay).map((d) => d.date);
  const streak = computeStreak(studyDates, restDates);
  const weekDates = Array.from({ length: 7 }, (_, i) => shift(t, -i));
  const studiedThisWeek = weekDates.filter((d) => studyDates.includes(d)).length;
  const consistency = Math.round((studiedThisWeek / 7) * 100);

  const todayDay = await getOrCreateDay(uid, t);
  const topTasks = todayDay ? { done: todayDay.tasks.filter((x) => x.done).length, total: todayDay.tasks.length, percent: todayDay.completion(), restDay: todayDay.restDay } : null;
  const last7 = Array.from({ length: 7 }, (_, i) => shift(t, i - 6));
  const dailyStudy = last7.map((date) => ({ date, hours: round(logs.filter((l) => l.date === date).reduce((a, l) => a + l.durationMinutes, 0) / 60, 2) }));

  const pending = revisions.filter((r) => r.dueDate <= t).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const upcoming = revisions.filter((r) => r.dueDate > t).sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const subjectDates = {};
  for (const l of logs) (subjectDates[l.subject] ??= new Set()).add(l.date);
  const stale = SUBJECTS.map((subject) => {
    const dates = [...(subjectDates[subject] || [])];
    return { subject, lastStudied: dates.length ? dates.reduce((a, b) => (a > b ? a : b)) : null, daysAgo: dates.length ? daysBetween(dates.reduce((a, b) => (a > b ? a : b)), t) : null };
  }).filter((s) => s.daysAgo === null || s.daysAgo >= 7).sort((a, b) => (b.daysAgo ?? 9999) - (a.daysAgo ?? 9999));

  const weekStart = shift(t, -6);
  const week = {
    minutes: logs.filter((l) => l.date >= weekStart && l.date <= t).reduce((a, l) => a + l.durationMinutes, 0),
    pyq: pyqs.filter((p) => p.date && p.date >= weekStart && p.date <= t && p.status !== 'Not Attempted').length,
    questions: todayLogs.reduce((a, l) => a + l.questionsAttempted, 0),
    consistency,
  };

  const syllabus = syllabusSummary(topics);
  const daysLeft = daysBetween(t, req.user.examDate);

  res.json({
    success: true,
    stats: {
      totalHours: round(totalMinutes / 60),
      todayHours: round(todayMinutes / 60, 2),
      completedTopics: topics.filter((x) => x.status === 'Completed').length,
      totalTopics: topics.length,
      pyqAttempted: attempted,
      pyqCorrect: correct,
      pyqAccuracy: pct(correct, attempted),
      averageMockScore: avgMock,
      streak,
      syllabusPercent: syllabus.overall,
      daysLeft,
      examDate: req.user.examDate,
    },
    today: {
      minutes: todayMinutes,
      subjects: Object.entries(todayBySubject).map(([subject, minutes]) => ({ subject, minutes, hours: round(minutes / 60, 2) })).sort((a, b) => b.minutes - a.minutes),
      questions: week.questions,
      logs: todayLogs.sort((a, b) => a.startTime.localeCompare(b.startTime)),
      tasks: topTasks,
      taskList: todayDay ? todayDay.tasks : [],
    },
    week,
    dailyStudy,
    syllabus: syllabus.bySubject,
    revisions: { pending, upcoming, todayCount: pending.filter((r) => r.dueDate === t).length, overdueCount: pending.filter((r) => r.dueDate < t).length },
    stale,
    errors: { total: errors.length, unresolved: errors.filter((e) => !e.resolved).length },
    goals: {
      dailyHours: { target: req.user.dailyHoursTarget, actual: round(todayMinutes / 60, 2), percent: pct(todayMinutes / 60, req.user.dailyHoursTarget) },
      dailyQuestions: { target: req.user.dailyQuestionsTarget, actual: week.questions, percent: pct(week.questions, req.user.dailyQuestionsTarget) },
      weeklyHours: { target: req.user.weeklyHoursTarget, actual: round(week.minutes / 60, 2), percent: pct(week.minutes / 60, req.user.weeklyHoursTarget) },
      weeklyPyq: { target: req.user.weeklyPyqTarget, actual: week.pyq, percent: pct(week.pyq, req.user.weeklyPyqTarget) },
      subjects: goals.map((g) => ({ subject: g.subject, deadline: g.deadline, percent: syllabus.bySubject.find((s) => s.subject === g.subject)?.percent || 0, daysLeft: daysBetween(t, g.deadline) })),
    },
    motivation: MOTIVATIONS[new Date().getDate() % MOTIVATIONS.length],
  });
}));

export default router;
