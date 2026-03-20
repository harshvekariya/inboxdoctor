import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app';
import { config } from './config/env';
import { validateEnv } from './config/env.schema';

validateEnv(process.env); // Step 22 Fail Fast

import { jobQueue } from './utils/jobQueue';
import './workers/emailWorker';
import { initSockets } from './sockets/socket.server';
import { initDataStore } from './utils/dataStore';
import { schedulerService } from './services/scheduler.service';

async function startServer(): Promise<void> {
  // Initialize data store (creates file if needed)
  await initDataStore();

  const httpServer = http.createServer(app);

  // Initialize Socket.IO if enabled
  if (config.features.enableSockets) {
    const io = new SocketIOServer(httpServer, {
      cors: {
        origin: config.socket.corsOrigin,
        methods: ['GET', 'POST'],
        credentials: true,
      },
    });
    initSockets(io);
  }

  httpServer.listen(config.port, () => {
    console.log(
      `InboxDoctor API running on port ${config.port} [${config.nodeEnv}]`,
    );
    if (config.features.enableSockets) {
      console.log('Socket.IO server initialized');
    }

    // Start Job Queue Worker
    jobQueue.start();
    console.log('Job Queue Processor started successfully');

    // STEP 5 — Start Scheduler
    schedulerService.start();
  });
}

startServer().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
