<script setup lang="ts">
import { computed } from 'vue';
import { useWorkbenchStore } from '../stores/workbench';
import { ui, openLiveScreen } from '../services/ui';
import Icon from '../components/Icon.vue';

const store = useWorkbenchStore();

const timerText = computed(() => {
  const s = store.liveElapsed;
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
});

const running = computed(() => store.mainRunningAccount);
const activeStepIdx = computed(() => (running.value ? Math.min(4, running.value.stepIndex) : 0));
const stepShort = ['签到', '浏览', '擦亮', '互动', '上报'];

const plans = [
  { time: '08:30', title: '晨间签到领币与擦亮', sub: '18 个账号完成 · 擦亮商品在售列表', st: '已完成', cls: 'b-green', dot: 'done' },
  { time: '09:10', title: '日常活跃拟人浏览', sub: '第 1 批执行中 · 第 2 批 10:30 自动接续', st: '进行中', cls: 'b-blue', dot: 'active' },
  { time: '19:50', title: '晚高峰一键擦亮促活', sub: '随机抖动 ±15min · 完成后推送报告', st: '待执行', cls: 'b-gray', dot: 'wait' },
  { time: '21:30', title: '睡前轻活跃浏览计划', sub: '推荐页轻浏览 10min · 新号自动跳过', st: '待执行', cls: 'b-gray', dot: 'wait' }
];
</script>

<template>
  <div class="page">
    <div class="hero-dark">
      <div class="safe-top hd-row">
        <h1>自动养号任务</h1>
        <button class="set-link" @click="ui.settingsOpen = true"><Icon name="settings" :size="14" /> 参数设置</button>
      </div>
      <div class="engine-card">
        <div class="engine-top">
          <div>
            <div class="engine-title">全局自动养号引擎</div>
            <div class="engine-sub">{{ store.globalEngine ? `运行中 · ${store.accounts.filter((a) => a.autoTask).length} 个账号已开启自动养号` : '已暂停 · 所有正在执行的任务已安全挂起' }}</div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="store.globalEngine"
            class="big-sw"
            :class="{ on: store.globalEngine }"
            @click="store.setGlobalEngine(!store.globalEngine)"
          >
            <span></span>
          </button>
        </div>
        <div class="engine-stats">
          <div><small>今日已完成</small><b class="num">{{ store.doneBatches }} <i>个号</i></b></div>
          <div><small>正在执行</small><b class="num blue">{{ store.runningCount }} <i>个号</i></b></div>
          <div><small>平均活跃分</small><b class="num">{{ store.avgScore }}</b></div>
        </div>
      </div>
    </div>

    <div class="card live-card">
      <template v-if="running">
        <div class="live-hd">
          <div class="live-name"><b>{{ running.nickname }}</b><span class="badge b-blue">{{ running.dev }}</span></div>
          <span class="live-status"><span class="dot"></span>实时执行中</span>
        </div>
        <div class="live-box">
          <div class="live-step-row">
            <span>步骤 {{ Math.min(5, running.stepIndex + 1) }}/5 · {{ store.STEP_NAMES[activeStepIdx] }}中</span>
            <span class="num step-time">{{ timerText }}</span>
          </div>
          <div class="live-pbar"><div :style="{ width: `${store.stepProgress}%` }"></div></div>
          <div class="step-dots">
            <span v-for="(n, i) in stepShort" :key="n" :class="{ done: i < running.stepIndex, cur: i === activeStepIdx }">
              {{ n }} {{ i < running.stepIndex ? '✓' : i === activeStepIdx ? '●' : '○' }}
            </span>
          </div>
        </div>
        <div class="live-btns">
          <button class="btn" style="flex: 1" @click="openLiveScreen(running.id)"><Icon name="eye" :size="15" /> 查看云手机实时画面</button>
          <button class="btn btn-y" style="width: 98px" @click="store.pauseAccount(running.id)">暂停该账号</button>
        </div>
      </template>
      <div v-else class="no-run">
        <div class="no-run-title">{{ store.globalEngine ? '当前批次已完成，等待下一轮计划' : '全局自动养号引擎已暂停' }}</div>
        <div class="no-run-sub">点击「一键养号」可立即下发一批账号进行演示执行</div>
        <button class="btn btn-y big-start" @click="store.runNowBatch()"><Icon name="play" :size="15" /> 立即启动一轮养号任务</button>
      </div>
    </div>

    <div class="card plan-card">
      <div class="plan-hd">
        <b class="section-title">今日自动任务计划</b>
        <span class="time-win num">时间窗 08:30–22:30</span>
      </div>
      <div class="timeline">
        <div v-for="p in plans" :key="p.time" class="tl-item">
          <span class="tl-time num" :class="{ active: p.dot === 'active' }">{{ p.time }}</span>
          <div class="tl-dot-col"><i :class="p.dot"></i><em></em></div>
          <div class="tl-body">
            <div class="tl-title"><b>{{ p.title }}</b><span :class="['badge', p.cls]">{{ store.globalEngine || p.dot !== 'active' ? p.st : '已暂停' }}</span></div>
            <div class="tl-sub">{{ p.sub }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="log-term">
      <div class="log-hd"><span class="dot" style="background: #4ADE80"></span> 实时执行日志流</div>
      <div class="log-lines">
        <div v-for="(l, i) in store.logs.slice(0, 4)" :key="`${i}_${l}`" class="log-line num">{{ l }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hero-dark { background: linear-gradient(160deg, #17191E, #262C3B); padding-bottom: 20px; border-radius: 0 0 22px 22px; }
.hd-row { display: flex; align-items: center; justify-content: space-between; padding-left: 18px; padding-right: 18px; }
.hd-row h1 { font-size: 20px; font-weight: 800; color: #fff; }
.set-link { color: #CBD5E1; display: flex; align-items: center; gap: 4px; font-size: 12px; }
.engine-card { margin: 16px 14px 0; background: #FFD500; border-radius: 15px; padding: 14px 16px; color: #17191E; box-shadow: 0 8px 20px rgba(255, 213, 0, .2); }
.engine-top { display: flex; align-items: center; justify-content: space-between; }
.engine-title { font-size: 16px; font-weight: 800; }
.engine-sub { font-size: 11.5px; color: #5C4A00; margin-top: 4px; font-weight: 600; }
.big-sw { width: 48px; height: 27px; border-radius: 99px; background: rgba(23, 25, 30, .22); position: relative; flex-shrink: 0; transition: background .2s; }
.big-sw span { position: absolute; left: 3px; top: 3px; width: 21px; height: 21px; border-radius: 50%; background: #fff; transition: left .2s; }
.big-sw.on { background: #17191E; }
.big-sw.on span { left: 24px; background: #FFD500; }
.engine-stats { display: flex; margin-top: 14px; padding-top: 11px; border-top: 1px solid rgba(23, 25, 30, .14); }
.engine-stats > div { flex: 1; }
.engine-stats > div:nth-child(2), .engine-stats > div:nth-child(3) { border-left: 1px solid rgba(23, 25, 30, .14); padding-left: 12px; }
.engine-stats small { font-size: 10.5px; color: #6B5300; display: block; }
.engine-stats b { font-size: 19px; font-weight: 800; }
.engine-stats b i { font-size: 11px; font-style: normal; font-weight: 600; }
.engine-stats b.blue { color: #1D4ED8; }

.live-card { margin: 12px 14px 0; padding: 13px 14px; }
.live-hd { display: flex; align-items: center; justify-content: space-between; }
.live-name { display: flex; align-items: center; gap: 7px; font-size: 14px; }
.live-status { font-size: 11px; color: var(--green); font-weight: 700; display: flex; align-items: center; gap: 4px; }
.live-status .dot { background: #16A34A; }
.live-box { margin-top: 10px; background: #F8FAFC; border-radius: 10px; padding: 10px 11px; }
.live-step-row { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; }
.step-time { color: var(--blue); }
.live-pbar { height: 6px; border-radius: 99px; background: #E8ECF3; margin-top: 8px; overflow: hidden; }
.live-pbar div { height: 100%; background: #2563EB; border-radius: 99px; transition: width .5s ease; }
.step-dots { display: flex; justify-content: space-between; margin-top: 9px; font-size: 10px; color: var(--muted); }
.step-dots .done { color: #16A34A; font-weight: 700; }
.step-dots .cur { color: var(--blue); font-weight: 800; }
.live-btns { display: flex; gap: 9px; margin-top: 10px; }
.live-btns .btn { height: 33px; font-size: 12px; padding: 0 10px; }

.no-run { text-align: center; padding: 8px 4px 4px; }
.no-run-title { font-size: 14px; font-weight: 800; }
.no-run-sub { font-size: 12px; color: var(--muted); margin-top: 5px; }
.big-start { height: 40px; padding: 0 18px; margin-top: 12px; font-size: 13px; }

.plan-card { margin: 11px 14px 0; padding: 13px 14px 12px; }
.plan-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.time-win { font-size: 11px; color: var(--blue); font-weight: 700; }
.timeline { display: flex; flex-direction: column; gap: 11px; }
.tl-item { display: flex; gap: 10px; align-items: flex-start; }
.tl-time { font-size: 12px; font-weight: 700; color: var(--muted); width: 38px; padding-top: 1px; flex-shrink: 0; }
.tl-time.active { color: #2563EB; }
.tl-dot-col { display: flex; flex-direction: column; align-items: center; padding-top: 5px; }
.tl-dot-col i { width: 8px; height: 8px; border-radius: 50%; display: block; }
.tl-dot-col i.done { background: #22C55E; }
.tl-dot-col i.active { background: #2563EB; box-shadow: 0 0 0 3px #DBEAFE; }
.tl-dot-col i.wait { background: #CBD5E1; }
.tl-body { flex: 1; }
.tl-title { display: flex; justify-content: space-between; align-items: center; font-size: 12.5px; }
.tl-sub { font-size: 11px; color: var(--muted); margin-top: 3px; }

.log-term { margin: 12px 14px 0; background: #17191E; border-radius: 12px; padding: 10px 12px; }
.log-hd { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: #FFD500; margin-bottom: 6px; }
.log-lines { display: flex; flex-direction: column; gap: 4px; }
.log-line { font-size: 10.5px; color: #A5F3FC; font-family: Consolas, monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.log-line:first-child { color: #E0F2FE; font-weight: 700; }
</style>
