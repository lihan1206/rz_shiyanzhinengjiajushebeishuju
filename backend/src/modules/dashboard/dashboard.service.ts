import { prisma } from '../../lib/prisma.js';

async function queryDashboardBase(userId: string) {
  const [devices, recentActions, trendRows] = await Promise.all([
    prisma.device.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.deviceAction.findMany({
      where: {
        device: { ownerId: userId },
      },
      include: {
        device: {
          select: {
            title: true,
            area: true,
            kind: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 40,
    }),
    prisma.deviceRecord.findMany({
      where: {
        device: {
          ownerId: userId,
          kind: { in: ['SENSOR', 'CLIMATE'] },
        },
      },
      include: {
        device: {
          select: {
            title: true,
            area: true,
            kind: true,
          },
        },
      },
      orderBy: { capturedAt: 'desc' },
      take: 40,
    }),
  ]);

  return { devices, recentActions, trendRows };
}

export async function getDashboard(userId: string) {
  const { devices, recentActions, trendRows } = await queryDashboardBase(userId);

  const total = devices.length;
  const onlineCount = devices.filter((item) => item.online).length;
  const openCount = devices.filter((item) => item.powerMode === 'ON').length;
  const batteryAvg =
    devices.filter((item) => typeof item.batteryPct === 'number').reduce((sum, item) => sum + (item.batteryPct ?? 0), 0) /
      Math.max(
        1,
        devices.filter((item) => typeof item.batteryPct === 'number').length,
      ) || 0;
  const tempRows = devices.filter((item) => typeof item.currentTemp === 'number');
  const tempAvg =
    tempRows.reduce((sum, item) => sum + (item.currentTemp ?? 0), 0) / Math.max(1, tempRows.length);
  const lowBattery = devices.filter((item) => typeof item.batteryPct === 'number' && (item.batteryPct ?? 0) <= 25);
  const offlineRows = devices.filter((item) => !item.online);
  const zoneMap = new Map<
    string,
    {
      total: number;
      online: number;
      openCount: number;
    }
  >();

  for (const item of devices) {
    const key = item.area || '未分区';
    const current = zoneMap.get(key) ?? {
      total: 0,
      online: 0,
      openCount: 0,
    };
    current.total += 1;
    if (item.online) {
      current.online += 1;
    }
    if (item.powerMode === 'ON') {
      current.openCount += 1;
    }
    zoneMap.set(key, current);
  }

  const kindStats = ['LIGHT', 'SOCKET', 'SENSOR', 'LOCK', 'CLIMATE'].map((kind) => ({
    kind,
    count: devices.filter((item) => item.kind === kind).length,
  }));

  return {
    metrics: {
      total,
      onlineCount,
      openCount,
      batteryAvg: Number(batteryAvg.toFixed(1)),
      tempAvg: Number(tempAvg.toFixed(1)),
      offlineCount: offlineRows.length,
      lowBatteryCount: lowBattery.length,
    },
    deviceBriefs: devices.slice(0, 4).map((item) => ({
      id: item.id,
      title: item.title,
      kind: item.kind,
      online: item.online,
      area: item.area ?? '',
      currentTemp: item.currentTemp,
      currentHumidity: item.currentHumidity,
      powerMode: item.powerMode,
      batteryPct: item.batteryPct,
    })),
    recentActions: recentActions.slice(0, 6).map((item) => ({
      id: item.id,
      deviceTitle: item.device.title,
      actionText: item.actionText,
      resultText: item.resultText,
      createdAt: item.createdAt,
    })),
    alerts: [
      ...offlineRows.slice(0, 4).map((item) => ({
        id: item.id,
        level: 'warning',
        title: `${item.title} 当前离线`,
        detail: `${item.area ?? '未分区'} · 最近心跳 ${item.lastBeatAt ? new Date(item.lastBeatAt).toLocaleString('zh-CN') : '暂无记录'}`,
      })),
      ...lowBattery.slice(0, 4).map((item) => ({
        id: `${item.id}-battery`,
        level: 'danger',
        title: `${item.title} 电量偏低`,
        detail: `当前剩余 ${item.batteryPct ?? 0}% ，建议尽快巡检`,
      })),
    ].slice(0, 6),
    areaStats: Array.from(zoneMap.entries())
      .map(([area, value]) => ({
        area,
        total: value.total,
        online: value.online,
        openCount: value.openCount,
      }))
      .sort((a, b) => b.total - a.total),
    kindStats,
    latestRecords: trendRows.slice(0, 8).map((item) => ({
      id: item.id,
      deviceTitle: item.device.title,
      currentTemp: item.currentTemp,
      currentHumidity: item.currentHumidity,
      capturedAt: item.capturedAt,
    })),
    trendRows: trendRows.reverse().map((item) => ({
      id: item.id,
      deviceTitle: item.device.title,
      currentTemp: item.currentTemp,
      currentHumidity: item.currentHumidity,
      capturedAt: item.capturedAt,
    })),
  };
}

export async function getAlertCenter(userId: string) {
  const { devices } = await queryDashboardBase(userId);
  const offlineRows = devices.filter((item) => !item.online);
  const lowBattery = devices.filter((item) => typeof item.batteryPct === 'number' && (item.batteryPct ?? 0) <= 25);

  return {
    stats: {
      total: offlineRows.length + lowBattery.length,
      offlineCount: offlineRows.length,
      lowBatteryCount: lowBattery.length,
    },
    rows: [
      ...offlineRows.map((item) => ({
        id: item.id,
        level: 'warning',
        title: item.title,
        area: item.area ?? '未分区',
        reason: '设备离线',
        detail: item.lastBeatAt ? new Date(item.lastBeatAt).toLocaleString('zh-CN') : '暂无心跳',
      })),
      ...lowBattery.map((item) => ({
        id: `${item.id}-battery`,
        level: 'danger',
        title: item.title,
        area: item.area ?? '未分区',
        reason: '电量偏低',
        detail: `当前电量 ${item.batteryPct ?? 0}%`,
      })),
    ],
  };
}

export async function getActivityFeed(userId: string) {
  const { recentActions } = await queryDashboardBase(userId);

  return recentActions.map((item) => ({
    id: item.id,
    deviceTitle: item.device.title,
    area: item.device.area ?? '未分区',
    kind: item.device.kind,
    actionText: item.actionText,
    resultText: item.resultText,
    createdAt: item.createdAt,
  }));
}

export async function getAreaBoard(userId: string) {
  const { devices } = await queryDashboardBase(userId);
  const areaMap = new Map<
    string,
    {
      area: string;
      total: number;
      onlineCount: number;
      openCount: number;
      devices: Array<{
        id: string;
        title: string;
        kind: string;
        online: boolean;
        powerMode: string | null;
        batteryPct: number | null;
      }>;
    }
  >();

  for (const item of devices) {
    const area = item.area || '未分区';
    const current = areaMap.get(area) ?? {
      area,
      total: 0,
      onlineCount: 0,
      openCount: 0,
      devices: [],
    };
    current.total += 1;
    if (item.online) {
      current.onlineCount += 1;
    }
    if (item.powerMode === 'ON') {
      current.openCount += 1;
    }
    current.devices.push({
      id: item.id,
      title: item.title,
      kind: item.kind,
      online: item.online,
      powerMode: item.powerMode,
      batteryPct: item.batteryPct,
    });
    areaMap.set(area, current);
  }

  return Array.from(areaMap.values()).sort((a, b) => b.total - a.total);
}

export async function getTelemetryBoard(userId: string) {
  const { devices, trendRows } = await queryDashboardBase(userId);
  const envDevices = devices.filter((item) => item.kind === 'SENSOR' || item.kind === 'CLIMATE');

  return {
    metrics: {
      envCount: envDevices.length,
      avgTemp:
        Number(
          (
            envDevices.reduce((sum, item) => sum + (item.currentTemp ?? 0), 0) /
            Math.max(1, envDevices.filter((item) => typeof item.currentTemp === 'number').length)
          ).toFixed(1),
        ) || 0,
      avgHumidity:
        Number(
          (
            envDevices.reduce((sum, item) => sum + (item.currentHumidity ?? 0), 0) /
            Math.max(1, envDevices.filter((item) => typeof item.currentHumidity === 'number').length)
          ).toFixed(1),
        ) || 0,
    },
    devices: envDevices.map((item) => ({
      id: item.id,
      title: item.title,
      area: item.area ?? '未分区',
      kind: item.kind,
      currentTemp: item.currentTemp,
      currentHumidity: item.currentHumidity,
      batteryPct: item.batteryPct,
      updatedAt: item.updatedAt,
    })),
    records: trendRows.map((item) => ({
      id: item.id,
      deviceTitle: item.device.title,
      area: item.device.area ?? '未分区',
      kind: item.device.kind,
      currentTemp: item.currentTemp,
      currentHumidity: item.currentHumidity,
      capturedAt: item.capturedAt,
    })),
  };
}
