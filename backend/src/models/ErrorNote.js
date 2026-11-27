import mongoose from 'mongoose';

export const MISTAKE_TYPES = ['Conceptual', 'Calculation', 'Silly mistake', 'Time management', 'Guessing'];

const errorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    subject: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    question: { type: String, default: '' },
    mistake: { type: String, required: true, trim: true },
    explanation: { type: String, default: '' },
    mistakeType: { type: String, enum: MISTAKE_TYPES, default: 'Conceptual' },
    resolved: { type: Boolean, default: false },
    resolvedAt: { type: String, default: null },
  },
  { timestamps: true }
);

errorSchema.index({ user: 1, date: -1 });
export default mongoose.model('ErrorNote', errorSchema);
