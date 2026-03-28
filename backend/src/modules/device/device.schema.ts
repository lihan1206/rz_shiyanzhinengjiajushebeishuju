import { z } from 'zod';

const deviceKindEnum = z.enum(['LIGHT', 'SOCKET', 'SENSOR', 'LOCK', 'CLIMATE']);
const powerEnum = z.enum(['ON', 'OFF']);
const lockEnum = z.enum(['LOCKED', 'UNLOCKED']);

export const deviceQuerySchema = z.object({
  q: z.string().max(30, '搜索内容不能超过 30 个字').optional().or(z.literal('')),
  kind: deviceKindEnum.optional().or(z.literal('')),
  area: z.string().max(20, '区域名称不能超过 20 个字').optional().or(z.literal('')),
  online: z.enum(['true', 'false']).optional().or(z.literal('')),
});

export const deviceSaveSchema = z.object({
  title: z.string().min(2, '设备名称至少 2 个字').max(24, '设备名称不能超过 24 个字'),
  kind: deviceKindEnum,
  area: z.string().max(20, '区域名称不能超过 20 个字').optional().or(z.literal('')),
  note: z.string().max(60, '备注不能超过 60 个字').optional().or(z.literal('')),
  targetTemp: z.number().min(16).max(32).optional().nullable(),
});

export const deviceEditSchema = deviceSaveSchema.partial();

export const controlSchema = z.object({
  powerMode: powerEnum.optional(),
  lockMode: lockEnum.optional(),
  targetTemp: z.number().min(16).max(32).optional(),
});

export const recordSchema = z.object({
  powerMode: powerEnum.optional(),
  currentTemp: z.number().min(-20).max(80).optional().nullable(),
  currentHumidity: z.number().min(0).max(100).optional().nullable(),
  batteryPct: z.number().int().min(0).max(100).optional().nullable(),
  mark: z.string().max(40, '状态说明不能超过 40 个字').optional().or(z.literal('')),
});

export const batchControlSchema = z.object({
  deviceIds: z.array(z.string().min(1)).min(1, '请至少选择一台设备').max(20, '单次最多处理 20 台设备'),
  action: z.enum(['TURN_ON', 'TURN_OFF', 'HEARTBEAT', 'LOCK', 'UNLOCK']),
});
