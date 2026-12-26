import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { useWorkbenchStore } from './stores/workbench';
import { initNativeShell } from './services/native';
import './style.css';

async function bootstrap() {
  await initNativeShell();
  const app = createApp(App);
  const pinia = createPinia();
  app.use(pinia);
  const store = useWorkbenchStore(pinia);
  await store.init();
  app.use(router);
  await router.isReady();
  app.mount('#app');
}

bootstrap();
