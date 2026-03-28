<template>
  <div class="page-grid">
    <section class="stat-row">
      <article class="stat-card">
        <span>告警总数</span>
        <strong>{{ data?.stats.total ?? 0 }}</strong>
      </article>
      <article class="stat-card">
        <span>离线告警</span>
        <strong>{{ data?.stats.offlineCount ?? 0 }}</strong>
      </article>
      <article class="stat-card">
        <span>低电量告警</span>
        <strong>{{ data?.stats.lowBatteryCount ?? 0 }}</strong>
      </article>
    </section>

    <el-card shadow="never" class="panel-card">
      <template #header>
        <div class="panel-head">
          <div>
            <span class="panel-kicker">告警列表</span>
            <h3>当前需要处理的异常</h3>
          </div>
          <el-button text @click="reload">刷新</el-button>
        </div>
      </template>

      <div class="alert-list">
        <article v-for="item in data?.rows ?? []" :key="item.id" class="alert-row" :data-level="item.level">
          <div>
            <h4>{{ item.title }}</h4>
            <p>{{ item.area }} · {{ item.reason }}</p>
          </div>
          <div class="alert-meta">
            <strong>{{ item.detail }}</strong>
            <span>{{ item.level === 'danger' ? '高优先' : '待巡检' }}</span>
          </div>
        </article>
        <el-empty v-if="!data?.rows.length" description="当前没有告警" />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { dashboardApi, type AlertCenterPayload } from '../api/hub';

const data = ref<AlertCenterPayload | null>(null);

async function reload() {
  data.value = await dashboardApi.alerts();
}

onMounted(reload);
</script>

<style scoped>
.page-grid {
  display: grid;
  gap: 16px;
}

.stat-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.stat-card,
.panel-card {
  border: 1px solid #ddd8ce;
  border-radius: 14px;
  background: #fffdfa;
}

.stat-card {
  padding: 18px 20px;
}

.stat-card span {
  color: #757b81;
}

.stat-card strong {
  display: block;
  margin-top: 10px;
  font-size: 30px;
  color: #26313f;
}

.panel-card :deep(.el-card__header) {
  border-bottom: 1px solid #ece5db;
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

.alert-list {
  display: grid;
  gap: 12px;
}

.alert-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px dashed #e6dfd4;
}

.alert-row:last-child {
  border-bottom: none;
}

.alert-row h4 {
  margin: 0;
  color: #26313f;
}

.alert-row p {
  margin: 6px 0 0;
  color: #6d757d;
}

.alert-meta {
  text-align: right;
}

.alert-meta strong,
.alert-meta span {
  display: block;
}

.alert-meta strong {
  color: #424c59;
}

.alert-meta span {
  margin-top: 6px;
  color: #8c6d3f;
}

.alert-row[data-level='danger'] h4 {
  color: #9a4033;
}

@media (max-width: 900px) {
  .stat-row {
    grid-template-columns: 1fr;
  }

  .alert-row {
    flex-direction: column;
  }
}
</style>
