import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { logger } from './utils/logger.js';
import { notFound, errorHandler } from './middlewares/error.js';
import { authRouter } from './modules/auth/auth.router.js';
import { deviceRouter } from './modules/device/device.router.js';
import { dashboardRouter } from './modules/dashboard/dashboard.router.js';
import { requireAuth } from './middlewares/auth.js';
import { ok } from './utils/http.js';
import { userRouter } from './modules/user/user.router.js';
import { ruleRouter } from './modules/rule/rule.router.js';

export function createApp() {
  const app = express();

  app.use((req, _res, next) => {
    logger.info({ method: req.method, path: req.path }, '收到请求');
    next();
  });
  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json(ok({ state: 'ready' }));
  });

  app.use('/api/auth', authRouter);
  app.use('/api/dashboard', requireAuth, dashboardRouter);
  app.use('/api/devices', requireAuth, deviceRouter);
  app.use('/api/users', requireAuth, userRouter);
  app.use('/api/rules', requireAuth, ruleRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
