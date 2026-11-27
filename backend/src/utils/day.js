import Day, { DEFAULT_TASKS } from '../models/Day.js';

export async function getOrCreateDay(userId, date) {
  let day = await Day.findOne({ user: userId, date });
  if (!day) {
    day = await Day.create({
      user: userId,
      date,
      tasks: DEFAULT_TASKS.map((t) => ({ id: t.key, title: t.title, done: false, custom: false })),
    });
  }
  return day;
}
