<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useWorkbenchStore } from '../stores/workbench';
import { ui, openRelogin, openRisk } from '../services/ui';
import { qrSvg } from '../services/qr';
import type { AppMessage } from '../types';
import Icon from '../components/Icon.vue';

const store = useWorkbenchStore();
const router = useRouter();

type Filter = 'all' | 'risk' | 'report' | 'listing';
const filter = ref<Filter>('all');

const riskTotal = computed(() => store.messages.filter((m) => (m.type === 'risk' || m.type === 'auth') && !isResolved(m)).length);
const reportTotal = computed(() => store.messages.filter((m) => m.type === 'report').length);
const listingTotal = computed(() => store.messages.filter((m) => m.type === 'listing').length);

const chips = computed(() => [
  { key: 'all' as Filter, label: '全部' },
  { key: 'risk' as Filter, label: `风控与掉线 ${riskTotal.value}`, warn: true },
  { key: 'report' as Filter, label: `任务通知 ${reportTotal.value}` },
  { key: 'listing' as Filter, label: `上下架回执 ${listingTotal.value}` }
]);

const list = computed(() => {
  return store.messages.filter((m) => {
    if (filter.value === 'all') return true;
    if (filter.value === 'risk') return m.type === 'risk' || m.type === 'auth';
    return m.type === filter.value;
  });
});

function isResolved(m: AppMessage): boolean {
  if (!m.accountId) return false;
  const a = store.accountById(m.accountId);
  if (!a) return false;
  if (m.type === 'auth') return a.status !== 'offline';
  if (m.type === 'risk') return a.status !== 'cooldown';
  return false;
}

function qrFor(m: AppMessage) {
  return qrSvg(`msg_${m.id}_${m.accountId || ''}`, 64);
}
</script>

<template>
  <div class="page">
    <div class="top-panel">
      <div class="safe-top title-row">
        <h1>消息通知</h1>
        <button class="read-all" :disabled="!store.unreadCount" @click="store.markAllRead()">
          {{ store.unreadCount ? `一键已读 (${store.unreadCount})` : '已全部已读' }}
        </button>
      </div>
      <div class="h-scroll chips">
        <button
          v-for="c in chips"
          :key="c.key"
          type="button"
          class="chip"
          :class="{ 'chip-act': filter === c.key }"
          :style="filter !== c.key && c.warn ? { color: '#DC2626', background: '#FEF2F2' } : undefined"
          @click="filter = c.key"
        >
          {{ c.label }}
        </button>
      </div>
    </div>

    <div class="msg-list">
      <div v-if="!list.length" class="card empty">该分类下暂无消息</div>

      <article
        v-for="m in list"
        :key="m.id"
        class="msg-card"
        :class="[m.type, { unread: !m.read }]"
        @click="store.markMessageRead(m.id)"
      >
        <!-- 风控预警 -->
        <template v-if="m.type === 'risk'">
          <div class="m-top">
            <div class="m-ic risk"><Icon name="shield" :size="16" /></div>
            <div class="m-title-box">
              <b>{{ m.title }}</b>
              <small class="num">{{ m.time }} · 自动保护</small>
            </div>
            <span :class="['badge', isResolved(m) ? 'b-green' : 'b-red']">{{ isResolved(m) ? '已解除' : '已拦截' }}</span>
          </div>
          <p class="m-body">{{ m.body }}</p>
          <div class="m-btns">
            <button class="btn btn-sm" style="flex: 1" @click.stop="ui.shotTitle = m.title; ui.shotOpen = true"><Icon name="eye" :size="13" /> 查看截图凭证</button>
            <button v-if="!isResolved(m)" class="btn btn-sm btn-d" style="flex: 1" @click.stop="openRisk(m.accountId)">风控中心处理</button>
          </div>
        </template>

        <!-- 登录失效扫码 -->
        <template v-else-if="m.type === 'auth'">
          <div class="m-top">
            <div class="m-ic auth"><Icon name="qr" :size="16" /></div>
            <div class="m-title-box">
              <b>{{ m.title }}</b>
              <small class="num">{{ m.time }} · {{ store.accountById(m.accountId || 0)?.nickname || '账号' }}</small>
            </div>
            <span :class="['badge', isResolved(m) ? 'b-green' : 'b-orange']">{{ isResolved(m) ? '已恢复' : '待重登' }}</span>
          </div>
          <div class="auth-box">
            <div class="qr-wrap" v-html="qrFor(m)"></div>
            <div class="auth-txt">
              <b>{{ isResolved(m) ? '登录态已恢复在线' : '扫码授权恢复会话' }}</b>
              <p>{{ isResolved(m) ? '该账号当前登录正常，自动养号任务已重新加入队列。' : '打开闲鱼 APP 扫一扫确认，云端同步新凭证并恢复任务' }}</p>
            </div>
          </div>
          <div v-if="!isResolved(m)" class="m-btns">
            <button class="btn btn-sm" style="width: 96px" @click.stop="router.push({ path: '/accounts', query: { filter: 'offline' } })">查看账号</button>
            <button class="btn btn-sm btn-y" style="flex: 1" @click.stop="openRelogin(m.accountId)"><Icon name="qr" :size="13" /> 立即扫码重登</button>
          </div>
        </template>

        <!-- 普通通知 -->
        <template v-else>
          <div class="normal-wrap">
            <div class="m-ic" :class="m.type === 'listing' ? 'ok' : 'info'">
              <Icon :name="m.type === 'listing' ? 'check' : 'trend'" :size="18" />
            </div>
            <div class="normal-body">
              <div class="normal-title">
                <b>{{ m.title }}</b>
                <span class="num t-time">{{ m.time }}</span>
                <i v-if="!m.read" class="unread-dot"></i>
              </div>
              <p>{{ m.body }}</p>
              <button v-if="m.type === 'listing'" class="go-link" @click.stop="router.push('/products')">查看商品列表 ›</button>
            </div>
          </div>
        </template>
      </article>
    </div>
  </div>
</template>

<style scoped>
.top-panel { background: #fff; padding-bottom: 11px; border-bottom: 1px solid #ECEEF3; }
.title-row { display: flex; align-items: center; justify-content: space-between; padding-left: 16px; padding-right: 16px; }
.title-row h1 { font-size: 21px; font-weight: 800; }
.read-all { font-size: 12px; color: var(--blue); font-weight: 700; }
.read-all:disabled { color: var(--muted); font-weight: 500; }
.chips { padding: 11px 16px 0; }
.msg-list { padding: 12px 14px 0; display: flex; flex-direction: column; gap: 11px; }
.empty { text-align: center; padding: 36px; color: var(--muted); font-size: 13px; }
.msg-card { background: #fff; border-radius: 15px; padding: 13px; border: 1px solid #EEF0F5; box-shadow: 0 2px 10px rgba(16, 24, 40, .04); }
.msg-card.risk { background: #FEF2F2; border-color: #FCA5A5; }
.msg-card.auth { border: 1.5px solid #FFD500; box-shadow: 0 6px 18px rgba(255, 213, 0, .14); }
.m-top { display: flex; align-items: center; gap: 9px; }
.m-ic { width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.m-ic.risk { background: #EF4444; color: #fff; }
.m-ic.auth { background: #FFD500; color: #17191E; }
.m-ic.ok { background: #ECFDF3; color: #16A34A; }
.m-ic.info { background: #EFF6FF; color: #2563EB; }
.m-title-box { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.m-title-box b { font-size: 13.5px; }
.m-title-box small { font-size: 10.5px; color: var(--muted); margin-top: 2px; }
.msg-card.risk .m-title-box b { color: #991B1B; }
.msg-card.risk .m-title-box small { color: #EF4444; }
.m-body { font-size: 12px; color: #7F1D1D; line-height: 1.55; margin-top: 9px; }
.m-btns { display: flex; gap: 8px; margin-top: 11px; }
.auth-box { margin-top: 11px; background: #F8FAFC; border-radius: 11px; padding: 10px; display: flex; gap: 11px; align-items: center; }
.qr-wrap { padding: 4px; background: #fff; border: 1px solid #E2E8F0; border-radius: 8px; flex-shrink: 0; }
.auth-txt b { font-size: 12.5px; font-weight: 800; }
.auth-txt p { font-size: 11px; color: var(--text-2); margin-top: 4px; line-height: 1.5; }
.normal-wrap { display: flex; gap: 11px; }
.normal-body { flex: 1; min-width: 0; }
.normal-title { display: flex; align-items: center; gap: 6px; font-size: 13px; position: relative; }
.normal-title b { flex: 1; }
.t-time { font-size: 10.5px; color: var(--muted); font-weight: 500; }
.unread-dot { width: 7px; height: 7px; border-radius: 50%; background: #EF4444; display: inline-block; }
.normal-body p { font-size: 11.5px; color: var(--text-2); margin-top: 4px; line-height: 1.5; }
.go-link { font-size: 11.5px; color: var(--blue); font-weight: 700; margin-top: 6px; }
</style>
