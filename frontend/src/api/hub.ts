import http from './http';

export interface SessionPayload {
  token: string;
  profile: {
    id: string;
    account: string;
    name: string;
    role: 'ADMIN' | 'OPERATOR';
  };
}

export interface LoginForm {
  account: string;
  password: string;
}

export interface RegisterForm extends LoginForm {
  name: string;
}

export interface DeviceItem {
  id: string;
  serialNo: string;
  title: string;
  kind: 'LIGHT' | 'SOCKET' | 'SENSOR' | 'LOCK' | 'CLIMATE';
  area: string;
  online: boolean;
  powerMode: 'ON' | 'OFF' | null;
  lockMode: 'LOCKED' | 'UNLOCKED' | null;
  currentTemp: number | null;
  currentHumidity: number | null;
  targetTemp: number | null;
  batteryPct: number | null;
  note: string;
  lastBeatAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HistoryRow {
  id: string;
  powerMode: 'ON' | 'OFF' | null;
  currentTemp: number | null;
  currentHumidity: number | null;
  batteryPct: number | null;
  mark: string | null;
  capturedAt: string;
}

export interface DashboardPayload {
  metrics: {
    total: number;
    onlineCount: number;
    openCount: number;
    batteryAvg: number;
    tempAvg: number;
    offlineCount: number;
    lowBatteryCount: number;
  };
  deviceBriefs: Array<{
    id: string;
    title: string;
    kind: string;
    online: boolean;
    area: string;
    currentTemp: number | null;
    currentHumidity: number | null;
    powerMode: string | null;
    batteryPct: number | null;
  }>;
  recentActions: Array<{
    id: string;
    deviceTitle: string;
    actionText: string;
    resultText: string;
    createdAt: string;
  }>;
  alerts: Array<{
    id: string;
    level: 'warning' | 'danger';
    title: string;
    detail: string;
  }>;
  areaStats: Array<{
    area: string;
    total: number;
    online: number;
    openCount: number;
  }>;
  kindStats: Array<{
    kind: string;
    count: number;
  }>;
  latestRecords: Array<{
    id: string;
    deviceTitle: string;
    currentTemp: number | null;
    currentHumidity: number | null;
    capturedAt: string;
  }>;
  trendRows: Array<{
    id: string;
    deviceTitle: string;
    currentTemp: number | null;
    currentHumidity: number | null;
    capturedAt: string;
  }>;
}

export interface DeviceDetailPayload {
  profile: DeviceItem;
  records: HistoryRow[];
  actions: Array<{
    id: string;
    actionText: string;
    resultText: string;
    createdAt: string;
  }>;
}

export interface AlertCenterPayload {
  stats: {
    total: number;
    offlineCount: number;
    lowBatteryCount: number;
  };
  rows: Array<{
    id: string;
    level: 'warning' | 'danger';
    title: string;
    area: string;
    reason: string;
    detail: string;
  }>;
}

export interface ActivityRow {
  id: string;
  deviceTitle: string;
  area: string;
  kind: string;
  actionText: string;
  resultText: string;
  createdAt: string;
}

export interface AreaBoardRow {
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

export interface TelemetryPayload {
  metrics: {
    envCount: number;
    avgTemp: number;
    avgHumidity: number;
  };
  devices: Array<{
    id: string;
    title: string;
    area: string;
    kind: string;
    currentTemp: number | null;
    currentHumidity: number | null;
    batteryPct: number | null;
    updatedAt: string;
  }>;
  records: Array<{
    id: string;
    deviceTitle: string;
    area: string;
    kind: string;
    currentTemp: number | null;
    currentHumidity: number | null;
    capturedAt: string;
  }>;
}

export interface UserRow {
  id: string;
  account: string;
  name: string;
  role: 'ADMIN' | 'OPERATOR';
  deviceCount: number;
  ruleCount: number;
  createdAt: string;
}

export interface RuleRow {
  id: string;
  title: string;
  triggerType: 'DEVICE_OFFLINE' | 'LOW_BATTERY' | 'TEMP_HIGH' | 'HUMIDITY_HIGH';
  threshold: number | null;
  actionType: 'TURN_ON' | 'TURN_OFF' | 'LOCK' | 'UNLOCK' | 'SET_TEMPERATURE';
  actionValue: number | null;
  enabled: boolean;
  sourceDeviceId: string | null;
  sourceDeviceTitle: string;
  targetDeviceId: string;
  targetDeviceTitle: string;
  updatedAt: string;
}

interface ApiWrap<T> {
  code: number;
  message: string;
  data: T;
}

export const authApi = {
  async login(payload: LoginForm) {
    const res = await http.post<ApiWrap<SessionPayload>>('/auth/login', payload);
    return res.data.data;
  },
  async register(payload: RegisterForm) {
    const res = await http.post<ApiWrap<SessionPayload>>('/auth/register', payload);
    return res.data.data;
  },
};

export const dashboardApi = {
  async summary() {
    const res = await http.get<ApiWrap<DashboardPayload>>('/dashboard/summary');
    return res.data.data;
  },
  async alerts() {
    const res = await http.get<ApiWrap<AlertCenterPayload>>('/dashboard/alerts');
    return res.data.data;
  },
  async activity() {
    const res = await http.get<ApiWrap<ActivityRow[]>>('/dashboard/activity');
    return res.data.data;
  },
  async areas() {
    const res = await http.get<ApiWrap<AreaBoardRow[]>>('/dashboard/areas');
    return res.data.data;
  },
  async telemetry() {
    const res = await http.get<ApiWrap<TelemetryPayload>>('/dashboard/telemetry');
    return res.data.data;
  },
};

export const deviceApi = {
  async list(params?: { q?: string; kind?: string; area?: string; online?: string }) {
    const res = await http.get<ApiWrap<DeviceItem[]>>('/devices', { params });
    return res.data.data;
  },
  async create(payload: {
    title: string;
    kind: DeviceItem['kind'];
    area?: string;
    note?: string;
    targetTemp?: number | null;
  }) {
    const res = await http.post<ApiWrap<DeviceItem>>('/devices', payload);
    return res.data.data;
  },
  async update(
    id: string,
    payload: Partial<{
      title: string;
      area: string;
      note: string;
      targetTemp: number | null;
    }>,
  ) {
    const res = await http.patch<ApiWrap<DeviceItem>>(`/devices/${id}`, payload);
    return res.data.data;
  },
  async remove(id: string) {
    const res = await http.delete<ApiWrap<boolean>>(`/devices/${id}`);
    return res.data.data;
  },
  async control(id: string, payload: { powerMode?: 'ON' | 'OFF'; lockMode?: 'LOCKED' | 'UNLOCKED'; targetTemp?: number }) {
    const res = await http.post<ApiWrap<DeviceItem>>(`/devices/${id}/control`, payload);
    return res.data.data;
  },
  async writeRecord(
    id: string,
    payload: {
      currentTemp?: number | null;
      currentHumidity?: number | null;
      batteryPct?: number | null;
      powerMode?: 'ON' | 'OFF';
      mark?: string;
    },
  ) {
    const res = await http.post<ApiWrap<DeviceItem>>(`/devices/${id}/records`, payload);
    return res.data.data;
  },
  async heartbeat(id: string) {
    const res = await http.post<ApiWrap<DeviceItem>>(`/devices/${id}/heartbeat`);
    return res.data.data;
  },
  async history(id: string) {
    const res = await http.get<ApiWrap<HistoryRow[]>>(`/devices/${id}/records`);
    return res.data.data;
  },
  async detail(id: string) {
    const res = await http.get<ApiWrap<DeviceDetailPayload>>(`/devices/${id}/detail`);
    return res.data.data;
  },
  async batchControl(payload: {
    deviceIds: string[];
    action: 'TURN_ON' | 'TURN_OFF' | 'HEARTBEAT' | 'LOCK' | 'UNLOCK';
  }) {
    const res = await http.post<ApiWrap<{ changed: number; requested: number; action: string }>>(
      '/devices/batch/control',
      payload,
    );
    return res.data.data;
  },
};

export const userApi = {
  async list() {
    const res = await http.get<ApiWrap<UserRow[]>>('/users');
    return res.data.data;
  },
  async create(payload: { account: string; name: string; password: string; role: 'ADMIN' | 'OPERATOR' }) {
    const res = await http.post<ApiWrap<UserRow>>('/users', payload);
    return res.data.data;
  },
  async update(id: string, payload: { name: string; role: 'ADMIN' | 'OPERATOR' }) {
    const res = await http.patch<ApiWrap<UserRow>>(`/users/${id}`, payload);
    return res.data.data;
  },
  async resetPassword(id: string, password: string) {
    const res = await http.post<ApiWrap<boolean>>(`/users/${id}/reset-password`, { password });
    return res.data.data;
  },
};

export const ruleApi = {
  async list() {
    const res = await http.get<ApiWrap<RuleRow[]>>('/rules');
    return res.data.data;
  },
  async create(payload: {
    title: string;
    sourceDeviceId?: string | null;
    targetDeviceId: string;
    triggerType: RuleRow['triggerType'];
    threshold?: number | null;
    actionType: RuleRow['actionType'];
    actionValue?: number | null;
    enabled: boolean;
  }) {
    const res = await http.post<ApiWrap<RuleRow>>('/rules', payload);
    return res.data.data;
  },
  async update(
    id: string,
    payload: {
      title: string;
      sourceDeviceId?: string | null;
      targetDeviceId: string;
      triggerType: RuleRow['triggerType'];
      threshold?: number | null;
      actionType: RuleRow['actionType'];
      actionValue?: number | null;
      enabled: boolean;
    },
  ) {
    const res = await http.patch<ApiWrap<RuleRow>>(`/rules/${id}`, payload);
    return res.data.data;
  },
  async remove(id: string) {
    const res = await http.delete<ApiWrap<boolean>>(`/rules/${id}`);
    return res.data.data;
  },
};
