import mongoose from 'mongoose';

const mockSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    date: { type: String, required: true },
    totalMarks: { type: Number, required: true, min: 1 },
    marksObtained: { type: Number, required: true, min: 0 },
    correct: { type: Number, default: 0, min: 0 },
    incorrect: { type: Number, default: 0, min: 0 },
    unattempted: { type: Number, default: 0, min: 0 },
    durationMin: { type: Number, default: 180, min: 0 },
    strongSubjects: { type: String, default: '' },
    weakSubjects: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

mockSchema.index({ user: 1, date: -1 });

mockSchema.methods.accuracy = function () {
  const total = this.correct + this.incorrect + this.unattempted;
  return total ? Math.round((this.correct / total) * 1000) / 10 : 0;
};

export default mongoose.model('MockTest', mockSchema);
