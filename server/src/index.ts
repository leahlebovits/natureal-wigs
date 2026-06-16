import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

import wigsRouter from './routes/wigs';
import sellersRouter from './routes/sellers';
import assignmentsRouter from './routes/assignments';
import dashboardRouter from './routes/dashboard';
import stockRouter from './routes/stock';
import authRouter from './routes/auth';
import scanRouter from './routes/scan';
import wigRequestsRouter from './routes/wigRequests';
import recallRequestsRouter from './routes/recallRequests';
import ordersRouter from './routes/orders';
import billingRouter from './routes/billing';
import { requireAuth } from './lib/auth';

const app = express();
const port = Number(process.env.PORT || 8080);

app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ message: 'natureal Paris backend is running' });
});

// Auth routes are public
app.use('/api/auth', authRouter);

// All other routes require a valid Supabase JWT
app.use(requireAuth);

app.use('/api/scan', scanRouter);
app.use('/api/wig-requests', wigRequestsRouter);
app.use('/api/recall-requests', recallRequestsRouter);
app.use('/api/wigs', wigsRouter);
app.use('/api/sellers', sellersRouter);
app.use('/api/assignments', assignmentsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/stock', stockRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/billing', billingRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
