import mongoose from 'mongoose';

export const DEFAULT_TASKS = [
  { key: 'lecture', title: "Complete today's lecture targets" },
  { key: 'practice', title: 'Solve 25–40 practice questions' },
  { key: 'pyq', title: 'Solve GATE previous-year questions' },
  { key: 'aptitude', title: 'Practise General Aptitude' },
  { key: 'revision', title: 'Revise previously studied topics' },
  { key: 'notebook', title: 'Update the error notebook' },
  { key: 'formulas', title: 'Revise formulas and short notes' },
];

const daySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    restDay: { type: Boolean, default: false },
    tasks: [
      {
        id: { type: String, required: true },
        title: { type: String, required: true },
        done: { type: Boolean, default: false },
        custom: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true }
);

daySchema.index({ user: 1, date: 1 }, { unique: true });

daySchema.methods.completion = function () {
  if (!this.tasks.length) return 0;
  return Math.round((this.tasks.filter((t) => t.done).length / this.tasks.length) * 100);
};

export default mongoose.model('Day', daySchema);
