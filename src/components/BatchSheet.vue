<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useWorkbenchStore } from '../stores/workbench';
import { ui } from '../services/ui';
import Icon from './Icon.vue';
import ProductThumb from './ProductThumb.vue';
import SwitchToggle from './SwitchToggle.vue';

const store = useWorkbenchStore();
const expanded = ref(false);
const mode = ref<'now' | 'schedule'>('now');
const scheduleTime = ref('20:00');
const pushNotice = ref(true);
const busy = ref(false);
const result = ref<{ success: number; failed: number } | null>(null);

const items = computed(() => store.products.filter((p) => ui.selectedProductIds.includes(p.id)));
const visibleItems = computed(() => (expanded.value ? items.value : items.value.slice(0, 3)));
const accountCount = computed(() => new Set(items.value.map((p) => p.accountId)).size);
const label = computed(() => (ui.batchTarget === 'selling' ? '上架' : '下架'));
const notTargetCount = computed(() => items.value.filter((p) => p.status !== ui.batchTarget).length);

watch(
  () => ui.batchOpen,
  (open) => {
    if (open) {
      expanded.value = false;
      mode.value = 'now';
      result.value = null;
      busy.value = false;
      pushNotice.value = store.notifyEnabled;
    }
  }
);

function removeItem(id: number) {
  ui.selectedProductIds = ui.selectedProductIds.filter((x) => x !== id);
}

function close() {
  if (busy.value) return;
  ui.batchOpen = false;
  if (result.value) ui.selectedProductIds = [];
}

async function confirm() {
  if (!items.value.length || busy.value) return;
  busy.value = true;
  const res = await store.batchOperate(
    ui.selectedProductIds,
    ui.batchTarget,
    mode.value,
    scheduleTime.value,
    pushNotice.value,
    mode.value === 'now'
  );
  busy.value = false;
  if (mode.value === 'schedule') {
    ui.batchOpen = false;
    ui.selectedProductIds = [];
  } else {
    result.value = res;
  }
}

function finish() {
  ui.batchOpen = false;
  ui.selectedProductIds = [];
  result.value = null;
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="ui.batchOpen" class="backdrop" @click.self="close">
        <Transition name="slide-up" appear>
          <div class="sheet" role="dialog" aria-modal="true" aria-label="批量操作确认">
            <div class="grabber"></div>
            <div class="hd">
              <div class="title">确认批量{{ label }}商品？</div>
              <button class="close-x" :disabled="busy" aria-label="关闭" @click="close"><Icon name="close" :size="16" /></button>
            </div>

            <div v-if="result" class="result-box">
              <div class="result-icon" :class="{ warn: result.failed > 0 }">
                <Icon :name="result.failed > 0 ? 'alert' : 'check'" :size="24" />
              </div>
              <div class="result-title">批量{{ label }}执行完成</div>
              <div class="result-desc">成功 {{ result.success }} 件<span v-if="result.failed">，失败 {{ result.failed }} 件（已记录原因并推送消息）</span></div>
              <div class="btn btn-y" style="width: 100%; margin-top: 16px; height: 46px" @click="finish">完成</div>
            </div>

            <template v-else>
              <div class="warn-box">
                本次将{{ label }} <b class="num">{{ items.length }}</b> 件商品（跨 <b class="num">{{ accountCount }}</b> 个闲鱼账号）<br />
                <span class="warn-sub">预计生效 {{ notTargetCount }} 件，{{ label }}后买家端状态将同步更新</span>
              </div>

              <div class="item-card card">
                <div v-for="p in visibleItems" :key="p.id" class="p-row">
                  <ProductThumb :kind="p.kind" :size="36" />
                  <div class="p-info">
                    <div class="p-title">{{ p.title }}</div>
                    <div class="p-sub">
                      {{ store.accountById(p.accountId)?.nickname || '未知账号' }} ·
                      <span class="price num">¥{{ p.price }}</span>
                      <span v-if="p.status === ui.batchTarget" class="already">（已是{{ label }}状态）</span>
                    </div>
                  </div>
                  <button class="rm-btn" :disabled="busy" @click="removeItem(p.id)">移除</button>
                </div>
                <button v-if="items.length > 3" class="more-btn" @click="expanded = !expanded">
                  {{ expanded ? '收起商品列表 ▴' : `展开其余 ${items.length - 3} 件商品 ▾` }}
                </button>
              </div>

              <div class="sec-label">执行方式</div>
              <div class="mode-list">
                <button class="mode-card" :class="{ on: mode === 'now' }" @click="mode = 'now'">
                  <span class="radio" :class="{ checked: mode === 'now' }"></span>
                  <span class="mode-text">
                    <b>立即下发执行</b>
                    <small>优先分配空闲云手机，预计 3~5 分钟完成</small>
                  </span>
                  <span v-if="mode === 'now'" class="badge b-yellow">推荐</span>
                </button>
                <button class="mode-card" :class="{ on: mode === 'schedule' }" @click="mode = 'schedule'">
                  <span class="radio" :class="{ checked: mode === 'schedule' }"></span>
                  <span class="mode-text">
                    <b>定时自动执行</b>
                    <small>预约至流量低峰或指定时段自动运行</small>
                  </span>
                  <input
                    v-if="mode === 'schedule'"
                    type="time"
                    v-model="scheduleTime"
                    class="time-input"
                    aria-label="定时执行时间"
                    @click.stop
                  />
                </button>
              </div>

              <div class="lock-tip">
                <Icon name="shield" :size="16" />
                <span>已启用<b>账号分布式锁</b>：若账号正在执行养号任务，{{ label }}指令将自动排队，不会并发冲突导致掉线。</span>
              </div>

              <div class="push-row">
                <span>完成后推送 APP 通知</span>
                <SwitchToggle :value="pushNotice" @toggle="pushNotice = !pushNotice" />
              </div>

              <div class="btns">
                <button class="btn cancel-btn" :disabled="busy" @click="close">取消</button>
                <button class="btn btn-y confirm-btn" :disabled="busy || !items.length" @click="confirm">
                  {{ busy ? '正在下发执行中…' : mode === 'schedule' ? `确认预约（${items.length} 件）` : `确认${label}（${items.length} 件）` }}
                </button>
              </div>
              <div class="home-bar"></div>
            </template>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.grabber { width: 38px; height: 5px; border-radius: 99px; background: #D5DBE5; margin: 10px auto 12px; }
.hd { display: flex; align-items: center; justify-content: space-between; }
.title { font-size: 19px; font-weight: 800; }
.close-x { width: 28px; height: 28px; border-radius: 50%; background: #ECEFF5; color: #64748B; display: flex; align-items: center; justify-content: center; }
.warn-box { margin-top: 12px; background: #FFF8D6; border: 1px solid #FDE68A; border-radius: 11px; padding: 9px 12px; font-size: 12px; color: #78350F; line-height: 1.5; }
.warn-sub { font-size: 11px; color: #92400E; }
.item-card { margin-top: 12px; padding: 2px 12px; }
.p-row { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-bottom: 1px solid #F1F3F7; }
.p-row:last-of-type { border-bottom: none; }
.p-info { flex: 1; min-width: 0; }
.p-title { font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.p-sub { font-size: 10.5px; color: var(--muted); margin-top: 3px; }
.price { color: #EA580C; font-weight: 700; }
.already { color: #2563EB; font-size: 10px; }
.rm-btn { font-size: 11px; color: #94A3B8; padding: 4px 2px; }
.more-btn { width: 100%; text-align: center; padding: 7px 0 8px; font-size: 11.5px; color: var(--blue); font-weight: 700; }
.sec-label { font-size: 13px; font-weight: 800; margin: 12px 0 8px; }
.mode-list { display: flex; flex-direction: column; gap: 8px; }
.mode-card { text-align: left; background: #fff; border: 1.5px solid #E5E8EF; border-radius: 12px; padding: 9px 12px; display: flex; align-items: center; gap: 10px; }
.mode-card.on { border-color: #F5C400; background: #FFFEF8; }
.radio { width: 18px; height: 18px; border-radius: 50%; border: 1.5px solid #CBD5E1; display: inline-block; flex-shrink: 0; }
.radio.checked { border: 5px solid #F5C400; }
.mode-text { flex: 1; display: flex; flex-direction: column; }
.mode-text b { font-size: 13px; }
.mode-text small { font-size: 11px; color: var(--muted); margin-top: 2px; }
.time-input { border: 1px solid #E2E8F0; border-radius: 7px; padding: 4px 6px; font-size: 12px; background: #F8FAFC; font-weight: 700; }
.lock-tip { margin-top: 11px; background: #ECFDF3; border: 1px solid #BBF7D0; border-radius: 11px; padding: 9px 11px; display: flex; gap: 8px; align-items: flex-start; color: #16A34A; }
.lock-tip span { font-size: 11px; color: #166534; line-height: 1.45; }
.push-row { display: flex; align-items: center; justify-content: space-between; margin-top: 11px; padding: 0 2px; font-size: 12.5px; font-weight: 600; }
.btns { display: flex; gap: 12px; margin-top: 14px; }
.cancel-btn { flex: 1; height: 48px; font-size: 15px; border-radius: 13px; }
.confirm-btn { flex: 2.2; height: 48px; font-size: 15px; border-radius: 13px; }
.home-bar { width: 120px; height: 5px; border-radius: 99px; background: #1E293B; margin: 14px auto 0; }
.result-box { text-align: center; padding: 26px 10px 10px; }
.result-icon { width: 56px; height: 56px; border-radius: 50%; background: #DCFCE7; color: #16A34A; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px; }
.result-icon.warn { background: #FEF3C7; color: #D97706; }
.result-title { font-size: 18px; font-weight: 800; }
.result-desc { font-size: 13px; color: var(--text-2); margin-top: 8px; line-height: 1.6; }
</style>
