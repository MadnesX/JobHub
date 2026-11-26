/** Aplicația Express, exportată separat de server ca să poată fi testată cu Supertest. */
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { errorHandler, unknownRoute } from './middleware/errorHandler.js';
import admin from './routes/admin.js';
import auth from './routes/auth.js';
import candidate from './routes/candidate.js';
import company from './routes/company.js';
import jobs from './routes/jobs.js';
import { platformStats } from './services/jobService.js';

const app = express();

if (config.isProduction) app.set('trust proxy', 1); // Render / Railway stau în spatele unui proxy
app.use(helmet());
app.use(cors({ origin: config.corsOrigins, exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '50kb' }));

app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));
app.get('/api/stats', async (req, res) => res.json({ success: true, stats: await platformStats() }));
app.use('/api/auth', auth);
app.use('/api/jobs', jobs);
app.use('/api/company', company);
app.use('/api/candidate', candidate);
app.use('/api/admin', admin);

app.use(unknownRoute);
app.use(errorHandler);

export default app;
