<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useWorkbenchStore } from '../stores/workbench';
import { ui, openRelogin, openRisk } from '../services/ui';
import Icon from '../components/Icon.vue';

const store = useWorkbenchStore();
const router = useRouter();

const progressPct = computed(() => {
  const total = Math.max(store.accounts.length, 30);
  return Math.min(100, Math.round((store.doneBatches / total) * 100));
});
const todoCount = computed(() => store.offlineCount + store.cooldownCount);
const firstCooldownId = computed(() => store.accounts.find((a) => a.status === 'cooldown')?.id || 4);

const actions = [
  { name: '一键养号', icon: 'zap', bg: '#FFD500', col: '#17191E', key: 'run' },
  { name: '批量上架', icon: 'up', bg: '#DBEAFE', col: '#1D4ED8', key: 'up' },
  { name: '批量下架', icon: 'down', bg: '#E2E8F0', col: '#1E293B', key: 'down' },
  { name: '一键擦亮', icon: 'refresh', bg: '#FFEDD5', col: '#C2410C', key: 'polish' },
  { name: '扫码重登', icon: 'qr', bg: '#F3E8FF', col: '#7E22CE', key: 'relogin' },
  { name: '定时计划', icon: 'clock', bg: '#CCFBF1', col: '#0F766E', key: 'plans' },
  { name: '风控中心', icon: 'shield', bg: '#FEE2E2', col: '#DC2626', key: 'risk' },
  { name: '添加账号', icon: 'plus', bg: '#DCFCE7', col: '#15803D', key: 'add' }
];

function handleAction(key: string) {
  switch (key) {
    case 'run': store.runNowBatch(); break;
    case 'up': router.push({ path: '/products', query: { action: 'up' } }); break;
    case 'down': router.push({ path: '/products', query: { action: 'down' } }); break;
    case 'polish': store.polishAllOnline(); break;
    case 'relogin': openRelogin(); break;
    case 'plans': ui.plansOpen = true; break;
    case 'risk': router.push({ path: '/accounts', query: { filter: 'abnormal' } }); break;
    case 'add': ui.addAccountOpen = true; break;
  }
}
</script>

<template>
  <div class="page">
    <div class="hero">
      <div class="hero-top">
        <div class="user-box" @click="ui.settingsOpen = true">
          <div class="avatar">陈</div>
          <div>
            <div class="hero-title">工作台</div>
            <div class="hero-sub">早安，陈掌柜 · 今天也要爆单</div>
          </div>
        </div>
        <div class="hero-btns">
          <button class="icon-btn" aria-label="系统设置" @click="ui.settingsOpen = true"><Icon name="settings" :size="18" /></button>
          <button class="icon-btn" aria-label="消息通知" style="position: relative" @click="router.push('/messages')">
            <Icon name="bell" :size="18" />
            <span v-if="store.unreadCount > 0" class="bell-dot"></span>
          </button>
        </div>
      </div>
      <button class="cloud-pill" @click="ui.settingsOpen = true">
        <span class="cloud-l"><Icon name="cloud" :size="15" /> 云端调度模拟引擎{{ store.globalEngine ? '运行中' : '已暂停' }}</span>
        <span class="cloud-r"><span class="dot" style="background: #16A34A"></span>演示数据 · 可交互</span>
      </button>
    </div>

    <div class="card summary-card">
      <div class="score-box">
        <div class="label">全矩阵平均活跃分</div>
        <div class="score-row">
          <span class="big-score num">{{ store.avgScore }}</span>
          <span class="badge b-green">↑ 持续提升</span>
        </div>
      </div>
      <div class="mini-grid">
        <button class="mini-cell" @click="router.push('/accounts')">
          <small>在线账号</small><b class="num">{{ store.normalCount }}<span>/{{ store.accounts.length }}</span></b>
        </button>
        <button class="mini-cell" @click="router.push('/tasks')">
          <small>今日完成</small><b class="num" style="color: #16A34A">{{ store.doneBatches }}</b>
        </button>
        <button class="mini-cell" @click="router.push('/products')">
          <small>出售中</small><b class="num">{{ store.onSaleCount }}</b>
        </button>
        <button class="mini-cell" @click="router.push({ path: '/accounts', query: { filter: 'abnormal' } })">
          <small>待办预警</small><b class="num" style="color: #EF4444">{{ todoCount }}</b>
        </button>
      </div>
    </div>

    <div class="card quick-card">
      <div class="row-between">
        <b class="section-title">快捷操作</b>
        <span class="muted" style="font-size: 11px">模拟云端指令</span>
      </div>
      <div class="quick-grid">
        <button v-for="a in actions" :key="a.key" type="button" class="quick-item" @click="handleAction(a.key)">
          <div class="quick-ic" :style="{ background: a.bg, color: a.col }"><Icon :name="a.icon" :size="22" /></div>
          <span>{{ a.name }}</span>
        </button>
      </div>
    </div>

    <div v-if="todoCount > 0" class="alert-card">
      <div class="alert-hd">
        <Icon name="alert" :size="15" />
        <b>{{ store.offlineCount }} 个账号掉线待扫码<span v-if="store.cooldownCount"> · {{ store.cooldownCount }} 个冷却中</span></b>
      </div>
      <div class="alert-desc">「橘子家的闲置」等异常账号已自动挂起保护，处理后将自动恢复任务队列。</div>
      <div class="alert-ft">
        <button class="alert-link" @click="openRisk(firstCooldownId)">查看风控详情 ›</button>
        <button class="btn btn-sm btn-y" @click="openRelogin()"><Icon name="qr" :size="13" /> 扫码重登</button>
      </div>
    </div>
    <div v-else class="ok-card card">
      <Icon name="shield" :size="16" style="color: #16A34A" />
      <span>当前所有账号状态健康，无待处理风控或掉线预警</span>
    </div>

    <div class="card task-card" @click="router.push('/tasks')">
      <div class="row-between">
        <b style="font-size: 13px">今日自动养号进度</b>
        <span class="num" style="font-weight: 800; color: #B48A00">{{ store.doneBatches }} / {{ Math.max(store.accounts.length, 30) }} <small style="font-weight: 500; color: var(--muted)">批次</small></span>
      </div>
      <div class="pbar"><div class="pfill" :style="{ width: `${progressPct}%` }"></div></div>
      <div class="row-between task-ft">
        <span>{{ store.runningCount }} 个执行中 · 全局引擎{{ store.globalEngine ? '运行中' : '已暂停' }}</span>
        <span class="text-link">实时日志 ›</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hero { background: linear-gradient(135deg, #FFE350, #FFD000); padding-top: calc(env(safe-area-inset-top, 0px) + 16px); padding-bottom: 36px; border-radius: 0 0 22px 22px; }
.hero-top { padding: 2px 18px 0; display: flex; align-items: center; justify-content: space-between; }
.user-box { display: flex; align-items: center; gap: 11px; cursor: pointer; }
.avatar { width: 40px; height: 40px; border-radius: 50%; background: #17191E; color: #FFD500; font-weight: 800; font-size: 17px; display: flex; align-items: center; justify-content: center; }
.hero-title { font-size: 20px; font-weight: 800; color: #17191E; line-height: 1.2; }
.hero-sub { font-size: 11.5px; color: #5C4A00; margin-top: 3px; }
.hero-btns { display: flex; gap: 8px; }
.icon-btn { width: 35px; height: 35px; border-radius: 11px; background: rgba(255, 255, 255, .5); color: #17191E; display: flex; align-items: center; justify-content: center; }
.bell-dot { position: absolute; top: 6px; right: 7px; width: 8px; height: 8px; border-radius: 50%; background: #EF4444; border: 1.5px solid #FFE350; }
.cloud-pill { margin: 15px 18px 0; width: calc(100% - 36px); background: rgba(255, 255, 255, .55); border-radius: 10px; padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: #17191E; font-weight: 700; }
.cloud-l { display: flex; align-items: center; gap: 6px; }
.cloud-r { display: flex; align-items: center; gap: 5px; font-size: 10.5px; color: #15803D; }

.summary-card { margin: -24px 14px 0; padding: 15px 16px; position: relative; z-index: 5; display: flex; align-items: center; justify-content: space-between; }
.score-box .label { font-size: 11.5px; color: var(--muted); font-weight: 600; }
.score-row { display: flex; align-items: baseline; gap: 7px; margin-top: 6px; }
.big-score { font-size: 36px; font-weight: 800; line-height: 1; }
.mini-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px 16px; text-align: right; }
.mini-cell { text-align: right; padding: 0; }
.mini-cell small { font-size: 10.5px; color: var(--muted); display: block; }
.mini-cell b { font-size: 15px; font-weight: 800; }
.mini-cell b span { font-size: 11px; color: var(--muted); font-weight: 500; }

.quick-card { margin: 12px 14px 0; padding: 13px 14px 14px; }
.row-between { display: flex; align-items: center; justify-content: space-between; }
.quick-grid { display: grid; grid-template-columns: repeat(4, 1fr); row-gap: 16px; margin-top: 14px; }
.quick-item { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: #334155; }
.quick-item:active { transform: scale(.94); }
.quick-ic { width: 44px; height: 44px; border-radius: 13px; display: flex; align-items: center; justify-content: center; }

.alert-card { margin: 12px 14px 0; background: #FEF2F2; border: 1px solid #FECACA; border-radius: 14px; padding: 12px 14px; }
.alert-hd { display: flex; align-items: center; gap: 7px; color: #B91C1C; font-size: 13px; }
.alert-desc { font-size: 11.5px; color: #7F1D1D; margin-top: 6px; line-height: 1.5; }
.alert-ft { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
.alert-link { font-size: 11px; color: #B91C1C; font-weight: 600; }
.ok-card { margin: 12px 14px 0; padding: 12px 14px; display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text-2); }

.task-card { margin: 12px 14px 0; padding: 12px 14px; }
.pbar { height: 7px; border-radius: 99px; background: #F1F3F7; margin-top: 10px; overflow: hidden; }
.pfill { height: 100%; background: linear-gradient(90deg, #FFE14D, #F5C400); border-radius: 99px; transition: width .4s ease; }
.task-ft { font-size: 11px; color: var(--muted); margin-top: 7px; }
</style>
