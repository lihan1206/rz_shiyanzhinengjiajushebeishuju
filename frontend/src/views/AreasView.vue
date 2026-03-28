<template>
  <div class="area-shell">
    <el-card v-for="item in rows" :key="item.area" shadow="never" class="panel-card">
      <template #header>
        <div class="area-head">
          <div>
            <span class="panel-kicker">分区档案</span>
            <h3>{{ item.area }}</h3>
          </div>
          <div class="area-stats">
            <span>总数 {{ item.total }}</span>
            <span>在线 {{ item.onlineCount }}</span>
            <span>运行 {{ item.openCount }}</span>
          </div>
        </div>
      </template>

      <div class="device-grid">
        <article v-for="device in item.devices" :key="device.id" class="device-card">
          <h4>{{ device.title }}</h4>
          <p>{{ kindLabel(device.kind) }}</p>
          <div class="device-meta">
            <el-tag :type="device.online ? 'success' : 'info'" effect="plain">{{ device.online ? '在线' : '离线' }}</el-tag>
            <span>电量 {{ device.batteryPct ?? '--' }}%</span>
          </div>
        </article>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { dashboardApi, type AreaBoardRow } from '../api/hub';

const rows = ref<AreaBoardRow[]>([]);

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

async function reload() {
  rows.value = await dashboardApi.areas();
}

onMounted(reload);
</script>

<style scoped>
.area-shell {
  display: grid;
  gap: 16px;
}

.panel-card {
  border: 1px solid #ddd8ce;
  border-radius: 14px;
  background: #fffdfa;
}

.area-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.panel-kicker {
  display: block;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #7b725f;
}

.area-head h3 {
  margin: 8px 0 0;
  color: #26313f;
}

.area-stats {
  display: flex;
  gap: 16px;
  color: #6d757d;
}

.device-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.device-card {
  padding: 14px;
  border: 1px solid #ece5db;
  background: #f8f5ee;
}

.device-card h4 {
  margin: 0;
  color: #26313f;
}

.device-card p {
  margin: 8px 0 0;
  color: #6d757d;
}

.device-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 12px;
  color: #4a5666;
}

@media (max-width: 1100px) {
  .device-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .area-head {
    flex-direction: column;
  }
}

@media (max-width: 700px) {
  .device-grid {
    grid-template-columns: 1fr;
  }
}
</style>
