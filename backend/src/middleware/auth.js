import jwt from 'jsonwebtoken';
import { ApiError, asyncHandler } from '../utils/helpers.js';
import User from '../models/User.js';

const secret = () => process.env.JWT_SECRET || 'dev-only-secret-change-me';

export const signToken = (user) =>
  jwt.sign({ id: user._id, email: user.email }, secret(), { expiresIn: process.env.JWT_EXPIRES_IN || '30d' });

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Authentication required');
  let decoded;
  try {
    decoded = jwt.verify(token, secret());
  } catch {
    throw new ApiError(401, 'Session expired. Please log in again.');
  }
  const user = await User.findById(decoded.id).select('+password');
  if (!user) throw new ApiError(401, 'User no longer exists');
  req.user = user;
  next();
});

export const signTokenFor = (user) => signToken(user);
