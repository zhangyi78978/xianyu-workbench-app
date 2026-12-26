<script setup lang="ts">
import { useWorkbenchStore } from '../stores/workbench';
import Icon from './Icon.vue';

const store = useWorkbenchStore();
const tabs = [
  { to: '/home', icon: 'home', label: '工作台' },
  { to: '/accounts', icon: 'users', label: '账号' },
  { to: '/products', icon: 'box', label: '商品' },
  { to: '/tasks', icon: 'zap', label: '任务' },
  { to: '/messages', icon: 'msg', label: '消息' }
];
</script>

<template>
  <nav class="tabbar" aria-label="底部导航">
    <RouterLink v-for="t in tabs" :key="t.to" :to="t.to" class="tab-item" active-class="active">
      <div class="tab-ic">
        <Icon :name="t.icon" :size="20" />
        <span v-if="t.to === '/messages' && store.unreadCount > 0" class="dot-red"></span>
        <span v-if="t.to === '/accounts' && store.offlineCount > 0" class="dot-red"></span>
      </div>
      <span class="tab-label">{{ t.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.tabbar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 430px;
  background: rgba(255, 255, 255, .97);
  border-top: 1px solid #ECEEF3;
  backdrop-filter: blur(10px);
  display: flex;
  padding: 7px 4px calc(7px + env(safe-area-inset-bottom, 0px));
  z-index: 80;
}
.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  color: #969DAC;
  padding: 2px 0;
}
.tab-ic {
  width: 32px;
  height: 29px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: background .16s ease;
}
.tab-label { font-size: 11px; font-weight: 500; }
.tab-item.active { color: #17191E; }
.tab-item.active .tab-ic { background: #FFD500; }
.tab-item.active .tab-label { font-weight: 700; }
.dot-red {
  position: absolute;
  top: 2px;
  right: 3px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #EF4444;
  border: 1.5px solid #fff;
}
</style>
