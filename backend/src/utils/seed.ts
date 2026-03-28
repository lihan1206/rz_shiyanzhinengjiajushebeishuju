import bcrypt from 'bcryptjs';
import { DeviceKind, RuleAction, RuleTrigger } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

const starterDevices: Array<{
  serialNo: string;
  title: string;
  kind: DeviceKind;
  area: string;
  powerMode?: 'ON' | 'OFF';
  lockMode?: 'LOCKED' | 'UNLOCKED';
  currentTemp?: number;
  currentHumidity?: number;
  targetTemp?: number;
  batteryPct?: number;
  note?: string;
}> = [
  {
    serialNo: 'LIG-200101',
    title: '客厅主灯',
    kind: 'LIGHT',
    area: '客厅',
    powerMode: 'ON',
    batteryPct: 100,
    note: '晚间常用照明',
  },
  {
    serialNo: 'SOC-200102',
    title: '咖啡机插座',
    kind: 'SOCKET',
    area: '餐厅',
    powerMode: 'OFF',
    batteryPct: 95,
    note: '支持晨间定时通电',
  },
  {
    serialNo: 'SEN-200103',
    title: '卧室温湿度传感器',
    kind: 'SENSOR',
    area: '主卧',
    currentTemp: 24.2,
    currentHumidity: 51.8,
    batteryPct: 88,
    note: '实时采集室内环境',
  },
  {
    serialNo: 'LOC-200104',
    title: '入户门锁',
    kind: 'LOCK',
    area: '玄关',
    lockMode: 'LOCKED',
    batteryPct: 76,
    note: '支持远程落锁',
  },
  {
    serialNo: 'CLI-200105',
    title: '书房空调控制器',
    kind: 'CLIMATE',
    area: '书房',
    powerMode: 'ON',
    currentTemp: 22.5,
    currentHumidity: 43.2,
    targetTemp: 23,
    batteryPct: 91,
    note: '工作时段维持舒适温度',
  },
];

async function main() {
  const pass = await bcrypt.hash('123456', 10);
  const admin = await prisma.user.upsert({
    where: { account: 'admin@example.com' },
    update: {
      name: '系统管理员',
      role: 'ADMIN',
      passwordHash: pass,
    },
    create: {
      account: 'admin@example.com',
      name: '系统管理员',
      role: 'ADMIN',
      passwordHash: pass,
    },
  });

  await prisma.user.upsert({
    where: { account: 'ops@example.com' },
    update: {
      name: '值班运营',
      role: 'OPERATOR',
      passwordHash: pass,
    },
    create: {
      account: 'ops@example.com',
      name: '值班运营',
      role: 'OPERATOR',
      passwordHash: pass,
    },
  });

  for (const item of starterDevices) {
    const device = await prisma.device.upsert({
      where: { serialNo: item.serialNo },
      update: {
        title: item.title,
        kind: item.kind,
        area: item.area,
        powerMode: item.powerMode,
        lockMode: item.lockMode,
        currentTemp: item.currentTemp,
        currentHumidity: item.currentHumidity,
        targetTemp: item.targetTemp,
        batteryPct: item.batteryPct,
        note: item.note,
        online: true,
        lastBeatAt: new Date(),
      },
      create: {
        ownerId: admin.id,
        serialNo: item.serialNo,
        title: item.title,
        kind: item.kind,
        area: item.area,
        powerMode: item.powerMode,
        lockMode: item.lockMode,
        currentTemp: item.currentTemp,
        currentHumidity: item.currentHumidity,
        targetTemp: item.targetTemp,
        batteryPct: item.batteryPct,
        note: item.note,
        online: true,
        lastBeatAt: new Date(),
      },
    });

    const count = await prisma.deviceRecord.count({
      where: { deviceId: device.id },
    });

    if (count > 0) {
      continue;
    }

    const rows = Array.from({ length: 6 }).map((_, idx) => ({
      deviceId: device.id,
      powerMode: item.powerMode,
      currentTemp:
        typeof item.currentTemp === 'number'
          ? Number((item.currentTemp + (idx - 2) * 0.3).toFixed(1))
          : null,
      currentHumidity:
        typeof item.currentHumidity === 'number'
          ? Number((item.currentHumidity + (idx - 2) * 0.8).toFixed(1))
          : null,
      batteryPct:
        typeof item.batteryPct === 'number' ? Math.max(item.batteryPct - idx, 0) : null,
      mark: idx === 5 ? '最新状态已同步' : '状态采集中',
      capturedAt: new Date(Date.now() - (5 - idx) * 60 * 60 * 1000),
    }));

    await prisma.deviceRecord.createMany({
      data: rows,
    });

    if (item.kind !== 'SENSOR') {
      await prisma.deviceAction.create({
        data: {
          deviceId: device.id,
          actionText: '初始联动',
          resultText: '设备状态已接入平台',
        },
      });
    }
  }

  const sensor = await prisma.device.findUnique({
    where: { serialNo: 'SEN-200103' },
  });
  const climate = await prisma.device.findUnique({
    where: { serialNo: 'CLI-200105' },
  });
  const light = await prisma.device.findUnique({
    where: { serialNo: 'LIG-200101' },
  });

  if (sensor && climate) {
    await prisma.linkRule.upsert({
      where: { id: 'rule-temp-high-demo' },
      update: {
        title: '卧室温度偏高时联动空调',
        ownerId: admin.id,
        sourceDeviceId: sensor.id,
        targetDeviceId: climate.id,
        triggerType: RuleTrigger.TEMP_HIGH,
        threshold: 27,
        actionType: RuleAction.SET_TEMPERATURE,
        actionValue: 23,
        enabled: true,
      },
      create: {
        id: 'rule-temp-high-demo',
        ownerId: admin.id,
        title: '卧室温度偏高时联动空调',
        sourceDeviceId: sensor.id,
        targetDeviceId: climate.id,
        triggerType: RuleTrigger.TEMP_HIGH,
        threshold: 27,
        actionType: RuleAction.SET_TEMPERATURE,
        actionValue: 23,
        enabled: true,
      },
    });
  }

  if (sensor && light) {
    await prisma.linkRule.upsert({
      where: { id: 'rule-offline-light-demo' },
      update: {
        title: '传感器离线时关闭客厅主灯',
        ownerId: admin.id,
        sourceDeviceId: sensor.id,
        targetDeviceId: light.id,
        triggerType: RuleTrigger.DEVICE_OFFLINE,
        actionType: RuleAction.TURN_OFF,
        enabled: true,
      },
      create: {
        id: 'rule-offline-light-demo',
        ownerId: admin.id,
        title: '传感器离线时关闭客厅主灯',
        sourceDeviceId: sensor.id,
        targetDeviceId: light.id,
        triggerType: RuleTrigger.DEVICE_OFFLINE,
        actionType: RuleAction.TURN_OFF,
        enabled: true,
      },
    });
  }
}

main()
  .catch(async (error) => {
    process.stderr.write(`seed 失败: ${String(error)}\n`);
    await prisma.$disconnect();
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
