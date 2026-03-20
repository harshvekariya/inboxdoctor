import express from 'express';
import cors from 'cors';
import { config } from './config/env';
import { requestLogger } from './middlewares/requestLogger';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';

// Route imports
import authRoutes from './routes/auth.routes';
import mailboxRoutes from './routes/mailbox.routes';
import healthRoutes from './routes/health.routes';

const app = express();

// ─── Core Middleware ──────────────────────────────────────────────────────────
app.use(cors({ origin: config.socket.corsOrigin, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/mailboxes', mailboxRoutes);
app.use('/api', healthRoutes);

// ─── Health Ping ──────────────────────────────────────────────────────────────
app.get('/ping', (_req, res) => {
  res.json({ success: true, message: 'InboxDoctor API is running 🚀' });
});

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
