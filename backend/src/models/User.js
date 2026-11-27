import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    examDate: { type: String, default: '2027-02-14' },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    dailyHoursTarget: { type: Number, default: 4 },
    dailyQuestionsTarget: { type: Number, default: 40 },
    weeklyHoursTarget: { type: Number, default: 25 },
    weeklyPyqTarget: { type: Number, default: 100 },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

export default mongoose.model('User', userSchema);
