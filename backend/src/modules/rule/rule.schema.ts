import { z } from 'zod';

export const ruleCreateSchema = z.object({
  title: z.string().min(2, '规则名称至少 2 个字').max(40, '规则名称不能超过 40 个字'),
  sourceDeviceId: z.string().optional().nullable(),
  targetDeviceId: z.string().min(1, '请选择目标设备'),
  triggerType: z.enum(['DEVICE_OFFLINE', 'LOW_BATTERY', 'TEMP_HIGH', 'HUMIDITY_HIGH']),
  threshold: z.number().optional().nullable(),
  actionType: z.enum(['TURN_ON', 'TURN_OFF', 'LOCK', 'UNLOCK', 'SET_TEMPERATURE']),
  actionValue: z.number().optional().nullable(),
  enabled: z.boolean(),
});

export const ruleEditSchema = ruleCreateSchema;
