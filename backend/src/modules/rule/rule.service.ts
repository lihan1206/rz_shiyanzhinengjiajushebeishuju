import { prisma } from '../../lib/prisma.js';
import { BizError } from '../../utils/http.js';

async function ensureDevice(ownerId: string, deviceId: string) {
  const exists = await prisma.device.findFirst({
    where: {
      id: deviceId,
      ownerId,
    },
  });

  if (!exists) {
    throw new BizError('目标设备不存在', 404);
  }

  return exists;
}

export async function listRules(ownerId: string) {
  const rows = await prisma.linkRule.findMany({
    where: { ownerId },
    include: {
      sourceDevice: {
        select: {
          title: true,
        },
      },
      targetDevice: {
        select: {
          title: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return rows.map((item) => ({
    id: item.id,
    title: item.title,
    triggerType: item.triggerType,
    threshold: item.threshold,
    actionType: item.actionType,
    actionValue: item.actionValue,
    enabled: item.enabled,
    sourceDeviceId: item.sourceDeviceId,
    sourceDeviceTitle: item.sourceDevice?.title ?? '系统条件',
    targetDeviceId: item.targetDeviceId,
    targetDeviceTitle: item.targetDevice.title,
    updatedAt: item.updatedAt,
  }));
}

export async function createRule(
  ownerId: string,
  input: {
    title: string;
    sourceDeviceId?: string | null;
    targetDeviceId: string;
    triggerType: 'DEVICE_OFFLINE' | 'LOW_BATTERY' | 'TEMP_HIGH' | 'HUMIDITY_HIGH';
    threshold?: number | null;
    actionType: 'TURN_ON' | 'TURN_OFF' | 'LOCK' | 'UNLOCK' | 'SET_TEMPERATURE';
    actionValue?: number | null;
    enabled: boolean;
  },
) {
  if (input.sourceDeviceId) {
    await ensureDevice(ownerId, input.sourceDeviceId);
  }
  await ensureDevice(ownerId, input.targetDeviceId);

  return prisma.linkRule.create({
    data: {
      ownerId,
      title: input.title,
      sourceDeviceId: input.sourceDeviceId || null,
      targetDeviceId: input.targetDeviceId,
      triggerType: input.triggerType,
      threshold: input.threshold,
      actionType: input.actionType,
      actionValue: input.actionValue,
      enabled: input.enabled,
    },
  });
}

export async function updateRule(
  ownerId: string,
  ruleId: string,
  input: {
    title: string;
    sourceDeviceId?: string | null;
    targetDeviceId: string;
    triggerType: 'DEVICE_OFFLINE' | 'LOW_BATTERY' | 'TEMP_HIGH' | 'HUMIDITY_HIGH';
    threshold?: number | null;
    actionType: 'TURN_ON' | 'TURN_OFF' | 'LOCK' | 'UNLOCK' | 'SET_TEMPERATURE';
    actionValue?: number | null;
    enabled: boolean;
  },
) {
  const exists = await prisma.linkRule.findFirst({
    where: {
      id: ruleId,
      ownerId,
    },
  });

  if (!exists) {
    throw new BizError('规则不存在', 404);
  }

  if (input.sourceDeviceId) {
    await ensureDevice(ownerId, input.sourceDeviceId);
  }
  await ensureDevice(ownerId, input.targetDeviceId);

  return prisma.linkRule.update({
    where: { id: ruleId },
    data: {
      title: input.title,
      sourceDeviceId: input.sourceDeviceId || null,
      targetDeviceId: input.targetDeviceId,
      triggerType: input.triggerType,
      threshold: input.threshold,
      actionType: input.actionType,
      actionValue: input.actionValue,
      enabled: input.enabled,
    },
  });
}

export async function deleteRule(ownerId: string, ruleId: string) {
  const exists = await prisma.linkRule.findFirst({
    where: {
      id: ruleId,
      ownerId,
    },
  });

  if (!exists) {
    throw new BizError('规则不存在', 404);
  }

  await prisma.linkRule.delete({
    where: { id: ruleId },
  });
}
