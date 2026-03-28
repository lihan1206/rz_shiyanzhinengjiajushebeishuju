<template>
  <SystemBoundary>
    <RouterView />
  </SystemBoundary>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router';
import SystemBoundary from './components/SystemBoundary.vue';
</script>
