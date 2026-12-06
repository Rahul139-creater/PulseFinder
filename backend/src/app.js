import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import publicRoutes from './routes/publicRoutes.js';
import authRoutes from './routes/authRoutes.js';
import hospitalRoutes from './routes/hospitalRoutes.js';
import superRoutes from './routes/superRoutes.js';
import integrationRoutes from './routes/integrationRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser(env.cookieSecret));

  app.get('/api/health', (_req, res) => {
    const dbState = mongoose.connection.readyState;
    const dbStatusMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    res.json({
      ok: true,
      service: 'pulsefinder-api',
      demoData: true,
      db: dbStatusMap[dbState] || 'unknown',
      city: env.city,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', publicRoutes);
  app.use('/api', authRoutes);
  app.use('/api', hospitalRoutes);
  app.use('/api', superRoutes);
  app.use('/api', integrationRoutes);

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  return app;
}
