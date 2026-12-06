import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { setIO } from './sockets/socketManager.js';
import { startCronJobs } from './jobs/cronJobs.js';

const app = createApp();
const server = http.createServer(app);

export const io = new SocketIOServer(server, {
  cors: {
    origin: env.clientUrl,
    credentials: true,
  },
});
setIO(io);

io.on('connection', (socket) => {
  socket.on('join:hospital', (hospitalId) => {
    if (hospitalId) socket.join(`hospital:${hospitalId}`);
  });
  socket.on('join:city', (cityId) => {
    if (cityId) socket.join(`city:${cityId}`);
  });
});

async function start() {
  if (env.mongodbUri) {
    try {
      await connectDB();
      console.log('[DB] Connected to MongoDB');
      startCronJobs();
    } catch (err) {
      console.error('[DB] Failed to connect:', err.message);
    }
  } else {
    console.warn('[DB] MONGODB_URI not set in .env — running without DB connection');
  }

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[API] Port ${env.port} is already in use. Stop the existing process on port ${env.port} or change PORT in .env.`
      );
      process.exit(1);
    }
    throw err;
  });

  server.listen(env.port, () => {
    console.log(`[API] PulseFinder server listening on http://localhost:${env.port}`);
  });
}

function shutdown(signal) {
  console.log(`[API] Received ${signal}, shutting down...`);
  io.close(() => {
    server.close(() => {
      process.exit(0);
    });
  });
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start();
