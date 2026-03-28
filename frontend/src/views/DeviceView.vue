<template>
  <div class="ledger-shell">
    <section class="ledger-head">
      <div>
        <span class="head-kicker">设备后台管理</span>
        <h2>设备台账与操作面板</h2>
      </div>
      <div class="head-actions">
        <el-button @click="reload">刷新</el-button>
        <el-button type="primary" @click="openCreate">新增设备</el-button>
      </div>
    </section>

    <el-card class="ledger-card" shadow="never">
      <div class="query-grid">
        <el-input v-model="filters.q" placeholder="搜索设备名称、序列号或区域" clearable @keyup.enter="reload" />
        <el-select v-model="filters.kind" clearable placeholder="设备类型">
          <el-option label="智能灯" value="LIGHT" />
          <el-option label="智能插座" value="SOCKET" />
          <el-option label="环境传感器" value="SENSOR" />
          <el-option label="智能门锁" value="LOCK" />
          <el-option label="空调控制器" value="CLIMATE" />
        </el-select>
        <el-select v-model="filters.area" clearable placeholder="所属区域">
          <el-option v-for="item in areaOptions" :key="item" :label="item" :value="item" />
        </el-select>
        <el-select v-model="filters.online" clearable placeholder="在线状态">
          <el-option label="在线" value="true" />
          <el-option label="离线" value="false" />
        </el-select>
        <el-button type="primary" plain @click="reload">查询</el-button>
      </div>

      <div class="batch-bar">
        <span>已选 {{ selectedIds.length }} 台设备</span>
        <div class="batch-actions">
          <el-button :disabled="!selectedIds.length" @click="runBatch('HEARTBEAT')">批量心跳</el-button>
          <el-button :disabled="!selectedIds.length" @click="runBatch('TURN_ON')">批量开启</el-button>
          <el-button :disabled="!selectedIds.length" @click="runBatch('TURN_OFF')">批量关闭</el-button>
          <el-button :disabled="!selectedIds.length" @click="runBatch('LOCK')">批量上锁</el-button>
          <el-button :disabled="!selectedIds.length" @click="runBatch('UNLOCK')">批量解锁</el-button>
        </div>
      </div>

      <el-table v-loading="loading" :data="items" row-key="id" @selection-change="onSelectionChange">
        <el-table-column type="selection" width="48" />
        <el-table-column label="设备名称" min-width="180">
          <template #default="{ row }">
            <div class="name-cell">
              <strong>{{ row.title }}</strong>
              <span>{{ row.serialNo }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="120">
          <template #default="{ row }">{{ kindLabel(row.kind) }}</template>
        </el-table-column>
        <el-table-column label="区域" width="110">
          <template #default="{ row }">{{ row.area || '未设置' }}</template>
        </el-table-column>
        <el-table-column label="在线状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.online ? 'success' : 'info'" effect="plain">{{ row.online ? '在线' : '离线' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="运行状态" width="110">
          <template #default="{ row }">
            <span v-if="row.lockMode">{{ row.lockMode === 'LOCKED' ? '已上锁' : '已解锁' }}</span>
            <span v-else-if="row.powerMode">{{ row.powerMode === 'ON' ? '运行中' : '已关闭' }}</span>
            <span v-else>只读采集</span>
          </template>
        </el-table-column>
        <el-table-column label="环境数据" min-width="160">
          <template #default="{ row }">
            <span>{{ row.currentTemp ?? '--' }}℃ / {{ row.currentHumidity ?? '--' }}%</span>
          </template>
        </el-table-column>
        <el-table-column label="电量" width="90">
          <template #default="{ row }">{{ row.batteryPct ?? '--' }}<template v-if="row.batteryPct !== null">%</template></template>
        </el-table-column>
        <el-table-column label="最近更新" width="150">
          <template #default="{ row }">{{ formatTime(row.updatedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="320" fixed="right">
          <template #default="{ row }">
            <div class="op-row">
              <el-button text @click="openDetail(row)">详情</el-button>
              <el-button text @click="openEdit(row)">编辑</el-button>
              <el-button text @click="quickAction(row)">{{ primaryActionLabel(row) }}</el-button>
              <el-button text @click="keepAlive(row)">心跳</el-button>
              <el-button text type="danger" @click="dropDevice(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="editorVisible" :title="editorMode === 'create' ? '新增设备' : '编辑设备'" width="520px">
      <el-form label-position="top">
        <el-form-item label="设备名称">
          <el-input v-model="editorForm.title" maxlength="24" placeholder="请输入设备名称" />
        </el-form-item>
        <el-form-item v-if="editorMode === 'create'" label="设备类型">
          <el-select v-model="editorForm.kind">
            <el-option label="智能灯" value="LIGHT" />
            <el-option label="智能插座" value="SOCKET" />
            <el-option label="环境传感器" value="SENSOR" />
            <el-option label="智能门锁" value="LOCK" />
            <el-option label="空调控制器" value="CLIMATE" />
          </el-select>
        </el-form-item>
        <el-form-item label="所属区域">
          <el-input v-model="editorForm.area" maxlength="20" />
        </el-form-item>
        <el-form-item label="设备说明">
          <el-input v-model="editorForm.note" type="textarea" :rows="3" maxlength="60" />
        </el-form-item>
        <el-form-item v-if="editorForm.kind === 'CLIMATE'" label="目标温度">
          <el-input-number v-model="editorForm.targetTemp" :min="16" :max="32" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editorVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitBusy" @click="submitEditor">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="recordVisible" title="录入环境数据" width="520px">
      <el-form label-position="top">
        <el-form-item label="当前温度">
          <el-input-number v-model="recordForm.currentTemp" :min="-20" :max="80" :step="0.5" />
        </el-form-item>
        <el-form-item label="当前湿度">
          <el-input-number v-model="recordForm.currentHumidity" :min="0" :max="100" :step="0.5" />
        </el-form-item>
        <el-form-item label="设备电量">
          <el-input-number v-model="recordForm.batteryPct" :min="0" :max="100" />
        </el-form-item>
        <el-form-item label="状态说明">
          <el-input v-model="recordForm.mark" maxlength="40" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="recordVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitBusy" @click="submitRecord">写入数据</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="detailVisible" size="560px" title="设备详情" destroy-on-close>
      <template v-if="detailData">
        <section class="detail-top">
          <div>
            <span class="head-kicker">设备档案</span>
            <h3>{{ detailData.profile.title }}</h3>
            <p>{{ kindLabel(detailData.profile.kind) }} · {{ detailData.profile.area || '未设置区域' }}</p>
          </div>
          <el-tag :type="detailData.profile.online ? 'success' : 'info'" effect="plain">
            {{ detailData.profile.online ? '在线' : '离线' }}
          </el-tag>
        </section>

        <section class="detail-block">
          <div class="detail-kv">
            <span>序列号</span>
            <strong>{{ detailData.profile.serialNo }}</strong>
          </div>
          <div class="detail-kv">
            <span>电量</span>
            <strong>{{ detailData.profile.batteryPct ?? '--' }}%</strong>
          </div>
          <div class="detail-kv">
            <span>当前温度</span>
            <strong>{{ detailData.profile.currentTemp ?? '--' }}℃</strong>
          </div>
          <div class="detail-kv">
            <span>当前湿度</span>
            <strong>{{ detailData.profile.currentHumidity ?? '--' }}%</strong>
          </div>
        </section>

        <section class="detail-block">
          <div class="detail-head">
            <h4>快速控制</h4>
          </div>
          <div class="quick-ops">
            <template v-if="detailData.profile.kind === 'LIGHT' || detailData.profile.kind === 'SOCKET'">
              <el-button @click="sendPower(detailData.profile, 'ON')">开启</el-button>
              <el-button @click="sendPower(detailData.profile, 'OFF')">关闭</el-button>
            </template>
            <template v-else-if="detailData.profile.kind === 'LOCK'">
              <el-button @click="sendLock(detailData.profile, 'LOCKED')">上锁</el-button>
              <el-button @click="sendLock(detailData.profile, 'UNLOCKED')">解锁</el-button>
            </template>
            <template v-else-if="detailData.profile.kind === 'CLIMATE'">
              <el-input-number v-model="tempDraft[detailData.profile.id]" :min="16" :max="32" />
              <el-button type="primary" @click="sendClimate(detailData.profile)">设置温度</el-button>
            </template>
            <template v-else>
              <el-button @click="openRecord(detailData.profile)">录入环境数据</el-button>
            </template>
          </div>
        </section>

        <section class="detail-block">
          <div class="detail-head">
            <h4>状态时间线</h4>
          </div>
          <div class="timeline-list">
            <article v-for="item in detailData.records" :key="item.id" class="timeline-row">
              <div>
                <strong>{{ item.mark || '状态更新' }}</strong>
                <p>{{ formatTime(item.capturedAt) }}</p>
              </div>
              <span>{{ item.currentTemp ?? '--' }}℃ / {{ item.currentHumidity ?? '--' }}%</span>
            </article>
          </div>
        </section>

        <section class="detail-block">
          <div class="detail-head">
            <h4>控制日志</h4>
          </div>
          <div class="timeline-list">
            <article v-for="item in detailData.actions" :key="item.id" class="timeline-row">
              <div>
                <strong>{{ item.actionText }}</strong>
                <p>{{ item.resultText }}</p>
              </div>
              <span>{{ formatTime(item.createdAt) }}</span>
            </article>
          </div>
        </section>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { z } from 'zod';
import { deviceApi, type DeviceDetailPayload, type DeviceItem } from '../api/hub';
import { useDeletePrompt } from '../composables/useDeletePrompt';

const loading = ref(true);
const submitBusy = ref(false);
const items = ref<DeviceItem[]>([]);
const selectedIds = ref<string[]>([]);
const editorVisible = ref(false);
const recordVisible = ref(false);
const detailVisible = ref(false);
const editorMode = ref<'create' | 'edit'>('create');
const currentId = ref('');
const detailData = ref<DeviceDetailPayload | null>(null);
const tempDraft = reactive<Record<string, number>>({});
const askDelete = useDeletePrompt();

const filters = reactive({
  q: '',
  kind: '',
  area: '',
  online: '',
});

const editorForm = reactive({
  title: '',
  kind: 'LIGHT' as DeviceItem['kind'],
  area: '',
  note: '',
  targetTemp: 24,
});

const recordForm = reactive({
  currentTemp: 24,
  currentHumidity: 50,
  batteryPct: 90,
  mark: '',
});

const saveRule = z.object({
  title: z.string().min(2, '设备名称至少 2 个字').max(24, '设备名称不能超过 24 个字'),
  kind: z.enum(['LIGHT', 'SOCKET', 'SENSOR', 'LOCK', 'CLIMATE']),
  area: z.string().max(20, '区域名称不能超过 20 个字'),
  note: z.string().max(60, '设备说明不能超过 60 个字'),
  targetTemp: z.number().min(16).max(32),
});

const recordRule = z.object({
  currentTemp: z.number().min(-20).max(80),
  currentHumidity: z.number().min(0).max(100),
  batteryPct: z.number().min(0).max(100),
  mark: z.string().max(40, '状态说明不能超过 40 个字'),
});

const areaOptions = computed(() =>
  Array.from(new Set(items.value.map((item) => item.area).filter(Boolean))).sort(),
);

function kindLabel(kind: DeviceItem['kind']) {
  const map = {
    LIGHT: '智能灯',
    SOCKET: '智能插座',
    SENSOR: '环境传感器',
    LOCK: '智能门锁',
    CLIMATE: '空调控制器',
  };

  return map[kind];
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function onSelectionChange(rows: DeviceItem[]) {
  selectedIds.value = rows.map((item) => item.id);
}

function resetEditor() {
  currentId.value = '';
  editorForm.title = '';
  editorForm.kind = 'LIGHT';
  editorForm.area = '';
  editorForm.note = '';
  editorForm.targetTemp = 24;
}

function openCreate() {
  editorMode.value = 'create';
  resetEditor();
  editorVisible.value = true;
}

function openEdit(item: DeviceItem) {
  editorMode.value = 'edit';
  currentId.value = item.id;
  editorForm.title = item.title;
  editorForm.kind = item.kind;
  editorForm.area = item.area;
  editorForm.note = item.note;
  editorForm.targetTemp = item.targetTemp ?? 24;
  editorVisible.value = true;
}

function openRecord(item: DeviceItem) {
  currentId.value = item.id;
  recordForm.currentTemp = item.currentTemp ?? 24;
  recordForm.currentHumidity = item.currentHumidity ?? 50;
  recordForm.batteryPct = item.batteryPct ?? 90;
  recordForm.mark = '';
  recordVisible.value = true;
}

async function openDetail(item: DeviceItem) {
  currentId.value = item.id;
  detailVisible.value = true;
  detailData.value = await deviceApi.detail(item.id);
}

async function reload() {
  loading.value = true;
  try {
    items.value = await deviceApi.list(filters);
    items.value.forEach((item) => {
      tempDraft[item.id] = item.targetTemp ?? item.currentTemp ?? 24;
    });
  } finally {
    loading.value = false;
  }
}

async function submitEditor() {
  const checked = saveRule.safeParse(editorForm);
  if (!checked.success) {
    ElMessage.warning(checked.error.issues[0]?.message || '请检查设备信息');
    return;
  }

  submitBusy.value = true;
  try {
    if (editorMode.value === 'create') {
      await deviceApi.create({
        ...checked.data,
        targetTemp: checked.data.kind === 'CLIMATE' ? checked.data.targetTemp : null,
      });
      ElMessage.success('设备已添加');
    } else {
      await deviceApi.update(currentId.value, {
        title: checked.data.title,
        area: checked.data.area,
        note: checked.data.note,
        targetTemp: checked.data.kind === 'CLIMATE' ? checked.data.targetTemp : null,
      });
      ElMessage.success('设备信息已更新');
    }

    editorVisible.value = false;
    await reload();
    if (detailVisible.value && currentId.value) {
      detailData.value = await deviceApi.detail(currentId.value);
    }
  } finally {
    submitBusy.value = false;
  }
}

async function submitRecord() {
  const checked = recordRule.safeParse(recordForm);
  if (!checked.success) {
    ElMessage.warning(checked.error.issues[0]?.message || '请检查环境数据');
    return;
  }

  submitBusy.value = true;
  try {
    await deviceApi.writeRecord(currentId.value, checked.data);
    ElMessage.success('环境数据已写入');
    recordVisible.value = false;
    await reload();
    if (detailVisible.value && currentId.value) {
      detailData.value = await deviceApi.detail(currentId.value);
    }
  } finally {
    submitBusy.value = false;
  }
}

async function sendPower(item: DeviceItem, mode: 'ON' | 'OFF') {
  await deviceApi.control(item.id, { powerMode: mode });
  ElMessage.success(mode === 'ON' ? '设备已开启' : '设备已关闭');
  await reload();
  if (detailVisible.value) {
    detailData.value = await deviceApi.detail(item.id);
  }
}

async function sendLock(item: DeviceItem, mode: 'LOCKED' | 'UNLOCKED') {
  await deviceApi.control(item.id, { lockMode: mode });
  ElMessage.success(mode === 'LOCKED' ? '门锁已上锁' : '门锁已解锁');
  await reload();
  if (detailVisible.value) {
    detailData.value = await deviceApi.detail(item.id);
  }
}

async function sendClimate(item: DeviceItem) {
  await deviceApi.control(item.id, { targetTemp: tempDraft[item.id] });
  ElMessage.success(`目标温度已设置为 ${tempDraft[item.id]}℃`);
  await reload();
  if (detailVisible.value) {
    detailData.value = await deviceApi.detail(item.id);
  }
}

async function keepAlive(item: DeviceItem) {
  await deviceApi.heartbeat(item.id);
  ElMessage.success('心跳已上报');
  await reload();
}

async function quickAction(item: DeviceItem) {
  if (item.kind === 'SENSOR') {
    openRecord(item);
    return;
  }

  if (item.kind === 'LOCK') {
    await sendLock(item, item.lockMode === 'LOCKED' ? 'UNLOCKED' : 'LOCKED');
    return;
  }

  if (item.kind === 'CLIMATE') {
    await sendClimate(item);
    return;
  }

  await sendPower(item, item.powerMode === 'ON' ? 'OFF' : 'ON');
}

function primaryActionLabel(item: DeviceItem) {
  if (item.kind === 'SENSOR') {
    return '录入数据';
  }
  if (item.kind === 'LOCK') {
    return item.lockMode === 'LOCKED' ? '解锁' : '上锁';
  }
  if (item.kind === 'CLIMATE') {
    return '调温';
  }
  return item.powerMode === 'ON' ? '关闭' : '开启';
}

async function runBatch(action: 'TURN_ON' | 'TURN_OFF' | 'HEARTBEAT' | 'LOCK' | 'UNLOCK') {
  await deviceApi.batchControl({
    deviceIds: selectedIds.value,
    action,
  });
  ElMessage.success('批量操作已完成');
  await reload();
}

async function dropDevice(item: DeviceItem) {
  await askDelete(item.title);
  await deviceApi.remove(item.id);
  ElMessage.success('设备已删除');
  await reload();
  if (detailVisible.value && currentId.value === item.id) {
    detailVisible.value = false;
    detailData.value = null;
  }
}

onMounted(reload);
</script>

<style scoped>
.ledger-shell {
  display: grid;
  gap: 16px;
}

.ledger-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.head-kicker {
  display: block;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #7b725f;
}

.ledger-head h2 {
  margin: 8px 0 0;
  font-size: 28px;
  color: #26313f;
}

.head-actions {
  display: flex;
  gap: 10px;
}

.ledger-card {
  border: 1px solid #ddd8ce;
  border-radius: 14px;
  box-shadow: none;
}

.query-grid {
  display: grid;
  grid-template-columns: 1.4fr repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.batch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0 16px;
  color: #5f6771;
}

.batch-actions,
.op-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.name-cell {
  display: grid;
  gap: 4px;
}

.name-cell strong {
  color: #26313f;
}

.name-cell span {
  font-family: 'SFMono-Regular', 'Menlo', monospace;
  color: #7a7f85;
  font-size: 12px;
}

.detail-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.detail-top h3 {
  margin: 8px 0 0;
  color: #26313f;
}

.detail-top p {
  margin: 8px 0 0;
  color: #6f757b;
}

.detail-block {
  margin-top: 24px;
  padding-top: 18px;
  border-top: 1px solid #ece7dd;
}

.detail-kv {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px dashed #ece7dd;
}

.detail-kv span {
  color: #6f757b;
}

.detail-kv strong {
  color: #26313f;
}

.detail-head h4 {
  margin: 0 0 12px;
  color: #26313f;
}

.quick-ops {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.timeline-list {
  display: grid;
  gap: 10px;
}

.timeline-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 0;
  border-bottom: 1px dashed #ece7dd;
}

.timeline-row strong {
  color: #26313f;
}

.timeline-row p {
  margin: 6px 0 0;
  color: #6f757b;
}

.timeline-row span {
  white-space: nowrap;
  color: #4e5d70;
}

@media (max-width: 1100px) {
  .query-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .batch-bar,
  .ledger-head {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 700px) {
  .query-grid {
    grid-template-columns: 1fr;
  }
}
</style>
