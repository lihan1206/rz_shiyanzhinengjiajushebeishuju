import type { Device, DeviceKind, LockMode, PowerMode } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { BizError } from '../../utils/http.js';

function normalizeDevice(device: Device) {
  return {
    id: device.id,
    serialNo: device.serialNo,
    title: device.title,
    kind: device.kind,
    area: device.area ?? '',
    online: device.online,
    powerMode: device.powerMode,
    lockMode: device.lockMode,
    currentTemp: device.currentTemp,
    currentHumidity: device.currentHumidity,
    targetTemp: device.targetTemp,
    batteryPct: device.batteryPct,
    note: device.note ?? '',
    lastBeatAt: device.lastBeatAt,
    createdAt: device.createdAt,
    updatedAt: device.updatedAt,
  };
}

function makeSerial(kind: DeviceKind) {
  return `${kind.slice(0, 3)}-${Date.now().toString().slice(-8)}`;
}

async function ensureMyDevice(userId: string, deviceId: string) {
  const device = await prisma.device.findFirst({
    where: {
      id: deviceId,
      ownerId: userId,
    },
  });

  if (!device) {
    throw new BizError('设备不存在或已被移除', 404);
  }

  return device;
}

export async function getDevices(
  userId: string,
  filters: {
    q?: string;
    kind?: DeviceKind | '';
    area?: string;
    online?: 'true' | 'false' | '';
  },
) {
  const devices = await prisma.device.findMany({
    where: {
      ownerId: userId,
      OR: filters.q
        ? [
            {
              title: {
                contains: filters.q,
                mode: 'insensitive',
              },
            },
            {
              serialNo: {
                contains: filters.q,
                mode: 'insensitive',
              },
            },
            {
              area: {
                contains: filters.q,
                mode: 'insensitive',
              },
            },
          ]
        : undefined,
      kind: filters.kind || undefined,
      area: filters.area || undefined,
      online:
        filters.online === 'true'
          ? true
          : filters.online === 'false'
            ? false
            : undefined,
    },
    orderBy: [{ online: 'desc' }, { updatedAt: 'desc' }],
  });

  return devices.map((item) => normalizeDevice(item));
}

export async function addDevice(
  userId: string,
  payload: {
    title: string;
    kind: DeviceKind;
    area?: string;
    note?: string;
    targetTemp?: number | null;
  },
) {
  const created = await prisma.device.create({
    data: {
      ownerId: userId,
      title: payload.title,
      kind: payload.kind,
      area: payload.area || null,
      note: payload.note || null,
      serialNo: makeSerial(payload.kind),
      online: true,
      powerMode: payload.kind === 'SENSOR' || payload.kind === 'LOCK' ? undefined : 'OFF',
      lockMode: payload.kind === 'LOCK' ? 'LOCKED' : undefined,
      targetTemp: payload.kind === 'CLIMATE' ? payload.targetTemp ?? 24 : undefined,
      batteryPct: payload.kind === 'SOCKET' || payload.kind === 'CLIMATE' ? 92 : 100,
      lastBeatAt: new Date(),
    },
  });

  await prisma.deviceRecord.create({
    data: {
      deviceId: created.id,
      powerMode: created.powerMode ?? undefined,
      currentTemp: created.kind === 'CLIMATE' ? created.targetTemp ?? 24 : created.currentTemp,
      currentHumidity: created.kind === 'SENSOR' ? 48 : created.currentHumidity,
      batteryPct: created.batteryPct ?? 100,
      mark: '设备已接入',
    },
  });

  return normalizeDevice(created);
}

export async function reviseDevice(
  userId: string,
  deviceId: string,
  payload: {
    title?: string;
    kind?: DeviceKind;
    area?: string;
    note?: string;
    targetTemp?: number | null;
  },
) {
  await ensureMyDevice(userId, deviceId);
  const updated = await prisma.device.update({
    where: { id: deviceId },
    data: {
      title: payload.title,
      area: payload.area === '' ? null : payload.area,
      note: payload.note === '' ? null : payload.note,
      targetTemp: payload.targetTemp,
    },
  });

  return normalizeDevice(updated);
}

export async function removeDevice(userId: string, deviceId: string) {
  await ensureMyDevice(userId, deviceId);
  await prisma.device.delete({
    where: { id: deviceId },
  });
}

function controlWords(input: {
  kind: DeviceKind;
  powerMode?: PowerMode;
  lockMode?: LockMode;
  targetTemp?: number;
}) {
  if (input.kind === 'LOCK' && input.lockMode) {
    return input.lockMode === 'LOCKED' ? '门锁已上锁' : '门锁已解锁';
  }

  if (input.kind === 'CLIMATE' && typeof input.targetTemp === 'number') {
    return `温度已调整到 ${input.targetTemp}℃`;
  }

  if (input.powerMode === 'ON') {
    return '设备已开启';
  }

  return '设备已关闭';
}

export async function controlDevice(
  userId: string,
  deviceId: string,
  input: {
    powerMode?: PowerMode;
    lockMode?: LockMode;
    targetTemp?: number;
  },
) {
  const current = await ensureMyDevice(userId, deviceId);

  if (current.kind === 'SENSOR') {
    throw new BizError('传感设备不支持控制指令');
  }

  const nextPower = input.powerMode ?? current.powerMode ?? undefined;
  const nextLock = input.lockMode ?? current.lockMode ?? undefined;
  const nextTemp = input.targetTemp ?? current.targetTemp ?? undefined;
  const resultText = controlWords({
    kind: current.kind,
    powerMode: nextPower ?? undefined,
    lockMode: nextLock ?? undefined,
    targetTemp: nextTemp ?? undefined,
  });

  const updated = await prisma.device.update({
    where: { id: deviceId },
    data: {
      powerMode: nextPower,
      lockMode: nextLock,
      targetTemp: nextTemp,
      online: true,
      lastBeatAt: new Date(),
      currentTemp: current.kind === 'CLIMATE' ? nextTemp ?? current.currentTemp : current.currentTemp,
    },
  });

  await prisma.$transaction([
    prisma.deviceRecord.create({
      data: {
        deviceId,
        powerMode: updated.powerMode ?? undefined,
        currentTemp: updated.currentTemp ?? undefined,
        currentHumidity: updated.currentHumidity ?? undefined,
        batteryPct: updated.batteryPct ?? undefined,
        mark: resultText,
      },
    }),
    prisma.deviceAction.create({
      data: {
        deviceId,
        actionText: '远程控制',
        resultText,
      },
    }),
  ]);

  return normalizeDevice(updated);
}

export async function saveRecord(
  userId: string,
  deviceId: string,
  input: {
    powerMode?: PowerMode;
    currentTemp?: number | null;
    currentHumidity?: number | null;
    batteryPct?: number | null;
    mark?: string;
  },
) {
  await ensureMyDevice(userId, deviceId);

  const updated = await prisma.device.update({
    where: { id: deviceId },
    data: {
      powerMode: input.powerMode,
      currentTemp: input.currentTemp ?? undefined,
      currentHumidity: input.currentHumidity ?? undefined,
      batteryPct: input.batteryPct ?? undefined,
      online: true,
      lastBeatAt: new Date(),
    },
  });

  await prisma.deviceRecord.create({
    data: {
      deviceId,
      powerMode: input.powerMode,
      currentTemp: input.currentTemp ?? undefined,
      currentHumidity: input.currentHumidity ?? undefined,
      batteryPct: input.batteryPct ?? undefined,
      mark: input.mark || '数据已更新',
    },
  });

  return normalizeDevice(updated);
}

export async function beatDevice(userId: string, deviceId: string) {
  const device = await ensureMyDevice(userId, deviceId);
  const updated = await prisma.device.update({
    where: { id: device.id },
    data: {
      online: true,
      lastBeatAt: new Date(),
    },
  });

  return normalizeDevice(updated);
}

export async function getDeviceHistory(userId: string, deviceId: string) {
  await ensureMyDevice(userId, deviceId);

  const rows = await prisma.deviceRecord.findMany({
    where: { deviceId },
    orderBy: { capturedAt: 'desc' },
    take: 12,
  });

  return rows
    .reverse()
    .map((item) => ({
      id: item.id,
      powerMode: item.powerMode,
      currentTemp: item.currentTemp,
      currentHumidity: item.currentHumidity,
      batteryPct: item.batteryPct,
      mark: item.mark,
      capturedAt: item.capturedAt,
    }));
}

export async function getDeviceDetail(userId: string, deviceId: string) {
  const device = await ensureMyDevice(userId, deviceId);

  const [records, actions] = await Promise.all([
    prisma.deviceRecord.findMany({
      where: { deviceId },
      orderBy: { capturedAt: 'desc' },
      take: 12,
    }),
    prisma.deviceAction.findMany({
      where: { deviceId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  return {
    profile: normalizeDevice(device),
    records: records.map((item) => ({
      id: item.id,
      powerMode: item.powerMode,
      currentTemp: item.currentTemp,
      currentHumidity: item.currentHumidity,
      batteryPct: item.batteryPct,
      mark: item.mark,
      capturedAt: item.capturedAt,
    })),
    actions: actions.map((item) => ({
      id: item.id,
      actionText: item.actionText,
      resultText: item.resultText,
      createdAt: item.createdAt,
    })),
  };
}

export async function batchControlDevices(
  userId: string,
  input: {
    deviceIds: string[];
    action: 'TURN_ON' | 'TURN_OFF' | 'HEARTBEAT' | 'LOCK' | 'UNLOCK';
  },
) {
  type BatchActionRow = {
    deviceId: string;
    actionText: string;
    resultText: string;
  };

  type BatchRecordRow = {
    deviceId: string;
    powerMode?: PowerMode;
    batteryPct?: number;
    mark: string;
  };

  const devices = await prisma.device.findMany({
    where: {
      ownerId: userId,
      id: { in: input.deviceIds },
    },
  });

  if (!devices.length) {
    throw new BizError('未找到可操作设备', 404);
  }

  const actionRows: BatchActionRow[] = [];
  const recordRows: BatchRecordRow[] = [];
  let changed = 0;

  for (const item of devices) {
    if (input.action === 'HEARTBEAT') {
      await prisma.device.update({
        where: { id: item.id },
        data: {
          online: true,
          lastBeatAt: new Date(),
        },
      });
      changed += 1;
      continue;
    }

    if (input.action === 'TURN_ON' || input.action === 'TURN_OFF') {
      if (item.kind === 'SENSOR' || item.kind === 'LOCK') {
        continue;
      }
      const powerMode = input.action === 'TURN_ON' ? 'ON' : 'OFF';
      await prisma.device.update({
        where: { id: item.id },
        data: {
          powerMode,
          online: true,
          lastBeatAt: new Date(),
        },
      });
      actionRows.push({
        deviceId: item.id,
        actionText: '批量控制',
        resultText: powerMode === 'ON' ? '批量开启完成' : '批量关闭完成',
      });
      recordRows.push({
        deviceId: item.id,
        powerMode,
        batteryPct: item.batteryPct ?? undefined,
        mark: powerMode === 'ON' ? '批量开启完成' : '批量关闭完成',
      });
      changed += 1;
      continue;
    }

    if (input.action === 'LOCK' || input.action === 'UNLOCK') {
      if (item.kind !== 'LOCK') {
        continue;
      }
      const lockMode = input.action === 'LOCK' ? 'LOCKED' : 'UNLOCKED';
      await prisma.device.update({
        where: { id: item.id },
        data: {
          lockMode,
          online: true,
          lastBeatAt: new Date(),
        },
      });
      actionRows.push({
        deviceId: item.id,
        actionText: '批量控制',
        resultText: lockMode === 'LOCKED' ? '批量上锁完成' : '批量解锁完成',
      });
      recordRows.push({
        deviceId: item.id,
        batteryPct: item.batteryPct ?? undefined,
        mark: lockMode === 'LOCKED' ? '批量上锁完成' : '批量解锁完成',
      });
      changed += 1;
    }
  }

  if (actionRows.length) {
    await prisma.deviceAction.createMany({
      data: actionRows,
    });
  }

  if (recordRows.length) {
    await prisma.deviceRecord.createMany({
      data: recordRows,
    });
  }

  return {
    changed,
    requested: input.deviceIds.length,
    action: input.action,
  };
}
