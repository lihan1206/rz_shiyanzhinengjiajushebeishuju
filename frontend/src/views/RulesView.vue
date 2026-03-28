<template>
  <div class="page-grid">
    <section class="head-row">
      <div>
        <span class="panel-kicker">系统配置</span>
        <h2>联动规则</h2>
      </div>
      <el-button type="primary" :disabled="forbidden" @click="openCreate">新增规则</el-button>
    </section>

    <el-result
      v-if="forbidden"
      icon="warning"
      title="当前账号暂时无法访问联动规则"
      sub-title="请使用管理员账号重新登录后再进入此页面。"
    />

    <el-card v-else shadow="never" class="panel-card">
      <el-skeleton :loading="loading" animated :rows="6">
      <el-table :data="rows">
        <el-table-column label="规则名称" min-width="180">
          <template #default="{ row }">{{ row.title }}</template>
        </el-table-column>
        <el-table-column label="触发条件" min-width="180">
          <template #default="{ row }">{{ triggerLabel(row.triggerType, row.threshold) }}</template>
        </el-table-column>
        <el-table-column label="来源设备" min-width="140">
          <template #default="{ row }">{{ row.sourceDeviceTitle }}</template>
        </el-table-column>
        <el-table-column label="执行设备" min-width="140">
          <template #default="{ row }">{{ row.targetDeviceTitle }}</template>
        </el-table-column>
        <el-table-column label="动作" min-width="150">
          <template #default="{ row }">{{ actionLabel(row.actionType, row.actionValue) }}</template>
        </el-table-column>
        <el-table-column label="启用" width="90">
          <template #default="{ row }">{{ row.enabled ? '已启用' : '已停用' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button text @click="openEdit(row)">编辑</el-button>
            <el-button text type="danger" @click="dropRule(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      </el-skeleton>
    </el-card>

    <el-dialog v-model="editorVisible" :title="editorMode === 'create' ? '新增规则' : '编辑规则'" width="560px">
      <el-form label-position="top">
        <el-form-item label="规则名称">
          <el-input v-model="form.title" />
        </el-form-item>
        <el-form-item label="来源设备">
          <el-select v-model="form.sourceDeviceId" clearable placeholder="可留空">
            <el-option v-for="item in devices" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="触发条件">
          <el-select v-model="form.triggerType">
            <el-option label="设备离线" value="DEVICE_OFFLINE" />
            <el-option label="电量偏低" value="LOW_BATTERY" />
            <el-option label="温度偏高" value="TEMP_HIGH" />
            <el-option label="湿度偏高" value="HUMIDITY_HIGH" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="needThreshold" label="阈值">
          <el-input-number v-model="form.threshold" :min="0" :max="100" />
        </el-form-item>
        <el-form-item label="执行设备">
          <el-select v-model="form.targetDeviceId">
            <el-option v-for="item in devices" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="执行动作">
          <el-select v-model="form.actionType">
            <el-option label="开启设备" value="TURN_ON" />
            <el-option label="关闭设备" value="TURN_OFF" />
            <el-option label="门锁上锁" value="LOCK" />
            <el-option label="门锁解锁" value="UNLOCK" />
            <el-option label="设置温度" value="SET_TEMPERATURE" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="form.actionType === 'SET_TEMPERATURE'" label="动作值">
          <el-input-number v-model="form.actionValue" :min="16" :max="32" />
        </el-form-item>
        <el-form-item label="规则状态">
          <el-switch v-model="form.enabled" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editorVisible = false">取消</el-button>
        <el-button type="primary" @click="submitEditor">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { z } from 'zod';
import { deviceApi, ruleApi, type DeviceItem, type RuleRow } from '../api/hub';

const rows = ref<RuleRow[]>([]);
const devices = ref<DeviceItem[]>([]);
const loading = ref(false);
const forbidden = ref(false);
const editorVisible = ref(false);
const editorMode = ref<'create' | 'edit'>('create');
const currentId = ref('');

const form = reactive({
  title: '',
  sourceDeviceId: '' as string | null,
  targetDeviceId: '',
  triggerType: 'DEVICE_OFFLINE' as RuleRow['triggerType'],
  threshold: 30 as number | null,
  actionType: 'TURN_ON' as RuleRow['actionType'],
  actionValue: 23 as number | null,
  enabled: true,
});

const saveRule = z.object({
  title: z.string().min(2, '规则名称至少 2 个字'),
  sourceDeviceId: z.string().nullable().optional(),
  targetDeviceId: z.string().min(1, '请选择执行设备'),
  triggerType: z.enum(['DEVICE_OFFLINE', 'LOW_BATTERY', 'TEMP_HIGH', 'HUMIDITY_HIGH']),
  threshold: z.number().nullable().optional(),
  actionType: z.enum(['TURN_ON', 'TURN_OFF', 'LOCK', 'UNLOCK', 'SET_TEMPERATURE']),
  actionValue: z.number().nullable().optional(),
  enabled: z.boolean(),
});

const needThreshold = computed(() => form.triggerType === 'LOW_BATTERY' || form.triggerType === 'TEMP_HIGH' || form.triggerType === 'HUMIDITY_HIGH');

function resetForm() {
  currentId.value = '';
  form.title = '';
  form.sourceDeviceId = '';
  form.targetDeviceId = '';
  form.triggerType = 'DEVICE_OFFLINE';
  form.threshold = 30;
  form.actionType = 'TURN_ON';
  form.actionValue = 23;
  form.enabled = true;
}

function triggerLabel(type: RuleRow['triggerType'], threshold: number | null) {
  const map = {
    DEVICE_OFFLINE: '设备离线',
    LOW_BATTERY: `电量低于 ${threshold ?? '--'}%`,
    TEMP_HIGH: `温度高于 ${threshold ?? '--'}℃`,
    HUMIDITY_HIGH: `湿度高于 ${threshold ?? '--'}%`,
  };
  return map[type];
}

function actionLabel(type: RuleRow['actionType'], value: number | null) {
  const map = {
    TURN_ON: '开启设备',
    TURN_OFF: '关闭设备',
    LOCK: '门锁上锁',
    UNLOCK: '门锁解锁',
    SET_TEMPERATURE: `设置温度 ${value ?? '--'}℃`,
  };
  return map[type];
}

function openCreate() {
  editorMode.value = 'create';
  resetForm();
  editorVisible.value = true;
}

function openEdit(row: RuleRow) {
  editorMode.value = 'edit';
  currentId.value = row.id;
  form.title = row.title;
  form.sourceDeviceId = row.sourceDeviceId;
  form.targetDeviceId = row.targetDeviceId;
  form.triggerType = row.triggerType;
  form.threshold = row.threshold;
  form.actionType = row.actionType;
  form.actionValue = row.actionValue;
  form.enabled = row.enabled;
  editorVisible.value = true;
}

async function reload() {
  loading.value = true;
  forbidden.value = false;
  try {
    const [ruleRows, deviceRows] = await Promise.all([
      ruleApi.list(),
      deviceApi.list(),
    ]);
    rows.value = ruleRows;
    devices.value = deviceRows;
  } catch (error: any) {
    if (error?.response?.status === 403) {
      forbidden.value = true;
      rows.value = [];
      devices.value = [];
      return;
    }
  } finally {
    loading.value = false;
  }
}

async function submitEditor() {
  const checked = saveRule.safeParse({
    ...form,
    sourceDeviceId: form.sourceDeviceId || null,
    threshold: needThreshold.value ? form.threshold : null,
    actionValue: form.actionType === 'SET_TEMPERATURE' ? form.actionValue : null,
  });

  if (!checked.success) {
    ElMessage.warning(checked.error.issues[0]?.message || '请检查规则信息');
    return;
  }

  if (editorMode.value === 'create') {
    try {
      await ruleApi.create(checked.data);
      ElMessage.success('规则已创建');
    } catch {
      return;
    }
  } else {
    try {
      await ruleApi.update(currentId.value, checked.data);
      ElMessage.success('规则已更新');
    } catch {
      return;
    }
  }

  editorVisible.value = false;
  await reload();
}

async function dropRule(row: RuleRow) {
  await ElMessageBox.confirm(`确定删除规则“${row.title}”吗？`, '删除联动规则', {
    confirmButtonText: '确认删除',
    cancelButtonText: '取消',
    type: 'warning',
  });
  try {
    await ruleApi.remove(row.id);
    ElMessage.success('规则已删除');
  } catch {
    return;
  }
  await reload();
}

onMounted(() => {
  void reload();
});
</script>

<style scoped>
.page-grid {
  display: grid;
  gap: 16px;
}

.head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.panel-kicker {
  display: block;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #7b725f;
}

.head-row h2 {
  margin: 8px 0 0;
  color: #26313f;
}

.panel-card {
  border: 1px solid #ddd8ce;
  border-radius: 14px;
  background: #fffdfa;
}
</style>
