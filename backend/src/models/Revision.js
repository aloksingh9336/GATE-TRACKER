import mongoose from 'mongoose';

const revisionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'SyllabusTopic', default: null },
    subject: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    subtopic: { type: String, default: '' },
    stage: { type: Number, enum: [1, 2, 3], required: true },
    dueDate: { type: String, required: true },
    completedAt: { type: String, default: null },
    manual: { type: Boolean, default: false },
  },
  { timestamps: true }
);

revisionSchema.index({ user: 1, dueDate: 1 });
revisionSchema.index({ user: 1, topicId: 1, stage: 1 }, { unique: true, partialFilterExpression: { topicId: { $type: 'objectId' } } });

export default mongoose.model('Revision', revisionSchema);
