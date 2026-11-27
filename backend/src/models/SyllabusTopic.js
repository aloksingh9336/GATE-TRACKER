import mongoose from 'mongoose';

export const STATUSES = ['Not Started', 'In Progress', 'Completed'];
export const UNDERSTANDING = ['Weak', 'Average', 'Strong'];

const flags = {
  lecture: { type: Boolean, default: false },
  notes: { type: Boolean, default: false },
  pyq: { type: Boolean, default: false },
  revision1: { type: Boolean, default: false },
  revision2: { type: Boolean, default: false },
  revision3: { type: Boolean, default: false },
};

const syllabusSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    subtopic: { type: String, required: true, trim: true },
    status: { type: String, enum: STATUSES, default: 'Not Started' },
    understanding: { type: String, enum: UNDERSTANDING, default: 'Weak' },
    flags: { type: flags, default: () => ({}) },
    notes: { type: String, default: '' },
    completedAt: { type: String, default: null },
  },
  { timestamps: true }
);

syllabusSchema.index({ user: 1, subject: 1, topic: 1, subtopic: 1 }, { unique: true });
syllabusSchema.index({ user: 1, subject: 1 });

syllabusSchema.methods.progress = function () {
  const vals = Object.values(this.flags.toObject ? this.flags.toObject() : this.flags);
  const flagScore = vals.filter(Boolean).length / 6;
  const statusScore = this.status === 'Completed' ? 1 : this.status === 'In Progress' ? 0.5 : 0;
  return Math.round((flagScore * 0.6 + statusScore * 0.4) * 100);
};

export default mongoose.model('SyllabusTopic', syllabusSchema);
