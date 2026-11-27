import mongoose from 'mongoose';

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
export const PYQ_STATUSES = ['Not Attempted', 'Correct', 'Incorrect', 'Skipped'];
export const MISTAKE_CATEGORIES = ['Conceptual', 'Calculation', 'Silly mistake', 'Time management', 'Guessing', 'Not applicable'];

const pyqSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    year: { type: Number, required: true, min: 1990, max: 2100 },
    questionNo: { type: String, default: '' },
    marks: { type: Number, default: 2, min: 0 },
    difficulty: { type: String, enum: DIFFICULTIES, default: 'Medium' },
    status: { type: String, enum: PYQ_STATUSES, default: 'Not Attempted' },
    timeTakenMin: { type: Number, default: 0, min: 0 },
    mistakeCategory: { type: String, enum: MISTAKE_CATEGORIES, default: 'Not applicable' },
    solutionNotes: { type: String, default: '' },
    date: { type: String, default: null },
  },
  { timestamps: true }
);

pyqSchema.index({ user: 1, subject: 1, year: 1 });
export default mongoose.model('Pyq', pyqSchema);
