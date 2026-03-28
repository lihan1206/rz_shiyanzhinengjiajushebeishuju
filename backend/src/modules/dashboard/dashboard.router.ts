import { Router } from 'express';
import { ok } from '../../utils/http.js';
import {
  getActivityFeed,
  getAlertCenter,
  getAreaBoard,
  getDashboard,
  getTelemetryBoard,
} from './dashboard.service.js';

export const dashboardRouter = Router();

dashboardRouter.get('/summary', async (req, res, next) => {
  try {
    const result = await getDashboard(req.authUser!.userId);
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

dashboardRouter.get('/alerts', async (req, res, next) => {
  try {
    const result = await getAlertCenter(req.authUser!.userId);
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

dashboardRouter.get('/activity', async (req, res, next) => {
  try {
    const result = await getActivityFeed(req.authUser!.userId);
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

dashboardRouter.get('/areas', async (req, res, next) => {
  try {
    const result = await getAreaBoard(req.authUser!.userId);
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

dashboardRouter.get('/telemetry', async (req, res, next) => {
  try {
    const result = await getTelemetryBoard(req.authUser!.userId);
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});
