<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useWorkbenchStore } from '../stores/workbench';
import { ui, openRelogin, openRisk, openLiveScreen } from '../services/ui';
import Icon from '../components/Icon.vue';
import SwitchToggle from '../components/SwitchToggle.vue';

const store = useWorkbenchStore();
const route = useRoute();
const router = useRouter();

type FilterKey = 'all' | 'normal' | 'running' | 'cooldown' | 'offline' | 'abnormal';
const filter = ref<FilterKey>('all');
const keyword = ref('');

watch(
  () => route.query.filter,
  (q) => {
    if (route.path !== '/accounts') return;
    if (q === 'abnormal') filter.value = 'abnormal';
    else if (q === 'cooldown' || q === 'offline') filter.value = q;
    else filter.value = 'all';
  },
  { immediate: true }
);

const chips = computed(() => {
  const base: Array<{ key: FilterKey; label: string; color?: string; bg?: string }> = [
    { key: 'all', label: `全部 ${store.accounts.length}` },
    { key: 'normal', label: `正常 ${store.normalCount}` },
    { key: 'running', label: `执行中 ${store.runningCount}` },
    { key: 'cooldown', label: `冷却 ${store.cooldownCount}`, color: filter.value === 'cooldown' ? '' : '#EA580C', bg: filter.value === 'cooldown' ? '' : '#FFF4EB' },
    { key: 'offline', label: `掉线 ${store.offlineCount}`, color: filter.value === 'offline' ? '' : '#DC2626', bg: filter.value === 'offline' ? '' : '#FEF2F2' }
  ];
  if (filter.value === 'abnormal') base.push({ key: 'abnormal', label: `异常汇总 ${store.offlineCount + store.cooldownCount}` });
  return base;
});

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  return store.accounts.filter((a) => {
    const matchKw = !kw || a.nickname.toLowerCase().includes(kw) || a.xianyuId.toLowerCase().includes(kw) || a.dev.toLowerCase().includes(kw);
    if (!matchKw) return false;
    switch (filter.value) {
      case 'normal': return a.status !== 'offline' && a.status !== 'cooldown';
      case 'running': return a.status === 'running';
      case 'cooldown': return a.status === 'cooldown';
      case 'offline': return a.status === 'offline';
      case 'abnormal': return a.status === 'offline' || a.status === 'cooldown';
      default: return true;
    }
  });
});
</script>

<template>
  <div class="page">
    <div class="top-panel">
      <div class="safe-top title-row">
        <h1>账号状态管理</h1>
        <button class="btn btn-d btn-sm" @click="ui.addAccountOpen = true"><Icon name="plus" :size="14" /> 添加账号</button>
      </div>
      <div class="search-row">
        <div class="search-box">
          <Icon name="search" :size="15" />
          <input v-model="keyword" placeholder="搜索昵称 / 闲鱼号 / 设备编号" aria-label="搜索账号" />
          <button v-if="keyword" @click="keyword = ''" aria-label="清空"><Icon name="close" :size="13" /></button>
        </div>
        <button class="filter-icon" aria-label="风控筛选" @click="filter = filter === 'abnormal' ? 'all' : 'abnormal'">
          <Icon name="filter" :size="17" />
        </button>
      </div>
      <div class="chip-row h-scroll">
        <button
          v-for="c in chips"
          :key="c.key"
          type="button"
          class="chip"
          :class="{ 'chip-act': filter === c.key }"
          :style="filter !== c.key && c.color ? { color: c.color, background: c.bg } : undefined"
          @click="filter = c.key"
        >
          {{ c.label }}
        </button>
      </div>
    </div>

    <div class="ip-banner">
      <span class="ip-l"><Icon name="shield" :size="14" /> 一机一号一 IP 防护中</span>
      <span class="num">环境正常率 {{ store.onlineRate }}%</span>
    </div>

    <div class="list-wrap">
      <div v-if="!filtered.length" class="empty card">
        <div>没有符合条件的账号</div>
        <button class="btn btn-sm btn-y" style="margin-top: 10px" @click="keyword = ''; filter = 'all'">清除筛选条件</button>
      </div>

      <article v-for="a in filtered" :key="a.id" class="card acc-card" :class="{ offline: a.status === 'offline', cool: a.status === 'cooldown' }">
        <div class="acc-top">
          <div class="avatar-wrap">
            <div class="avatar" :style="{ background: a.bg, color: a.col }">{{ a.ch }}</div>
            <span class="st-dot" :class="a.status"></span>
          </div>
          <div class="acc-name-box">
            <div class="name-line">
              <b>{{ a.nickname }}</b>
              <span class="tag">{{ a.tag }}</span>
            </div>
            <div class="dev-line">{{ a.dev }} · {{ a.ip }}</div>
          </div>
          <div class="sw-box">
            <SwitchToggle :value="a.autoTask" @toggle="store.toggleAccountAuto(a.id)" />
            <small>自动养号</small>
          </div>
        </div>

        <div class="metrics">
          <div><small>活跃分</small><b class="num" :style="{ color: a.score >= 85 ? '#16A34A' : a.score < 70 ? '#EA580C' : '#1E293B' }">{{ a.score }}</b></div>
          <div><small>今日任务</small><b class="num">{{ a.taskDone }}/{{ a.taskTotal }}</b></div>
          <div><small>在售宝贝</small><b class="num">{{ store.productCountOfAccount(a.id) }} 件</b></div>
        </div>

        <div class="acc-ft">
          <div class="ft-left">
            <span :class="['badge', store.accountStatusBadge(a).cls]"><span class="dot"></span>{{ store.accountStatusBadge(a).text }}</span>
          </div>
          <div class="ft-actions">
            <button v-if="a.status === 'offline'" class="btn btn-xs btn-y" @click="openRelogin(a.id)"><Icon name="qr" :size="11" /> 扫码重登</button>
            <button v-else-if="a.status === 'cooldown'" class="link-btn" style="color: #EA580C" @click="openRisk(a.id)">风控详情 ›</button>
            <button v-else-if="a.status === 'running'" class="link-btn" style="color: #2563EB" @click="openLiveScreen(a.id)">实时画面 ›</button>
            <button v-else class="link-btn" style="color: #17191E" @click="router.push({ path: '/products', query: { accountId: String(a.id) } })">商品上下架 ›</button>
          </div>
        </div>
        <div class="note-line">{{ a.note }}</div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.top-panel { background: #fff; padding-bottom: 12px; border-bottom: 1px solid #ECEEF3; }
.title-row { display: flex; align-items: center; justify-content: space-between; padding-left: 16px; padding-right: 16px; }
.title-row h1 { font-size: 21px; font-weight: 800; }
.search-row { margin: 12px 16px 0; display: flex; gap: 8px; }
.search-box { flex: 1; }
.filter-icon { width: 36px; height: 36px; background: #F4F6FA; border-radius: 10px; display: flex; align-items: center; justify-content: center; color: #555D6E; }
.chip-row { padding: 11px 16px 0; }
.ip-banner { margin: 10px 14px 0; background: linear-gradient(90deg, #FFF8D6, #FFFBEB); border: 1px solid #FDE68A; border-radius: 10px; padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: #78350F; }
.ip-l { display: flex; align-items: center; gap: 5px; font-weight: 700; }
.list-wrap { padding: 10px 14px 0; display: flex; flex-direction: column; gap: 10px; }
.empty { text-align: center; padding: 34px 20px; color: var(--muted); font-size: 13px; }
.acc-card { padding: 11px 12px; }
.acc-card.offline { border-color: #FCA5A5; }
.acc-card.cool { border-color: #FED7AA; }
.acc-top { display: flex; align-items: center; gap: 10px; }
.avatar-wrap { position: relative; }
.avatar { width: 38px; height: 38px; border-radius: 11px; font-weight: 800; font-size: 16px; display: flex; align-items: center; justify-content: center; }
.st-dot { position: absolute; bottom: -2px; right: -2px; width: 11px; height: 11px; border-radius: 50%; background: #22C55E; border: 2px solid #fff; }
.st-dot.running { background: #3B82F6; }
.st-dot.cooldown { background: #F59E0B; }
.st-dot.offline { background: #EF4444; }
.st-dot.queued { background: #94A3B8; }
.acc-name-box { flex: 1; min-width: 0; }
.name-line { display: flex; align-items: center; gap: 6px; }
.name-line b { font-size: 14.5px; }
.tag { font-size: 10px; background: #FFF8D6; color: #8A6A00; padding: 1px 6px; border-radius: 5px; font-weight: 600; }
.dev-line { font-size: 11px; color: var(--muted); margin-top: 3px; }
.sw-box { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; }
.sw-box small { font-size: 9.5px; color: var(--muted); }
.metrics { display: flex; background: #F8FAFC; border-radius: 9px; padding: 6px 0; margin-top: 9px; text-align: center; }
.metrics > div { flex: 1; border-right: 1px solid #EAEEF5; }
.metrics > div:last-child { border-right: none; }
.metrics small { font-size: 10px; color: var(--muted); display: block; }
.metrics b { font-size: 13px; font-weight: 800; margin-top: 2px; display: block; }
.acc-ft { display: flex; align-items: center; justify-content: space-between; margin-top: 9px; }
.link-btn { font-size: 11.5px; font-weight: 700; }
.note-line { font-size: 10.5px; color: var(--muted); margin-top: 6px; }
</style>
