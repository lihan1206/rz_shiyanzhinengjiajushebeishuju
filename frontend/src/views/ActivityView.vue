<template>
  <el-card shadow="never" class="panel-card">
    <template #header>
      <div class="panel-head">
        <div>
          <span class="panel-kicker">审计留痕</span>
          <h3>最近操作日志</h3>
        </div>
        <el-button text @click="reload">刷新</el-button>
      </div>
    </template>

    <el-table :data="rows">
      <el-table-column label="时间" width="160">
        <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="设备" min-width="160">
        <template #default="{ row }">{{ row.deviceTitle }}</template>
      </el-table-column>
      <el-table-column label="区域" width="120">
        <template #default="{ row }">{{ row.area }}</template>
      </el-table-column>
      <el-table-column label="类型" width="120">
        <template #default="{ row }">{{ kindLabel(row.kind) }}</template>
      </el-table-column>
      <el-table-column label="动作" width="120">
        <template #default="{ row }">{{ row.actionText }}</template>
      </el-table-column>
      <el-table-column label="结果" min-width="220">
        <template #default="{ row }">{{ row.resultText }}</template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { dashboardApi, type ActivityRow } from '../api/hub';

const rows = ref<ActivityRow[]>([]);

function kindLabel(kind: string) {
  const map: Record<string, string> = {
    LIGHT: '智能灯',
    SOCKET: '智能插座',
    SENSOR: '环境传感器',
    LOCK: '智能门锁',
    CLIMATE: '空调控制器',
  };
  return map[kind] ?? kind;
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

async function reload() {
  rows.value = await dashboardApi.activity();
}

onMounted(reload);
</script>

<style scoped>
.panel-card {
  border: 1px solid #ddd8ce;
  border-radius: 14px;
  background: #fffdfa;
}

.panel-head {
  display: flex;
  align-items: flex-start;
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

.panel-head h3 {
  margin: 8px 0 0;
  color: #26313f;
}
</style>
