import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

let mongod;
let app;
let token;
let uid;
const today = new Date().toISOString().slice(0, 10);
const iso = (offset) => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

const auth = (r) => r.set('Authorization', `Bearer ${token}`);

before(async () => {
  mongod = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  process.env.MONGODB_URI = mongod.getUri('gate-test');
  process.env.JWT_SECRET = 'integration-test-secret';
  const { connectDB } = await import('../src/config/db.js');
  await connectDB(process.env.MONGODB_URI);
  app = (await import('../src/app.js')).default;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('GATE Tracker API', () => {
  it('health check works', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('registers a user with seeded syllabus, rejects duplicates, logs in', async () => {
    const reg = await request(app).post('/api/auth/register').send({ name: 'Test Student', email: 'test@example.com', password: 'secret123' });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
    token = reg.body.token;
    uid = reg.body.user.id;
    assert.equal(reg.body.user.email, 'test@example.com');
    assert.equal(reg.body.user.password, undefined);

    const dup = await request(app).post('/api/auth/register').send({ name: 'X', email: 'test@example.com', password: 'secret123' });
    assert.equal(dup.status, 409);

    const bad = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'wrong' });
    assert.equal(bad.status, 401);

    const login = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'secret123' });
    assert.equal(login.status, 200);
    assert.ok(login.body.token);
    token = login.body.token;

    const me = await auth(request(app).get('/api/auth/me'));
    assert.equal(me.body.user.email, 'test@example.com');
    const noauth = await request(app).get('/api/auth/me');
    assert.equal(noauth.status, 401);
  });

  it('seeds the complete syllabus and supports topic CRUD', async () => {
    const res = await auth(request(app).get('/api/syllabus'));
    assert.equal(res.status, 200);
    assert.equal(res.body.subjects.length, 12);
    assert.ok(res.body.topics.length > 80);

    const created = await auth(request(app).post('/api/syllabus')).send({ subject: 'Algorithms', topic: 'Greedy method', subtopic: 'Activity selection', status: 'Not Started', understanding: 'Weak' });
    assert.equal(created.status, 201);
    const id = created.body.topic._id;

    const dup = await auth(request(app).post('/api/syllabus')).send({ subject: 'Algorithms', topic: 'Greedy method', subtopic: 'Activity selection' });
    assert.equal(dup.status, 409);

    const updated = await auth(request(app).put(`/api/syllabus/${id}`)).send({ status: 'Completed', understanding: 'Strong', flags: { lecture: true, pyq: true } });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.topic.status, 'Completed');

    const revs = await auth(request(app).get('/api/revisions'));
    assert.equal(revs.body.revisions.filter((r) => r.topicId === id).length, 3);
    assert.deepEqual(revs.body.revisions.filter((r) => r.topicId === id).map((r) => r.stage).sort(), [1, 2, 3]);

    const del = await auth(request(app).delete(`/api/syllabus/${id}`));
    assert.equal(del.status, 200);
    const after = await auth(request(app).get('/api/revisions'));
    assert.equal(after.body.revisions.filter((r) => r.topicId === id).length, 0);
  });

  it('creates, validates, updates and deletes study logs; computes summaries', async () => {
    const bad = await auth(request(app).post('/api/logs')).send({ date: today, subject: 'Algorithms', topic: 'Sorting', startTime: '10:00', endTime: '09:00' });
    assert.equal(bad.status, 400);

    const a = await auth(request(app).post('/api/logs')).send({ date: today, subject: 'Algorithms', topic: 'Merge sort', startTime: '09:00', endTime: '11:30', studyType: 'Lecture', questionsAttempted: 20, questionsCorrect: 15, questionsIncorrect: 5, notes: 'Stable sort' });
    assert.equal(a.status, 201);
    assert.equal(a.body.log.durationMinutes, 150);

    const b = await auth(request(app).post('/api/logs')).send({ date: iso(-1), subject: 'Databases', topic: 'Normalization', startTime: '14:00', endTime: '15:00', studyType: 'Practice', questionsAttempted: 10, questionsCorrect: 8, questionsIncorrect: 2 });
    assert.equal(b.status, 201);

    const list = await auth(request(app).get('/api/logs'));
    assert.equal(list.body.logs.length, 2);
    const filtered = await auth(request(app).get('/api/logs').query({ subject: 'Databases' }));
    assert.equal(filtered.body.logs.length, 1);

    const summary = await auth(request(app).get('/api/logs/summary'));
    assert.equal(summary.body.totalMinutes, 210);
    assert.equal(summary.body.questions, 30);
    assert.equal(summary.body.accuracy, 76.7);

    const upd = await auth(request(app).put(`/api/logs/${a.body.log._id}`)).send({ endTime: '12:00' });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.log.durationMinutes, 180);

    const del = await auth(request(app).delete(`/api/logs/${b.body.log._id}`));
    assert.equal(del.status, 200);
    const final = await auth(request(app).get('/api/logs'));
    assert.equal(final.body.logs.length, 1);
  });

  it('persists daily checklist state, custom tasks, rest day and history', async () => {
    const day = await auth(request(app).get(`/api/days/${today}`));
    assert.equal(day.body.day.tasks.length, 7);
    const first = day.body.day.tasks[0].id;
    let res = await auth(request(app).put(`/api/days/${today}`)).send({ tasks: [{ id: first, done: true }] });
    assert.equal(res.body.completion, Math.round((1 / 7) * 100));

    res = await auth(request(app).post(`/api/days/${today}/tasks`)).send({ title: 'Extra mock review' });
    assert.equal(res.body.day.tasks.length, 8);
    const custom = res.body.day.tasks.find((t) => t.custom);
    assert.ok(custom);

    res = await auth(request(app).put(`/api/days/${today}/tasks/${custom.id}`)).send({ title: 'Extra PYQ review', done: true });
    assert.equal(res.body.day.tasks.find((t) => t.id === custom.id).title, 'Extra PYQ review');

    res = await auth(request(app).delete(`/api/days/${today}/tasks/${custom.id}`));
    assert.equal(res.body.day.tasks.length, 7);

    res = await auth(request(app).put(`/api/days/${today}`)).send({ restDay: true });
    assert.equal(res.body.day.restDay, true);
    await auth(request(app).put(`/api/days/${today}`)).send({ restDay: false });

    const old = await auth(request(app).get(`/api/days/${iso(-3)}`));
    await auth(request(app).put(`/api/days/${iso(-3)}/tasks/${old.body.day.tasks[1].id}`)).send({ done: true });
    const history = await auth(request(app).get('/api/days'));
    assert.ok(history.body.days.length >= 2);
    assert.equal(history.body.days.find((d) => d.date === iso(-3)).tasks[1].done, true);
    const todayAgain = await auth(request(app).get(`/api/days/${today}`));
    assert.equal(todayAgain.body.day.tasks[1].done, false);
  });

  it('tracks PYQs with filters and accuracy stats', async () => {
    for (const [yr, subject, status] of [[2023, 'Algorithms', 'Correct'], [2022, 'Algorithms', 'Incorrect'], [2023, 'Databases', 'Correct'], [2021, 'OS', 'Skipped']]) {
      const r = await auth(request(app).post('/api/pyqs')).send({ subject, topic: 'Topic', year: yr, status, difficulty: 'Medium', marks: 2, timeTakenMin: 3, date: today });
      assert.equal(r.status, 201);
    }
    const res = await auth(request(app).get('/api/pyqs'));
    assert.equal(res.body.stats.attempted, 4);
    assert.equal(res.body.stats.correct, 2);
    assert.equal(res.body.stats.incorrect, 1);
    assert.equal(res.body.stats.accuracy, 50);
    assert.ok(res.body.stats.byYear.length === 3);

    const filtered = await auth(request(app).get('/api/pyqs').query({ year: 2023 }));
    assert.equal(filtered.body.pyqs.length, 2);
    const subjectFilter = await auth(request(app).get('/api/pyqs').query({ subject: 'Databases' }));
    assert.equal(subjectFilter.body.pyqs.length, 1);

    const id = filtered.body.pyqs[0]._id;
    const upd = await auth(request(app).put(`/api/pyqs/${id}`)).send({ status: 'Incorrect', mistakeCategory: 'Conceptual', solutionNotes: 'Revise DP' });
    assert.equal(upd.body.pyq.status, 'Incorrect');
    const del = await auth(request(app).delete(`/api/pyqs/${id}`));
    assert.equal(del.status, 200);
  });

  it('tracks mock tests with score/accuracy analytics', async () => {
    const a = await auth(request(app).post('/api/mocks')).send({ name: 'Mock 1', date: iso(-7), totalMarks: 100, marksObtained: 50, correct: 25, incorrect: 15, unattempted: 10, durationMin: 180, strongSubjects: 'Algorithms', weakSubjects: 'TOC' });
    assert.equal(a.status, 201);
    const b = await auth(request(app).post('/api/mocks')).send({ name: 'Mock 2', date: today, totalMarks: 100, marksObtained: 70, correct: 35, incorrect: 10, unattempted: 5, durationMin: 180, strongSubjects: 'Algorithms, Databases' });
    assert.equal(b.status, 201);

    const res = await auth(request(app).get('/api/mocks'));
    assert.equal(res.body.stats.count, 2);
    assert.equal(res.body.stats.best, 70);
    assert.equal(res.body.stats.average, 60);
    assert.equal(res.body.stats.latest, 70);
    assert.equal(res.body.stats.improvement, 20);
    assert.equal(res.body.stats.accuracyTrend.at(-1).accuracy, 70);

    const upd = await auth(request(app).put(`/api/mocks/${a.body.test._id}`)).send({ marksObtained: 55 });
    assert.equal(upd.body.test.marksObtained, 55);
    const del = await auth(request(app).delete(`/api/mocks/${a.body.test._id}`));
    assert.equal(del.status, 200);
  });

  it('supports error notebook CRUD, search, filters and resolution', async () => {
    const a = await auth(request(app).post('/api/errors')).send({ date: today, subject: 'Algorithms', topic: 'DP', mistake: 'Forgot base case', explanation: 'Start from empty string', mistakeType: 'Conceptual' });
    assert.equal(a.status, 201);
    const b = await auth(request(app).post('/api/errors')).send({ date: today, subject: 'OS', topic: 'Scheduling', mistake: 'Wrong turnover', mistakeType: 'Calculation' });
    assert.equal(b.status, 201);

    let res = await auth(request(app).get('/api/errors').query({ search: 'base case' }));
    assert.equal(res.body.errors.length, 1);
    res = await auth(request(app).get('/api/errors').query({ mistakeType: 'Calculation' }));
    assert.equal(res.body.errors.length, 1);

    res = await auth(request(app).put(`/api/errors/${a.body.error._id}`)).send({ resolved: true });
    assert.equal(res.body.error.resolved, true);
    assert.ok(res.body.error.resolvedAt);
    res = await auth(request(app).get('/api/errors').query({ resolved: 'false' }));
    assert.equal(res.body.errors.length, 1);

    const del = await auth(request(app).delete(`/api/errors/${b.body.error._id}`));
    assert.equal(del.status, 200);
  });

  it('schedules, reschedules, completes and deletes revisions', async () => {
    const topic = await auth(request(app).post('/api/syllabus')).send({ subject: 'OS', topic: 'Deadlock', subtopic: 'Banker algorithm', status: 'Completed' });
    const id = topic.body.topic._id;
    let res = await auth(request(app).get('/api/revisions'));
    const list = res.body.revisions.filter((r) => r.topicId === id).sort((a, b) => a.stage - b.stage);
    assert.deepEqual(list.map((r) => r.dueDate), [iso(1), iso(3), iso(7)]);

    const r1 = list[0];
    res = await auth(request(app).put(`/api/revisions/${r1._id}`)).send({ dueDate: iso(-1) });
    assert.equal(res.body.revision.manual, true);
    assert.equal(res.body.revision.dueDate, iso(-1));

    res = await auth(request(app).get('/api/revisions'));
    assert.ok(res.body.groups.overdue.some((r) => r._id === r1._id));

    res = await auth(request(app).put(`/api/revisions/${r1._id}`)).send({ completed: true });
    assert.ok(res.body.revision.completedAt);
    const topicAfter = await auth(request(app).get('/api/syllabus'));
    assert.equal(topicAfter.body.topics.find((t) => t._id === id).flags.revision1, true);

    const manual = await auth(request(app).post('/api/revisions')).send({ subject: 'OS', topic: 'Extra', stage: 2, dueDate: iso(2) });
    assert.equal(manual.status, 201);
    const del = await auth(request(app).delete(`/api/revisions/${manual.body.revision._id}`));
    assert.equal(del.status, 200);
  });

  it('computes dashboard stats and goals from real records', async () => {
    const res = await auth(request(app).get('/api/dashboard'));
    assert.equal(res.status, 200);
    assert.ok(res.body.stats.todayHours >= 3);
    assert.ok(res.body.stats.totalHours >= 3);
    assert.equal(res.body.stats.pyqAttempted, 3);
    assert.ok(res.body.stats.completedTopics >= 1);
    assert.ok(res.body.stats.syllabusPercent > 0);
    assert.ok(res.body.stats.daysLeft > 0);
    assert.ok(res.body.today.subjects.some((s) => s.subject === 'Algorithms'));
    assert.ok(res.body.revisions.upcoming.length >= 2);
    assert.equal(res.body.goals.dailyQuestions.target, 40);

    const updated = await auth(request(app).put('/api/auth/me')).send({ dailyHoursTarget: 6, examDate: iso(100) });
    assert.equal(updated.body.user.dailyHoursTarget, 6);
    const again = await auth(request(app).get('/api/dashboard'));
    assert.equal(again.body.goals.dailyHours.target, 6);
    assert.equal(again.body.stats.daysLeft, 100);
  });

  it('serves calendar and analytics data', async () => {
    const month = today.slice(0, 7);
    const cal = await auth(request(app).get('/api/calendar').query({ month }));
    assert.equal(cal.status, 200);
    assert.ok(cal.body.days.length >= 28);
    const cell = cal.body.days.find((d) => d.date === today);
    assert.equal(cell.study, true);
    assert.equal(cell.mock, true);
    const revisionCell = cal.body.days.find((d) => d.date === iso(3));
    assert.ok(revisionCell.revisions > 0);

    for (const range of ['7', '30', '90', 'custom']) {
      const a = await auth(request(app).get('/api/analytics').query({ range, from: iso(-10), to: today }));
      assert.equal(a.status, 200, `range ${range}`);
      assert.equal(a.body.daily.length >= 1, true);
      assert.ok(Array.isArray(a.body.weekly));
      assert.ok(Array.isArray(a.body.mockTrend));
    }
    const a = await auth(request(app).get('/api/analytics').query({ range: '30' }));
    assert.ok(a.body.totals.hours >= 3);
    assert.equal(a.body.totals.streak >= 1, true);
  });

  it('exports, reports and restores data', async () => {
    const json = await auth(request(app).get('/api/data/export?format=json'));
    assert.equal(json.status, 200);
    const backup = JSON.parse(json.text);
    assert.ok(backup.collections.logs.length >= 1);
    assert.ok(backup.collections.syllabus.length > 80);

    const csv = await auth(request(app).get('/api/data/export?format=csv&type=logs'));
    assert.equal(csv.status, 200);
    assert.ok(csv.text.includes('durationMinutes'));

    const report = await auth(request(app).get('/api/data/report?type=daily&date=' + today));
    assert.equal(report.status, 200);
    assert.ok(report.body.report.text.includes('Study hours'));

    const before = (await auth(request(app).get('/api/logs'))).body.logs.length;
    const merged = await auth(request(app).post('/api/data/import')).send({ ...backup, mode: 'merge' });
    assert.equal(merged.status, 200);
    assert.equal((await auth(request(app).get('/api/logs'))).body.logs.length, before);

    const replaced = await auth(request(app).post('/api/data/import')).send({ ...backup, mode: 'replace' });
    assert.equal(replaced.status, 200);
    assert.equal((await auth(request(app).get('/api/logs'))).body.logs.length, before);
  });

  it('keeps data available after a fresh login', async () => {
    const fresh = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'secret123' });
    assert.equal(fresh.status, 200);
    const res = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${fresh.body.token}`);
    assert.ok(res.body.stats.totalHours >= 3);
  });
});
