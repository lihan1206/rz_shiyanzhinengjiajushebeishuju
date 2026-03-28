<template>
  <div class="page-grid">
    <section class="metric-strip">
      <article class="metric-card">
        <span>环境设备</span>
        <strong>{{ data?.metrics.envCount ?? 0 }}</strong>
      </article>
      <article class="metric-card">
        <span>平均温度</span>
        <strong>{{ data?.metrics.avgTemp ?? 0 }}℃</strong>
      </article>
      <article class="metric-card">
        <span>平均湿度</span>
        <strong>{{ data?.metrics.avgHumidity ?? 0 }}%</strong>
      </article>
    </section>

    <section class="chart-grid">
      <el-card shadow="never" class="panel-card">
        <template #header>
          <div class="panel-head">
            <div>
              <span class="panel-kicker">趋势图</span>
              <h3>温湿度采样走势</h3>
            </div>
          </div>
        </template>
        <v-chart class="chart-box" :option="chartOption" autoresize />
      </el-card>

      <el-card shadow="never" class="panel-card">
        <template #header>
          <div class="panel-head">
            <div>
              <span class="panel-kicker">采集设备</span>
              <h3>环境节点列表</h3>
            </div>
          </div>
        </template>
        <div class="device-list">
          <article v-for="item in data?.devices ?? []" :key="item.id" class="device-row">
            <div>
              <h4>{{ item.title }}</h4>
              <p>{{ item.area }} · {{ item.kind === 'SENSOR' ? '环境传感器' : '空调控制器' }}</p>
            </div>
            <div class="device-meta">
              <strong>{{ item.currentTemp ?? '--' }}℃ / {{ item.currentHumidity ?? '--' }}%</strong>
              <span>{{ formatTime(item.updatedAt) }}</span>
            </div>
          </article>
        </div>
      </el-card>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import VChart from 'vue-echarts';
import { dashboardApi, type TelemetryPayload } from '../api/hub';

const data = ref<TelemetryPayload | null>(null);

const chartOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { top: 0 },
  grid: { left: 20, right: 20, top: 40, bottom: 10, containLabel: true },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: data.value?.records.slice().reverse().map((item) => formatTime(item.capturedAt, true)) ?? [],
  },
  yAxis: [{ type: 'value', name: '温度' }, { type: 'value', name: '湿度' }],
  series: [
    {
      name: '温度',
      type: 'line',
      smooth: true,
      data: data.value?.records.slice().reverse().map((item) => item.currentTemp ?? null) ?? [],
      lineStyle: { color: '#3c4d61', width: 2 },
    },
    {
      name: '湿度',
      type: 'line',
      smooth: true,
      yAxisIndex: 1,
      data: data.value?.records.slice().reverse().map((item) => item.currentHumidity ?? null) ?? [],
      lineStyle: { color: '#9f7c4b', width: 2 },
    },
  ],
}));

function formatTime(value: string, short = false) {
  return new Intl.DateTimeFormat('zh-CN', short
    ? { hour: '2-digit', minute: '2-digit' }
    : { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

async function reload() {
  data.value = await dashboardApi.telemetry();
}

onMounted(reload);
</script>

<style scoped>
.page-grid {
  display: grid;
  gap: 16px;
}

.metric-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.metric-card,
.panel-card {
  border: 1px solid #ddd8ce;
  border-radius: 14px;
  background: #fffdfa;
}

.metric-card {
  padding: 18px 20px;
}

.metric-card span {
  color: #757b81;
}

.metric-card strong {
  display: block;
  margin-top: 10px;
  font-size: 28px;
  color: #26313f;
}

.chart-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 16px;
}

.panel-head h3 {
  margin: 8px 0 0;
  color: #26313f;
}

.panel-kicker {
  display: block;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #7b725f;
}

.chart-box {
  height: 340px;
}

.device-list {
  display: grid;
  gap: 12px;
}

.device-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px dashed #e6dfd4;
}

.device-row:last-child {
  border-bottom: none;
}

.device-row h4 {
  margin: 0;
  color: #26313f;
}

.device-row p {
  margin: 6px 0 0;
  color: #6d757d;
}

.device-meta {
  text-align: right;
}

.device-meta strong,
.device-meta span {
  display: block;
}

.device-meta span {
  margin-top: 6px;
  color: #6d757d;
}

@media (max-width: 1100px) {
  .chart-grid,
  .metric-strip {
    grid-template-columns: 1fr;
  }
}
</style>
