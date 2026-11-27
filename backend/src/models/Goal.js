import mongoose from 'mongoose';

const goalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, required: true, trim: true },
    deadline: { type: String, required: true },
  },
  { timestamps: true }
);

goalSchema.index({ user: 1, subject: 1 }, { unique: true });
export default mongoose.model('Goal', goalSchema);
