import mongoose from 'mongoose';

export const STUDY_TYPES = ['Lecture', 'Practice', 'PYQ', 'Revision', 'Mock Test'];

const studyLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    subject: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    durationMinutes: { type: Number, required: true },
    studyType: { type: String, enum: STUDY_TYPES, default: 'Lecture' },
    questionsAttempted: { type: Number, default: 0 },
    questionsCorrect: { type: Number, default: 0 },
    questionsIncorrect: { type: Number, default: 0 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

studyLogSchema.index({ user: 1, date: -1 });
export default mongoose.model('StudyLog', studyLogSchema);
