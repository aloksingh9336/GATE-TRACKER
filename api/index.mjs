// Vercel serverless entry point: wraps the same Express app used locally.
import app from '../backend/src/app.js';
import { connectDB } from '../backend/src/config/db.js';

if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET is not set on Vercel');
}

// Reuse one connection across warm serverless invocations.
const ready = connectDB(process.env.MONGODB_URI);

export default async function handler(req, res) {
  try {
    await ready;
  } catch (err) {
    return res.status(500).json({ success: false, message: `Database connection failed: ${err.message}` });
  }

  // Vercel may pass either the original path or the function path.
  const raw = req.url || '/';
  if (raw.startsWith('/api/')) {
    // already correct
  } else if (raw === '/api' || raw === '/' || raw.startsWith('/api/index')) {
    req.url = '/api/health';
  } else {
    req.url = `/api${raw}`;
  }
  return app(req, res);
}
