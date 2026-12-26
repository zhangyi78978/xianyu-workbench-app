<script setup lang="ts">
import { ref, watch } from 'vue';
import { useWorkbenchStore } from '../stores/workbench';
import Icon from './Icon.vue';

const store = useWorkbenchStore();
const visible = ref(false);
let timer: ReturnType<typeof setTimeout> | null = null;

watch(
  () => store.toast?.id,
  (id) => {
    if (!id) return;
    visible.value = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => (visible.value = false), 2500);
  }
);
</script>

<template>
  <Transition name="fade">
    <div v-if="visible && store.toast" class="toast-pill" :class="store.toast.type || 'info'" role="status">
      <Icon
        :name="store.toast.type === 'success' ? 'check' : store.toast.type === 'error' || store.toast.type === 'warn' ? 'alert' : 'bell'"
        :size="16"
      />
      <span>{{ store.toast.text }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.toast-pill {
  position: fixed;
  bottom: calc(env(safe-area-inset-bottom, 0px) + 94px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 500;
  width: max-content;
  max-width: min(90vw, 390px);
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 10px 16px;
  border-radius: 99px;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.35;
  color: #fff;
  background: rgba(23, 25, 30, .94);
  box-shadow: 0 8px 24px rgba(0, 0, 0, .24);
  backdrop-filter: blur(8px);
}
.toast-pill span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.toast-pill.success { background: rgba(21, 128, 61, .96); }
.toast-pill.warn { background: rgba(217, 119, 6, .96); }
.toast-pill.error { background: rgba(220, 38, 38, .96); }
</style>
