import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import auth from './routes/auth.js';
import dashboard from './routes/dashboard.js';
import days from './routes/days.js';
import logs from './routes/logs.js';
import syllabus from './routes/syllabus.js';
import pyqs from './routes/pyqs.js';
import mocks from './routes/mocks.js';
import errors from './routes/errors.js';
import revisions from './routes/revisions.js';
import calendar from './routes/calendar.js';
import analytics from './routes/analytics.js';
import data from './routes/data.js';
import { notFound, errorHandler } from './middleware/error.js';
import { ApiError } from './utils/helpers.js';

// Load the root .env first, then let a backend/.env override it if present.
dotenv.config({ path: '../.env' });
dotenv.config();

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : true }));
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));
app.get('/', (_req, res) => res.json({ name: 'GATE CSE 2027 Tracker API', docs: '/api/health' }));

app.use('/api/auth', auth);
app.use('/api/dashboard', dashboard);
app.use('/api/days', days);
app.use('/api/logs', logs);
app.use('/api/syllabus', syllabus);
app.use('/api/pyqs', pyqs);
app.use('/api/mocks', mocks);
app.use('/api/errors', errors);
app.use('/api/revisions', revisions);
app.use('/api/calendar', calendar);
app.use('/api/analytics', analytics);
app.use('/api/data', data);

app.use(notFound);
app.use(errorHandler);

export default app;
