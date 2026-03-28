<template>
  <div v-if="crashed" class="boundary-shell">
    <el-result icon="error" title="页面暂时无法继续显示" sub-title="请刷新页面，系统会重新加载当前内容。">
      <template #extra>
        <el-button type="primary" round @click="reloadPage">重新加载</el-button>
      </template>
    </el-result>
  </div>
  <slot v-else />
</template>

<script setup lang="ts">
import { ref, onErrorCaptured } from 'vue';

const crashed = ref(false);

function reloadPage() {
  location.reload();
}

onErrorCaptured(() => {
  crashed.value = true;
  return false;
});
</script>

<style scoped>
.boundary-shell {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: linear-gradient(180deg, #eef6ff 0%, #f7fbff 48%, #eef2f8 100%);
}
</style>
