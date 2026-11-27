import Revision from '../models/Revision.js';
import SyllabusTopic from '../models/SyllabusTopic.js';

const OFFSETS = [1, 3, 7];

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function scheduleRevisions(topic, baseDate) {
  for (let i = 0; i < OFFSETS.length; i += 1) {
    const stage = i + 1;
    const dueDate = addDays(baseDate, OFFSETS[i]);
    await Revision.findOneAndUpdate(
      { user: topic.user, topicId: topic._id, stage },
      {
        $set: {
          subject: topic.subject,
          topic: topic.topic,
          subtopic: topic.subtopic,
          dueDate,
          completedAt: null,
          manual: false,
        },
      },
      { upsert: true, new: true }
    );
  }
}

export async function removeRevisions(topicId, userId) {
  await Revision.deleteMany({ user: userId, topicId });
}

export async function syncRevisionsForTopics(topics, userId) {
  for (const topic of topics) {
    if (topic.status === 'Completed') {
      if (!topic.completedAt) topic.completedAt = new Date().toISOString().slice(0, 10);
      await scheduleRevisions(topic, topic.completedAt);
    } else {
      topic.completedAt = null;
      await removeRevisions(topic._id, userId);
    }
  }
}

export { SyllabusTopic };
