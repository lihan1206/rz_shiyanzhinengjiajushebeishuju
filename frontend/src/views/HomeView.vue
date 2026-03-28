<template>
  <div class="ops-shell">
    <el-skeleton :loading="loading" animated :rows="8">
      <template #default>
        <section class="headline-strip">
          <div class="strip-title">
            <span class="eyebrow">后台运营总览</span>
            <h2>今日运行态势</h2>
          </div>
          <div class="strip-metrics">
            <article class="metric-cell">
              <span>设备总数</span>
              <strong>{{ panel?.metrics.total ?? 0 }}</strong>
            </article>
            <article class="metric-cell">
              <span>在线设备</span>
              <strong>{{ panel?.metrics.onlineCount ?? 0 }}</strong>
            </article>
            <article class="metric-cell">
              <span>离线设备</span>
              <strong class="warn">{{ panel?.metrics.offlineCount ?? 0 }}</strong>
            </article>
            <article class="metric-cell">
              <span>低电量</span>
              <strong class="danger">{{ panel?.metrics.lowBatteryCount ?? 0 }}</strong>
            </article>
          </div>
        </section>

        <section class="main-grid">
          <el-card class="panel-card section-card" shadow="never">
            <template #header>
              <div class="section-head">
                <div>
                  <span class="section-kicker">重点巡检</span>
                  <h3>异常与告警</h3>
                </div>
                <el-button text @click="reload">刷新</el-button>
              </div>
            </template>
            <div class="alert-list">
              <article v-for="item in panel?.alerts ?? []" :key="item.id" class="alert-row" :data-level="item.level">
                <div>
                  <h4>{{ item.title }}</h4>
                  <p>{{ item.detail }}</p>
                </div>
                <span>{{ item.level === 'danger' ? '高优先' : '待处理' }}</span>
              </article>
              <el-empty v-if="!panel?.alerts.length" description="当前没有需要处理的异常" />
            </div>
          </el-card>

          <el-card class="panel-card section-card" shadow="never">
            <template #header>
              <div class="section-head">
                <div>
                  <span class="section-kicker">区域负载</span>
                  <h3>房间设备分布</h3>
                </div>
                <span class="small-meta">按归属区域统计</span>
              </div>
            </template>
            <v-chart class="mini-chart" :option="areaChart" autoresize />
          </el-card>
        </section>

        <section class="secondary-grid">
          <el-card class="panel-card section-card" shadow="never">
            <template #header>
              <div class="section-head">
                <div>
                  <span class="section-kicker">设备结构</span>
                  <h3>设备类型占比</h3>
                </div>
              </div>
            </template>
            <v-chart class="type-chart" :option="kindChart" autoresize />
          </el-card>

          <el-card class="panel-card section-card" shadow="never">
            <template #header>
              <div class="section-head">
                <div>
                  <span class="section-kicker">环境采集</span>
                  <h3>温湿度趋势</h3>
                </div>
              </div>
            </template>
            <v-chart class="trend-chart" :option="trendChart" autoresize />
          </el-card>
        </section>

        <section class="dual-grid">
          <el-card class="panel-card section-card" shadow="never">
            <template #header>
              <div class="section-head">
                <div>
                  <span class="section-kicker">最新上报</span>
                  <h3>传感数据快照</h3>
                </div>
              </div>
            </template>
            <div class="record-table">
              <article v-for="item in panel?.latestRecords ?? []" :key="item.id" class="record-row">
                <div>
                  <h4>{{ item.deviceTitle }}</h4>
                  <p>{{ formatTime(item.capturedAt) }}</p>
                </div>
                <div class="record-values">
                  <span>{{ item.currentTemp ?? '--' }}℃</span>
                  <span>{{ item.currentHumidity ?? '--' }}%</span>
                </div>
              </article>
            </div>
          </el-card>

          <el-card class="panel-card section-card" shadow="never">
            <template #header>
              <div class="section-head">
                <div>
                  <span class="section-kicker">操作留痕</span>
                  <h3>最近控制记录</h3>
                </div>
              </div>
            </template>
            <div class="action-list">
              <article v-for="item in panel?.recentActions ?? []" :key="item.id" class="action-row">
                <div>
                  <h4>{{ item.deviceTitle }}</h4>
                  <p>{{ item.actionText }} · {{ item.resultText }}</p>
                </div>
                <span>{{ formatTime(item.createdAt) }}</span>
              </article>
            </div>
          </el-card>
        </section>
      </template>
    </el-skeleton>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import VChart from 'vue-echarts';
import { dashboardApi, type DashboardPayload } from '../api/hub';

const loading = ref(true);
const panel = ref<DashboardPayload | null>(null);

const areaChart = computed(() => ({
  grid: {
    left: 8,
    right: 8,
    top: 10,
    bottom: 0,
    containLabel: true,
  },
  xAxis: {
    type: 'value',
    splitLine: {
      lineStyle: {
        color: '#e8ecef',
      },
    },
  },
  yAxis: {
    type: 'category',
    data: panel.value?.areaStats.map((item) => item.area) ?? [],
    axisTick: { show: false },
  },
  series: [
    {
      type: 'bar',
      data: panel.value?.areaStats.map((item) => item.total) ?? [],
      barWidth: 16,
      itemStyle: {
        color: '#505f79',
        borderRadius: [0, 6, 6, 0],
      },
    },
  ],
}));

const kindChart = computed(() => ({
  tooltip: {
    trigger: 'axis',
  },
  grid: {
    left: 8,
    right: 8,
    top: 16,
    bottom: 0,
    containLabel: true,
  },
  xAxis: {
    type: 'category',
    data: (panel.value?.kindStats ?? []).map((item) => kindLabel(item.kind)),
    axisTick: { show: false },
  },
  yAxis: {
    type: 'value',
    splitLine: {
      lineStyle: {
        color: '#eceff3',
      },
    },
  },
  series: [
    {
      type: 'bar',
      data: (panel.value?.kindStats ?? []).map((item) => item.count),
      barWidth: 26,
      itemStyle: {
        color: '#8b6f47',
        borderRadius: [6, 6, 0, 0],
      },
    },
  ],
}));

const trendChart = computed(() => ({
  tooltip: {
    trigger: 'axis',
  },
  legend: {
    top: 0,
    textStyle: { color: '#566273' },
  },
  grid: {
    left: 20,
    right: 20,
    top: 40,
    bottom: 12,
    containLabel: true,
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: panel.value?.trendRows.map((item) => formatHour(item.capturedAt)) ?? [],
  },
  yAxis: [
    { type: 'value', name: '温度' },
    { type: 'value', name: '湿度' },
  ],
  series: [
    {
      name: '温度',
      type: 'line',
      smooth: true,
      data: panel.value?.trendRows.map((item) => item.currentTemp ?? null) ?? [],
      lineStyle: { color: '#39495f', width: 2 },
      itemStyle: { color: '#39495f' },
    },
    {
      name: '湿度',
      type: 'line',
      smooth: true,
      yAxisIndex: 1,
      data: panel.value?.trendRows.map((item) => item.currentHumidity ?? null) ?? [],
      lineStyle: { color: '#9f7d4c', width: 2 },
      itemStyle: { color: '#9f7d4c' },
    },
  ],
}));

function kindLabel(kind: string) {
  const map: Record<string, string> = {
    LIGHT: '智能灯',
    SOCKET: '插座',
    SENSOR: '传感器',
    LOCK: '门锁',
    CLIMATE: '空调',
  };
  return map[kind] ?? kind;
}

function formatHour(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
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
  loading.value = true;
  try {
    panel.value = await dashboardApi.summary();
  } finally {
    loading.value = false;
  }
}

onMounted(reload);
</script>

<style scoped>
.ops-shell {
  display: grid;
  gap: 16px;
}

.headline-strip {
  display: grid;
  grid-template-columns: 220px 1fr;
  background: #f8f6f1;
  border: 1px solid #ded8cc;
  border-radius: 14px;
  overflow: hidden;
}

.strip-title {
  padding: 22px 24px;
  border-right: 1px solid #dfd8ca;
  background: #efe8dd;
}

.eyebrow,
.section-kicker {
  display: block;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #7a705f;
}

.strip-title h2,
.section-head h3 {
  margin: 8px 0 0;
  font-size: 24px;
  color: #26313f;
}

.strip-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.metric-cell {
  padding: 18px 20px;
  border-right: 1px solid #e3ddd1;
}

.metric-cell:last-child {
  border-right: none;
}

.metric-cell span {
  color: #7b7f83;
}

.metric-cell strong {
  display: block;
  margin-top: 10px;
  font-size: 34px;
  font-family: 'SFMono-Regular', 'Menlo', monospace;
  color: #273544;
}

.metric-cell .warn {
  color: #9a7444;
}

.metric-cell .danger {
  color: #a2483a;
}

.main-grid,
.secondary-grid,
.dual-grid {
  display: grid;
  gap: 16px;
}

.main-grid {
  grid-template-columns: 1.2fr 1fr;
}

.secondary-grid {
  grid-template-columns: 0.9fr 1.1fr;
}

.dual-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.panel-card {
  border: 1px solid #ddd8ce;
  border-radius: 14px;
  box-shadow: none;
  background: #fffdfa;
}

.section-card :deep(.el-card__header) {
  padding: 18px 18px 14px;
  border-bottom: 1px solid #ebe5dc;
}

.section-card :deep(.el-card__body) {
  padding: 16px 18px 18px;
}

.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.small-meta {
  color: #7b7f83;
  font-size: 13px;
}

.alert-list,
.action-list,
.record-table {
  display: grid;
  gap: 10px;
}

.alert-row,
.action-row,
.record-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px dashed #e4ded3;
}

.alert-row:last-child,
.action-row:last-child,
.record-row:last-child {
  border-bottom: none;
}

.alert-row h4,
.action-row h4,
.record-row h4 {
  margin: 0;
  color: #26313f;
}

.alert-row p,
.action-row p,
.record-row p {
  margin: 6px 0 0;
  color: #6e7479;
}

.alert-row span,
.action-row span {
  white-space: nowrap;
  color: #7a705f;
}

.alert-row[data-level='danger'] h4 {
  color: #933d31;
}

.alert-row[data-level='warning'] h4 {
  color: #8a6a3b;
}

.mini-chart,
.type-chart,
.trend-chart {
  height: 280px;
}

.record-values {
  display: flex;
  gap: 18px;
  font-family: 'SFMono-Regular', 'Menlo', monospace;
  color: #39495f;
}

@media (max-width: 1200px) {
  .main-grid,
  .secondary-grid,
  .dual-grid,
  .headline-strip {
    grid-template-columns: 1fr;
  }

  .strip-title {
    border-right: none;
    border-bottom: 1px solid #dfd8ca;
  }
}

@media (max-width: 900px) {
  .strip-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .metric-cell:nth-child(2) {
    border-right: none;
  }
}
</style>
