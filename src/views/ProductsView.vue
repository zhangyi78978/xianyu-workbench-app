<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useWorkbenchStore } from '../stores/workbench';
import { ui, openBatch } from '../services/ui';
import type { ProductStatus } from '../types';
import Icon from '../components/Icon.vue';
import ProductThumb from '../components/ProductThumb.vue';
import SwitchToggle from '../components/SwitchToggle.vue';

const store = useWorkbenchStore();
const route = useRoute();
const router = useRouter();

const accountFilter = ref<number | 'all'>('all');
const statusTab = ref<ProductStatus>('selling');
const keyword = ref('');

if (!ui.selectedProductIds.length) {
  ui.selectedProductIds = store.products.filter((p) => p.status === 'selling').slice(0, 3).map((p) => p.id);
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/products') return;
    const q = route.query;
    if (q.accountId) {
      accountFilter.value = Number(q.accountId);
      statusTab.value = 'selling';
    }
    if (q.action === 'up' || q.action === 'down') {
      const target: ProductStatus = q.action === 'up' ? 'selling' : 'off';
      statusTab.value = q.action === 'up' ? 'off' : 'selling';
      const candidates = store.products.filter((p) => p.status === (target === 'selling' ? 'off' : 'selling')).slice(0, 3).map((p) => p.id);
      if (candidates.length) ui.selectedProductIds = candidates;
      router.replace({ path: '/products' }).then(() => {
        if (ui.selectedProductIds.length) openBatch(target, ui.selectedProductIds);
      });
    }
  },
  { immediate: true }
);

const tabs = computed<Array<{ key: ProductStatus; label: string }>>(() => [
  { key: 'selling', label: `出售中 ${store.onSaleCount}` },
  { key: 'off', label: `已下架 ${store.offCount}` },
  { key: 'draft', label: `草稿箱 ${store.draftCount}` }
]);

const accountChips = computed(() => {
  const withProducts = new Set(store.products.map((p) => p.accountId));
  return store.accounts.filter((a) => withProducts.has(a.id)).slice(0, 12);
});

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  return store.products.filter((p) => {
    if (accountFilter.value !== 'all' && p.accountId !== accountFilter.value) return false;
    if (p.status !== statusTab.value) return false;
    if (kw && !p.title.toLowerCase().includes(kw)) return false;
    return true;
  });
});

const selectedCount = computed(() => ui.selectedProductIds.length);

function toggleSelect(id: number) {
  if (ui.selectedProductIds.includes(id)) {
    ui.selectedProductIds = ui.selectedProductIds.filter((x) => x !== id);
  } else {
    ui.selectedProductIds.push(id);
  }
}

function selectAllFiltered() {
  const ids = filtered.value.map((p) => p.id);
  const allIn = ids.every((id) => ui.selectedProductIds.includes(id));
  if (allIn) {
    ui.selectedProductIds = ui.selectedProductIds.filter((id) => !ids.includes(id));
  } else {
    ui.selectedProductIds = Array.from(new Set([...ui.selectedProductIds, ...ids]));
  }
}

function statusLabel(p: { status: ProductStatus; operating?: boolean }) {
  if (p.operating) return '执行中';
  return p.status === 'selling' ? '出售中' : p.status === 'off' ? '已下架' : '草稿';
}
</script>

<template>
  <div class="page">
    <div class="top-panel">
      <div class="safe-top title-row">
        <h1>商品上下架</h1>
        <button class="btn btn-y btn-sm" @click="ui.addProductOpen = true"><Icon name="plus" :size="14" /> 发布宝贝</button>
      </div>
      <div class="h-scroll acc-chips">
        <button class="chip" :class="{ 'chip-act': accountFilter === 'all' }" @click="accountFilter = 'all'">全部账号</button>
        <button
          v-for="a in accountChips"
          :key="a.id"
          type="button"
          class="chip"
          :class="{ 'chip-act': accountFilter === a.id }"
          @click="accountFilter = accountFilter === a.id ? 'all' : a.id"
        >
          {{ a.nickname }}
        </button>
      </div>
      <div class="seg-wrap">
        <div class="seg">
          <button
            v-for="t in tabs"
            :key="t.key"
            type="button"
            :class="{ act: statusTab === t.key }"
            @click="statusTab = t.key"
          >
            {{ t.label }}
          </button>
        </div>
      </div>
      <div class="search-wrap">
        <div class="search-box">
          <Icon name="search" :size="15" />
          <input v-model="keyword" placeholder="搜索商品标题、分类" aria-label="搜索商品" />
          <button v-if="keyword" @click="keyword = ''" aria-label="清空"><Icon name="close" :size="13" /></button>
        </div>
        <button class="polish-btn" title="一键擦亮全部在售" :disabled="!store.onSaleCount" @click="store.polishAllOnline()">
          <Icon name="refresh" :size="13" /> 擦亮
        </button>
      </div>
    </div>

    <div class="list-meta">
      <span>当前列表 {{ filtered.length }} 件 · 已勾选 <b class="num" style="color: var(--text)">{{ selectedCount }}</b> 件</span>
      <button class="text-link" :disabled="!filtered.length" @click="selectAllFiltered">全选 / 取消本页</button>
    </div>

    <div class="prod-list">
      <div v-if="!filtered.length" class="card empty">
        <div>该状态下暂无商品</div>
        <button class="btn btn-sm btn-y" style="margin-top: 10px" @click="ui.addProductOpen = true">去发布一件新宝贝</button>
      </div>

      <article v-for="p in filtered" :key="p.id" class="card prod-card" :class="{ checked: ui.selectedProductIds.includes(p.id) }">
        <button
          type="button"
          class="check-circle"
          :class="{ on: ui.selectedProductIds.includes(p.id) }"
          :aria-label="ui.selectedProductIds.includes(p.id) ? '取消选择' : '选择商品'"
          @click="toggleSelect(p.id)"
        >
          <Icon v-if="ui.selectedProductIds.includes(p.id)" name="check" :size="12" :stroke="3" />
        </button>
        <ProductThumb :kind="p.kind" :size="66" />
        <div class="prod-mid">
          <div class="prod-title">{{ p.title }}</div>
          <div class="prod-price-row">
            <span class="price num">¥{{ p.price.toLocaleString() }}</span>
            <span class="num pv">曝光 {{ p.views }} · 想要 {{ p.wants }}</span>
          </div>
          <div class="prod-sub-row">
            <span class="acc-tag">{{ store.accountById(p.accountId)?.nickname || '未知' }}</span>
            <button v-if="p.status === 'selling'" class="polish-link" @click="store.polishProduct(p.id)">擦亮</button>
          </div>
        </div>
        <div class="prod-sw">
          <SwitchToggle :value="p.status === 'selling'" :disabled="p.operating" @toggle="store.toggleProduct(p.id)" />
          <span class="st-label" :class="{ on: p.status === 'selling' && !p.operating, busy: p.operating }">{{ statusLabel(p) }}</span>
        </div>
      </article>
    </div>

    <!-- 悬浮批量操作栏 -->
    <Transition name="fade">
      <div v-if="selectedCount > 0" class="batch-dock">
        <div class="dock-left">
          <div>已选 <b class="num">{{ selectedCount }}</b> 件商品</div>
          <button class="clear-sel" @click="ui.selectedProductIds = []">清空选择</button>
        </div>
        <button class="dock-btn white" @click="openBatch('selling', ui.selectedProductIds)">批量上架</button>
        <button class="dock-btn yellow" @click="openBatch('off', ui.selectedProductIds)">批量下架</button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.top-panel { background: #fff; padding-bottom: 12px; border-bottom: 1px solid #ECEEF3; }
.title-row { display: flex; align-items: center; justify-content: space-between; padding-left: 16px; padding-right: 16px; }
.title-row h1 { font-size: 21px; font-weight: 800; }
.acc-chips { padding: 11px 16px 0; }
.seg-wrap { padding: 11px 16px 0; }
.seg { background: #F1F3F7; border-radius: 10px; padding: 3px; display: flex; text-align: center; font-size: 12.5px; font-weight: 600; }
.seg button { flex: 1; padding: 7px 0; color: #64748B; border-radius: 8px; }
.seg button.act { background: #fff; color: #17191E; font-weight: 800; box-shadow: 0 1px 4px rgba(0, 0, 0, .08); }
.search-wrap { margin: 10px 16px 0; display: flex; gap: 8px; }
.search-box { flex: 1; }
.polish-btn { height: 36px; padding: 0 11px; border-radius: 10px; background: #FFF8D6; color: #8A6A00; font-size: 12px; font-weight: 700; display: flex; align-items: center; gap: 4px; }
.list-meta { padding: 10px 16px 2px; display: flex; justify-content: space-between; align-items: center; font-size: 11.5px; color: var(--muted); }
.prod-list { padding: 8px 14px 74px; display: flex; flex-direction: column; gap: 10px; }
.empty { text-align: center; padding: 34px 20px; color: var(--muted); font-size: 13px; }
.prod-card { padding: 11px; display: flex; gap: 10px; align-items: center; }
.prod-card.checked { background: #FFFEF8; border-color: #FDE68A; }
.check-circle { width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid #CBD5E1; background: #fff; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; color: #17191E; }
.check-circle.on { background: #FFD500; border-color: #F5C400; }
.prod-mid { flex: 1; min-width: 0; }
.prod-title { font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.prod-price-row { display: flex; align-items: baseline; gap: 8px; margin-top: 5px; }
.price { font-size: 15px; font-weight: 800; color: #EA580C; }
.pv { font-size: 10px; color: var(--muted); }
.prod-sub-row { display: flex; align-items: center; gap: 8px; margin-top: 6px; }
.acc-tag { font-size: 10px; color: #64748B; background: #F4F6FA; padding: 1px 6px; border-radius: 4px; max-width: 112px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.polish-link { font-size: 10px; color: #2563EB; font-weight: 600; }
.prod-sw { display: flex; flex-direction: column; align-items: center; gap: 5px; padding-left: 2px; }
.st-label { font-size: 10px; font-weight: 700; color: #94A3B8; }
.st-label.on { color: #16A34A; }
.st-label.busy { color: #2563EB; }
.batch-dock {
  position: fixed;
  bottom: calc(78px + env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translateX(-50%);
  width: calc(100% - 28px);
  max-width: 402px;
  background: #17191E;
  border-radius: 16px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 10px 26px rgba(15, 23, 42, .32);
  z-index: 70;
  color: #fff;
}
.dock-left { flex: 1; min-width: 0; }
.dock-left div { font-size: 12.5px; font-weight: 800; }
.dock-left b { color: #FFD500; }
.clear-sel { font-size: 10px; color: #A5B4C8; margin-top: 3px; padding: 0; }
.dock-btn { height: 36px; padding: 0 12px; border-radius: 9px; font-size: 12.5px; font-weight: 800; flex-shrink: 0; }
.dock-btn.white { background: #fff; color: #17191E; }
.dock-btn.yellow { background: #FFD500; color: #17191E; }
</style>
