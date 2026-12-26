<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import TabBar from './components/TabBar.vue';
import GlobalModals from './components/GlobalModals.vue';
import ToastHost from './components/ToastHost.vue';
import { openRelogin } from './services/ui';
import { setStatusBarLightText } from './services/native';

const route = useRoute();

watch(
  () => route.path,
  (p) => {
    // 深色顶栏页面使用浅色状态栏文字，其余使用深色文字
    setStatusBarLightText(p === '/tasks');
  },
  { immediate: true }
);

function onOpenRelogin(e: Event) {
  const ce = e as CustomEvent<{ accountId?: number }>;
  openRelogin(ce.detail?.accountId ?? null);
}

onMounted(() => window.addEventListener('xy-open-relogin', onOpenRelogin));
onUnmounted(() => window.removeEventListener('xy-open-relogin', onOpenRelogin));
</script>

<template>
  <div class="app-frame">
    <RouterView v-slot="{ Component }">
      <KeepAlive>
        <component :is="Component" />
      </KeepAlive>
    </RouterView>
    <TabBar />
    <GlobalModals />
    <ToastHost />
  </div>
</template>
