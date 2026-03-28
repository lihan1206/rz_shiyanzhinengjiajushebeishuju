import { Router } from 'express';
import { ok } from '../../utils/http.js';
import { validateBody, validateQuery } from '../../middlewares/validate.js';
import {
  addDevice,
  batchControlDevices,
  beatDevice,
  controlDevice,
  getDeviceDetail,
  getDeviceHistory,
  getDevices,
  removeDevice,
  reviseDevice,
  saveRecord,
} from './device.service.js';
import {
  batchControlSchema,
  controlSchema,
  deviceEditSchema,
  deviceQuerySchema,
  deviceSaveSchema,
  recordSchema,
} from './device.schema.js';

export const deviceRouter = Router();

deviceRouter.get('/', validateQuery(deviceQuerySchema), async (req, res, next) => {
  try {
    const list = await getDevices(req.authUser!.userId, req.query);
    res.json(ok(list));
  } catch (error) {
    next(error);
  }
});

deviceRouter.post('/batch/control', validateBody(batchControlSchema), async (req, res, next) => {
  try {
    const result = await batchControlDevices(req.authUser!.userId, req.body);
    res.json(ok(result, '批量操作已完成'));
  } catch (error) {
    next(error);
  }
});

deviceRouter.post('/', validateBody(deviceSaveSchema), async (req, res, next) => {
  try {
    const result = await addDevice(req.authUser!.userId, req.body);
    res.json(ok(result, '设备已添加'));
  } catch (error) {
    next(error);
  }
});

deviceRouter.patch('/:deviceId', validateBody(deviceEditSchema), async (req, res, next) => {
  try {
    const result = await reviseDevice(req.authUser!.userId, String(req.params.deviceId), req.body);
    res.json(ok(result, '设备信息已更新'));
  } catch (error) {
    next(error);
  }
});

deviceRouter.delete('/:deviceId', async (req, res, next) => {
  try {
    await removeDevice(req.authUser!.userId, String(req.params.deviceId));
    res.json(ok(true, '设备已删除'));
  } catch (error) {
    next(error);
  }
});

deviceRouter.get('/:deviceId/detail', async (req, res, next) => {
  try {
    const result = await getDeviceDetail(req.authUser!.userId, String(req.params.deviceId));
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

deviceRouter.get('/:deviceId/records', async (req, res, next) => {
  try {
    const result = await getDeviceHistory(req.authUser!.userId, String(req.params.deviceId));
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

deviceRouter.post('/:deviceId/control', validateBody(controlSchema), async (req, res, next) => {
  try {
    const result = await controlDevice(req.authUser!.userId, String(req.params.deviceId), req.body);
    res.json(ok(result, '控制指令已执行'));
  } catch (error) {
    next(error);
  }
});

deviceRouter.post('/:deviceId/records', validateBody(recordSchema), async (req, res, next) => {
  try {
    const result = await saveRecord(req.authUser!.userId, String(req.params.deviceId), req.body);
    res.json(ok(result, '设备数据已写入'));
  } catch (error) {
    next(error);
  }
});

deviceRouter.post('/:deviceId/heartbeat', async (req, res, next) => {
  try {
    const result = await beatDevice(req.authUser!.userId, String(req.params.deviceId));
    res.json(ok(result, '心跳已接收'));
  } catch (error) {
    next(error);
  }
});
