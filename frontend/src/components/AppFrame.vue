<template>
  <div class="frame-shell">
    <aside class="side-rail">
      <div class="brand-box">
        <span class="brand-mark">SY</span>
        <div>
          <h1>势炎智能家居设备数据汇聚与远程控制平台</h1>
          <p>设备运营后台</p>
        </div>
      </div>

      <div class="user-box">
        <span class="user-label">当前账号</span>
        <strong>{{ session.profile?.name }}</strong>
        <p>{{ session.profile?.account }}</p>
      </div>

      <el-menu :default-active="route.path" class="rail-menu" router>
        <div class="menu-group">运行监控</div>
        <el-menu-item index="/dashboard">运营总览</el-menu-item>
        <el-menu-item index="/alerts">告警中心</el-menu-item>
        <el-menu-item index="/telemetry">环境监测</el-menu-item>
        <div class="menu-group">资产与审计</div>
        <el-menu-item index="/devices">设备台账</el-menu-item>
        <el-menu-item index="/areas">分区视图</el-menu-item>
        <el-menu-item index="/activity">操作日志</el-menu-item>
        <div class="menu-group">系统配置</div>
        <el-menu-item index="/users">用户管理</el-menu-item>
        <el-menu-item index="/rules">联动规则</el-menu-item>
      </el-menu>

      <div class="rail-foot">
        <el-button class="quit-btn" @click="quit">退出登录</el-button>
      </div>
    </aside>

    <div class="page-wrap">
      <header class="top-bar">
        <div>
          <span class="page-kicker">后台管理</span>
          <h2>{{ pageTitle }}</h2>
        </div>
      </header>
      <main class="page-body">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute, RouterView } from 'vue-router';
import { useSessionStore } from '../stores/session';

const router = useRouter();
const route = useRoute();
const session = useSessionStore();

const pageMap: Record<string, string> = {
  '/dashboard': '运营总览',
  '/alerts': '告警中心',
  '/telemetry': '环境监测',
  '/devices': '设备台账',
  '/areas': '分区视图',
  '/activity': '操作日志',
  '/users': '用户管理',
  '/rules': '联动规则',
};

const pageTitle = computed(() => pageMap[route.path] ?? '后台管理');

function quit() {
  session.signOut();
  router.push('/login');
}
</script>

<style scoped>
.frame-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 280px 1fr;
  background: #eeece6;
}

.side-rail {
  display: flex;
  flex-direction: column;
  padding: 18px;
  background: #212833;
  color: #eef2f7;
}

.brand-box {
  display: grid;
  grid-template-columns: 44px 1fr;
  gap: 14px;
  padding: 18px 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.03);
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  font-family: 'SFMono-Regular', 'Menlo', monospace;
  background: #b48a53;
  color: #1c232d;
}

.brand-box h1 {
  margin: 0;
  font-size: 18px;
  line-height: 1.5;
}

.brand-box p,
.user-box p {
  margin: 6px 0 0;
  color: #aab4c2;
}

.user-box {
  margin-top: 16px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.user-label,
.page-kicker {
  display: block;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #938971;
}

.user-box strong {
  display: block;
  margin-top: 8px;
  font-size: 18px;
}

.rail-menu {
  margin-top: 18px;
  border: none;
  background: transparent;
}

.menu-group {
  margin: 16px 10px 8px;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #8f99a7;
}

.rail-menu :deep(.el-menu-item) {
  color: #d9e1ea;
  border-radius: 0;
}

.rail-menu :deep(.el-menu-item.is-active) {
  background: #303947;
  color: #fff;
}

.rail-foot {
  margin-top: auto;
}

.quit-btn {
  width: 100%;
}

.page-wrap {
  min-width: 0;
}

.top-bar {
  padding: 24px 26px 0;
}

.top-bar h2 {
  margin: 8px 0 0;
  font-size: 30px;
  color: #26313f;
}

.page-body {
  padding: 20px 26px 28px;
}

@media (max-width: 960px) {
  .frame-shell {
    grid-template-columns: 1fr;
  }
}
</style>
