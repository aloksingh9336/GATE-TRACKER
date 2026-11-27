import { Router } from 'express';
import User from '../models/User.js';
import SyllabusTopic from '../models/SyllabusTopic.js';
import { ApiError, asyncHandler, isDate, num, required } from '../utils/helpers.js';
import { protect, signToken } from '../middleware/auth.js';
import { buildSyllabusRecords, SUBJECTS } from '../utils/syllabus.js';

const router = Router();

router.post('/register', asyncHandler(async (req, res) => {
  const name = required(req.body.name, 'Name');
  const email = required(req.body.email, 'Email').toLowerCase();
  const password = required(req.body.password, 'Password');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Enter a valid email');
  if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  if (await User.findOne({ email })) throw new ApiError(409, 'Email is already registered');

  const user = await User.create({ name, email, password });
  await SyllabusTopic.insertMany(buildSyllabusRecords(user._id));
  res.status(201).json({ success: true, token: signToken(user), user });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const email = required(req.body.email, 'Email').toLowerCase();
  const password = required(req.body.password, 'Password');
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid email or password');
  res.json({ success: true, token: signToken(user), user: await User.findById(user._id) });
}));

router.get('/me', protect, asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
}));

router.put('/me', protect, asyncHandler(async (req, res) => {
  const allowed = ['name', 'theme', 'examDate', 'dailyHoursTarget', 'dailyQuestionsTarget', 'weeklyHoursTarget', 'weeklyPyqTarget'];
  const updates = {};
  for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
  if (updates.examDate && !isDate(updates.examDate)) throw new ApiError(400, 'Invalid exam date');
  for (const key of ['dailyHoursTarget', 'dailyQuestionsTarget', 'weeklyHoursTarget', 'weeklyPyqTarget']) {
    if (updates[key] !== undefined) updates[key] = num(updates[key], key, { min: 0, max: 10000 });
  }
  if (updates.name !== undefined) updates.name = required(updates.name, 'Name');
  if (updates.theme !== undefined && !['light', 'dark'].includes(updates.theme)) throw new ApiError(400, 'Invalid theme');
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  res.json({ success: true, user, subjects: SUBJECTS });
}));

router.put('/password', protect, asyncHandler(async (req, res) => {
  const current = required(req.body.currentPassword, 'Current password');
  const next = required(req.body.newPassword, 'New password');
  if (next.length < 6) throw new ApiError(400, 'New password must be at least 6 characters');
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(current))) throw new ApiError(400, 'Current password is incorrect');
  user.password = next;
  await user.save();
  res.json({ success: true, message: 'Password updated' });
}));

export default router;
