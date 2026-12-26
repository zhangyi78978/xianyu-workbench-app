<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useWorkbenchStore } from '../stores/workbench';
import { ui, openRelogin, openRisk } from '../services/ui';
import { sendLocalNotification } from '../services/native';
import Icon from './Icon.vue';
import ProductThumb from './ProductThumb.vue';
import SwitchToggle from './SwitchToggle.vue';
import BatchSheet from './BatchSheet.vue';
import ReloginModal from './ReloginModal.vue';

const store = useWorkbenchStore();

// ---- 添加账号 ----
const newAcc = reactive({ nickname: '', group: '数码矩阵' });
const accGroups = ['数码矩阵', '自用主号', '闲置百货', '新号养号期'];
const addingAcc = ref(false);
async function submitAddAccount() {
  if (addingAcc.value) return;
  if (!newAcc.nickname.trim()) {
    store.showToast('请填写账号昵称', 'warn');
    return;
  }
  addingAcc.value = true;
  await new Promise((r) => setTimeout(r, 600));
  store.addAccount({ nickname: newAcc.nickname, group: newAcc.group });
  newAcc.nickname = '';
  addingAcc.value = false;
  ui.addAccountOpen = false;
}

// ---- 风控详情 ----
const riskAccount = computed(() => (ui.riskAccountId ? store.accountById(ui.riskAccountId) : null));
const resuming = ref(false);
async function doResumeCooldown() {
  if (!riskAccount.value || resuming.value) return;
  resuming.value = true;
  await store.resumeCooldown(riskAccount.value.id);
  resuming.value = false;
  ui.riskOpen = false;
}
function openShot(aName?: string) {
  ui.shotTitle = aName || riskAccount.value?.nickname || '老陈严选百货';
  ui.shotOpen = true;
}

// ---- 定时计划 ----
const plans = ref([
  { id: 1, name: '晨间签到与宝贝擦亮', time: '08:30', scope: '18 个账号 · 每日', on: true },
  { id: 2, name: '日常活跃拟人浏览', time: '09:10', scope: '数码矩阵 + 自用主号 · 每日', on: true },
  { id: 3, name: '晚高峰一键擦亮促活', time: '19:50', scope: '全部在售商品 · 每日', on: true },
  { id: 4, name: '滞销品自动下架', time: '01:30', scope: '30 天无曝光商品 · 每周日', on: false }
]);
const showNewPlan = ref(false);
const planDraft = reactive({ name: '晚间定时上下架', time: '20:00' });
function addPlan() {
  plans.value.push({ id: Date.now(), name: planDraft.name || '自定义定时计划', time: planDraft.time || '20:00', scope: '自定义账号范围 · 每日', on: true });
  showNewPlan.value = false;
  store.showToast('定时计划已创建并同步至任务中心', 'success');
}
function togglePlan(p: { on: boolean; name: string }) {
  p.on = !p.on;
  store.showToast(`「${p.name}」已${p.on ? '启用' : '停用'}`, 'success');
}

// ---- 设置 ----
const confirmReset = ref(false);
let resetTimer: ReturnType<typeof setTimeout> | null = null;
watch(
  () => ui.settingsOpen,
  (open) => {
    if (open) confirmReset.value = false;
  }
);
async function onNotifyToggle() {
  store.notifyEnabled = !store.notifyEnabled;
  if (store.notifyEnabled) {
    await sendLocalNotification('闲鱼工作台通知已开启', '后续风控预警、上下架回执将及时提醒您', true);
    store.showToast('本地通知已开启（若未弹窗请检查系统通知权限）', 'success');
  } else {
    store.showToast('已关闭推送通知', 'info');
  }
}
function doReset() {
  if (!confirmReset.value) {
    confirmReset.value = true;
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => (confirmReset.value = false), 3000);
    return;
  }
  store.resetDemoData();
  confirmReset.value = false;
  ui.settingsOpen = false;
}

// ---- 添加商品 ----
const prodDraft = reactive({ title: '', price: 499, accountId: 1, kind: 'camera', category: '数码 · 相机' });
const kindOptions = [
  { kind: 'camera', cat: '数码 · 相机' },
  { kind: 'headset', cat: '数码 · 耳机' },
  { kind: 'keyboard', cat: '数码 · 外设' },
  { kind: 'lamp', cat: '户外 · 露营' },
  { kind: 'monitor', cat: '数码 · 显示器' },
  { kind: 'figure', cat: '潮玩 · 模型' },
  { kind: 'coffee', cat: '家电 · 咖啡' },
  { kind: 'skate', cat: '出行 · 滑板' }
];
watch(
  () => ui.addProductOpen,
  (open) => {
    if (open) {
      prodDraft.accountId = ui.defaultProductAccountId || store.accounts[0]?.id || 1;
    }
  }
);
const onlineAccounts = computed(() => store.accounts.filter((a) => a.status !== 'offline' && a.status !== 'cooldown'));
const publishing = ref(false);
async function submitAddProduct() {
  if (!prodDraft.title.trim()) {
    store.showToast('请填写商品标题', 'warn');
    return;
  }
  publishing.value = true;
  await new Promise((r) => setTimeout(r, 800));
  const cat = kindOptions.find((k) => k.kind === prodDraft.kind)?.cat || '闲置好物';
  store.addProduct({ title: prodDraft.title, price: prodDraft.price, accountId: prodDraft.accountId, kind: prodDraft.kind, category: cat });
  prodDraft.title = '';
  publishing.value = false;
  ui.addProductOpen = false;
}

// ---- 实时画面 ----
const screenAccount = computed(() => (ui.screenAccountId ? store.accountById(ui.screenAccountId) : null));
const screenLogs = computed(() => store.logs.slice(0, 3));
</script>

<template>
  <BatchSheet />
  <ReloginModal />

  <Teleport to="body">
    <!-- 添加账号 -->
    <Transition name="fade">
      <div v-if="ui.addAccountOpen" class="backdrop dialog-wrap" @click.self="ui.addAccountOpen = false">
        <div class="dialog" role="dialog" aria-modal="true" aria-label="添加闲鱼账号">
          <div class="m-hd"><b>添加闲鱼账号</b><button class="m-x" @click="ui.addAccountOpen = false"><Icon name="close" :size="15" /></button></div>
          <label class="field-label">账号昵称</label>
          <input v-model="newAcc.nickname" class="field-input" placeholder="例如：数码优选二号店" maxlength="20" />
          <label class="field-label">选择分组</label>
          <div class="chip-wrap">
            <button v-for="g in accGroups" :key="g" type="button" class="chip" :class="{ 'chip-act': newAcc.group === g }" @click="newAcc.group = g">{{ g }}</button>
          </div>
          <div class="tip-blue">
            正式流程中，点击「授权接入」将下发扫码授权任务至空闲云手机，完成授权后自动绑定独立 IP 与设备指纹。演示环境将直接创建并绑定环境。
          </div>
          <button class="btn btn-y big-btn" :disabled="addingAcc" @click="submitAddAccount">
            {{ addingAcc ? '正在分配云手机环境…' : '授权接入账号' }}
          </button>
        </div>
      </div>
    </Transition>

    <!-- 风控详情 -->
    <Transition name="fade">
      <div v-if="ui.riskOpen" class="backdrop dialog-wrap" @click.self="ui.riskOpen = false">
        <div class="dialog" role="dialog" aria-modal="true" aria-label="风控详情">
          <div class="m-hd"><b>风控详情与处置</b><button class="m-x" @click="ui.riskOpen = false"><Icon name="close" :size="15" /></button></div>
          <template v-if="riskAccount">
            <div class="risk-banner" :class="{ off: riskAccount.status === 'offline' }">
              <b>{{ riskAccount.nickname }}</b>
              <span v-if="riskAccount.status === 'cooldown'">已触发滑块验证保护 · 当前剩余冷却约 {{ riskAccount.coolHoursLeft || 36 }} 小时</span>
              <span v-else>账号当前状态：{{ store.accountStatusBadge(riskAccount).text }}</span>
            </div>
            <div class="timeline">
              <div><i></i><span>浏览推荐页时检测到平台滑块验证弹窗</span></div>
              <div><i></i><span>执行引擎 200ms 内自动熔断，停止一切点击与滑动</span></div>
              <div><i></i><span>已写入 72h 冷却保护并推送 APP 强提醒</span></div>
              <div><i></i><span>会话凭证完整性校验通过（无需重新登录）</span></div>
            </div>
            <div class="stack-btns">
              <button class="btn" @click="openShot(riskAccount.nickname)"><Icon name="eye" :size="15" /> 查看触发时截图凭证</button>
              <button
                v-if="riskAccount.status === 'cooldown'"
                class="btn btn-y"
                :disabled="resuming"
                @click="doResumeCooldown"
              >
                {{ resuming ? '正在下发试跑指令…' : '确认账号正常 · 立即小流量试跑' }}
              </button>
              <button
                v-if="riskAccount.status === 'offline'"
                class="btn btn-y"
                @click="ui.riskOpen = false; openRelogin(riskAccount.id)"
              >
                去扫码重登
              </button>
            </div>
          </template>
        </div>
      </div>
    </Transition>

    <!-- 定时计划 -->
    <Transition name="fade">
      <div v-if="ui.plansOpen" class="backdrop" @click.self="ui.plansOpen = false">
        <div class="sheet">
          <div class="sheet-grabber"></div>
          <div class="m-hd"><b style="font-size: 17px">定时任务计划</b><button class="m-x" @click="ui.plansOpen = false"><Icon name="close" :size="15" /></button></div>
          <div class="plan-list">
            <div v-for="p in plans" :key="p.id" class="plan-item card">
              <div class="plan-time num">{{ p.time }}</div>
              <div class="plan-info">
                <b>{{ p.name }}</b>
                <small>{{ p.scope }}</small>
              </div>
              <SwitchToggle :value="p.on" @toggle="togglePlan(p)" />
            </div>
          </div>
          <div v-if="showNewPlan" class="new-plan card">
            <input v-model="planDraft.name" class="field-input" placeholder="计划名称" />
            <div style="display: flex; gap: 10px; margin-top: 8px">
              <input v-model="planDraft.time" type="time" class="field-input" style="flex: 1" />
              <button class="btn btn-y" style="height: 42px" @click="addPlan">保存</button>
            </div>
          </div>
          <button class="btn btn-d big-btn" @click="showNewPlan = !showNewPlan">{{ showNewPlan ? '收起' : '+ 新建定时计划' }}</button>
        </div>
      </div>
    </Transition>

    <!-- 参数设置 -->
    <Transition name="fade">
      <div v-if="ui.settingsOpen" class="backdrop" @click.self="ui.settingsOpen = false">
        <div class="sheet">
          <div class="sheet-grabber"></div>
          <div class="m-hd"><b style="font-size: 17px">任务与系统设置</b><button class="m-x" @click="ui.settingsOpen = false"><Icon name="close" :size="15" /></button></div>

          <div class="field-label">单次模拟浏览时长：<b class="num" style="color: var(--text)">{{ store.browseMinutes }} 分钟</b></div>
          <input type="range" min="10" max="60" step="5" v-model.number="store.browseMinutes" class="range" />

          <div class="field-label">单号每日任务上限：<b class="num" style="color: var(--text)">{{ store.dailyLimit }} 分钟</b></div>
          <input type="range" min="15" max="120" step="5" v-model.number="store.dailyLimit" class="range" />

          <div class="set-row">
            <div><b>任务完成推送本地通知</b><small>免费自签 IPA 也可使用，无需苹果开发者账号</small></div>
            <SwitchToggle :value="store.notifyEnabled" variant="green" @toggle="onNotifyToggle" />
          </div>

          <label class="field-label">云端后端接口地址（选填，预留对接）</label>
          <input v-model="store.serverUrl" class="field-input" placeholder="http://192.168.1.100:8080/api" />
          <div style="font-size: 11px; color: var(--muted); margin-top: 6px; line-height: 1.5">
            未填写地址时，APP 使用内置模拟调度引擎（账号、上下架、任务与消息全流程可真实交互体验）。
          </div>

          <button class="btn btn-y big-btn" style="margin-top: 16px" @click="ui.settingsOpen = false; store.showToast('设置已保存', 'success')">保存设置</button>
          <button class="btn big-btn" :style="{ marginTop: '9px', color: confirmReset ? '#fff' : '#DC2626', background: confirmReset ? '#DC2626' : '#fff', borderColor: confirmReset ? '#DC2626' : '#FECACA' }" @click="doReset">
            {{ confirmReset ? '再次点击确认清空并恢复演示数据' : '重置演示数据' }}
          </button>
        </div>
      </div>
    </Transition>

    <!-- 发布新商品 -->
    <Transition name="fade">
      <div v-if="ui.addProductOpen" class="backdrop" @click.self="ui.addProductOpen = false">
        <div class="sheet">
          <div class="sheet-grabber"></div>
          <div class="m-hd"><b style="font-size: 17px">发布新商品</b><button class="m-x" @click="ui.addProductOpen = false"><Icon name="close" :size="15" /></button></div>
          <label class="field-label">商品标题</label>
          <input v-model="prodDraft.title" class="field-input" placeholder="输入闲置商品标题与成色" maxlength="40" />
          <label class="field-label">出售价格（元）</label>
          <input v-model.number="prodDraft.price" type="number" min="0" class="field-input" placeholder="例如：399" />
          <label class="field-label">发布至账号</label>
          <select v-model.number="prodDraft.accountId" class="field-input">
            <option v-for="a in onlineAccounts" :key="a.id" :value="a.id">{{ a.nickname }}（在售 {{ store.productCountOfAccount(a.id) }} 件）</option>
          </select>
          <label class="field-label">商品主图样式（演示）</label>
          <div class="kind-grid">
            <button
              v-for="k in kindOptions"
              :key="k.kind"
              type="button"
              class="kind-btn"
              :class="{ on: prodDraft.kind === k.kind }"
              @click="prodDraft.kind = k.kind; prodDraft.category = k.cat"
            >
              <ProductThumb :kind="k.kind" :size="40" />
            </button>
          </div>
          <button class="btn btn-y big-btn" :disabled="publishing" @click="submitAddProduct">
            {{ publishing ? '正在提交云手机发布…' : '提交发布并上架' }}
          </button>
        </div>
      </div>
    </Transition>

    <!-- 云手机实时画面 -->
    <Transition name="fade">
      <div v-if="ui.screenOpen" class="backdrop dialog-wrap" @click.self="ui.screenOpen = false">
        <div class="dialog" style="background: #17191E; color: #fff; border: none">
          <div class="m-hd">
            <b style="color: #FFD500">云手机实时画面 · {{ screenAccount?.dev || 'CP-01' }}</b>
            <button class="m-x" style="background: rgba(255,255,255,.12); color: #fff" @click="ui.screenOpen = false"><Icon name="close" :size="15" /></button>
          </div>
          <div style="font-size: 12px; color: #B6C0D2; margin-bottom: 12px">
            {{ screenAccount?.nickname }} · 低延迟投屏预览（演示渲染画面）
          </div>
          <div class="sim-phone">
            <div class="sim-top">
              <span>闲鱼</span><span class="sim-search">耳机 / 相机</span>
            </div>
            <div class="sim-viewport">
              <div class="sim-scroll">
                <template v-for="n in 2" :key="n">
                  <div class="sim-grid">
                    <div v-for="(c, idx) in ['#FEF3C7', '#DBEAFE', '#DCFCE7', '#FCE7F3', '#E0E7FF', '#FFEDD5']" :key="idx" class="sim-card">
                      <div class="sim-img" :style="{ background: c }"></div>
                      <div class="sim-line"></div>
                      <div class="sim-price">¥{{ 199 + idx * 120 }}</div>
                    </div>
                  </div>
                </template>
              </div>
              <div class="sim-finger"></div>
            </div>
            <div class="sim-toast">无障碍自动化执行中</div>
          </div>
          <div class="sim-log-box">
            <div v-for="(l, i) in screenLogs" :key="i" class="num">{{ l }}</div>
          </div>
          <button
            v-if="screenAccount?.status === 'running'"
            class="btn btn-y big-btn"
            style="margin-top: 12px"
            @click="store.pauseAccount(screenAccount.id); ui.screenOpen = false"
          >
            暂停该账号任务
          </button>
        </div>
      </div>
    </Transition>

    <!-- 风控截图凭证 -->
    <Transition name="fade">
      <div v-if="ui.shotOpen" class="backdrop dialog-wrap" @click.self="ui.shotOpen = false">
        <div class="dialog" role="dialog" aria-modal="true" aria-label="风控截图凭证">
          <div class="m-hd"><b>触发风控截图凭证</b><button class="m-x" @click="ui.shotOpen = false"><Icon name="close" :size="15" /></button></div>
          <div class="shot-img">
            <div class="shot-status">闲鱼 · 推荐页</div>
            <div class="shot-sk">
              <div></div><div></div><div></div><div></div>
            </div>
            <div class="captcha-mask">
              <div class="captcha-box">
                <b>安全验证</b>
                <p>请按住滑块，拖动到最右方</p>
                <div class="captcha-track"><span>»</span></div>
              </div>
            </div>
          </div>
          <div class="shot-meta">
            <div><span>所属账号</span><b>{{ ui.shotTitle }}</b></div>
            <div><span>触发时间</span><b class="num">09:39:05.214</b></div>
            <div><span>触发步骤</span><b>步骤 2/5 · 模拟浏览推荐流</b></div>
            <div><span>处置动作</span><b style="color: #DC2626">已自动熔断停机 · 未做二次点击</b></div>
          </div>
          <button class="btn btn-y big-btn" @click="ui.shotOpen = false">我知道了</button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.m-hd { display: flex; align-items: center; justify-content: space-between; font-size: 16px; margin-bottom: 4px; }
.m-x { width: 28px; height: 28px; border-radius: 50%; background: #F1F3F7; color: #64748B; display: flex; align-items: center; justify-content: center; }
.big-btn { width: 100%; height: 46px; font-size: 14px; margin-top: 16px; }
.chip-wrap { display: flex; flex-wrap: wrap; gap: 8px; }
.tip-blue { margin-top: 14px; background: #EFF6FF; border-radius: 10px; padding: 10px 12px; font-size: 12px; color: #1D4ED8; line-height: 1.55; }
.risk-banner { margin-top: 12px; background: #FEF2F2; border: 1px solid #FECACA; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 5px; color: #B91C1C; font-size: 12px; }
.risk-banner b { font-size: 15px; }
.risk-banner.off { background: #FFFBEB; border-color: #FDE68A; color: #92400E; }
.timeline { margin-top: 12px; display: flex; flex-direction: column; gap: 10px; }
.timeline div { display: flex; align-items: center; gap: 9px; font-size: 12px; color: var(--text-2); }
.timeline i { width: 7px; height: 7px; border-radius: 50%; background: #F59E0B; flex-shrink: 0; }
.stack-btns { margin-top: 16px; display: flex; flex-direction: column; gap: 9px; }
.stack-btns .btn { height: 42px; font-size: 13.5px; }
.sheet-grabber { width: 38px; height: 5px; border-radius: 99px; background: #D5DBE5; margin: 10px auto 14px; }
.plan-list { margin-top: 12px; display: flex; flex-direction: column; gap: 10px; }
.plan-item { padding: 13px 12px; display: flex; align-items: center; gap: 12px; }
.plan-time { font-size: 17px; font-weight: 800; color: var(--text); }
.plan-info { flex: 1; display: flex; flex-direction: column; }
.plan-info b { font-size: 13.5px; }
.plan-info small { font-size: 11px; color: var(--muted); margin-top: 3px; }
.new-plan { margin-top: 10px; padding: 12px; }
.range { width: 100%; accent-color: #F5C400; }
.set-row { display: flex; align-items: center; justify-content: space-between; margin-top: 16px; padding: 12px; background: #F8FAFC; border-radius: 11px; }
.set-row b { font-size: 13px; display: block; }
.set-row small { font-size: 10.5px; color: var(--muted); display: block; margin-top: 3px; }
.kind-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 2px; }
.kind-btn { padding: 6px; border-radius: 11px; border: 2px solid #EEF0F5; display: flex; align-items: center; justify-content: center; background: #fff; }
.kind-btn.on { border-color: #F5C400; background: #FFFBEB; }
.sim-phone { width: 196px; height: 366px; background: #F4F6FA; border-radius: 24px; border: 5px solid #2F3544; margin: 0 auto; overflow: hidden; position: relative; color: #17191E; }
.sim-top { background: #FFD500; padding: 10px 10px 8px; font-size: 11px; font-weight: 800; display: flex; align-items: center; justify-content: space-between; }
.sim-search { background: rgba(255,255,255,.7); border-radius: 99px; font-size: 8px; padding: 3px 8px; font-weight: 600; color: #5C4A00; }
.sim-viewport { position: relative; height: 306px; overflow: hidden; }
.sim-scroll { animation: scrollLoop 9s linear infinite; }
@keyframes scrollLoop { 0% { transform: translateY(0); } 50% { transform: translateY(-195px); } 100% { transform: translateY(0); } }
.sim-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 7px; }
.sim-card { background: #fff; border-radius: 6px; padding: 4px; }
.sim-img { height: 48px; border-radius: 4px; }
.sim-line { height: 5px; background: #E2E8F0; border-radius: 3px; margin: 5px 0 4px; width: 85%; }
.sim-price { font-size: 9px; font-weight: 800; color: #EA580C; }
.sim-finger { position: absolute; width: 26px; height: 26px; border-radius: 50%; background: rgba(37, 99, 235, .28); border: 2px solid rgba(37, 99, 235, .75); animation: touchMove 3.2s ease-in-out infinite; }
@keyframes touchMove {
  0% { left: 30px; top: 210px; transform: scale(1); }
  40% { left: 125px; top: 110px; transform: scale(.85); }
  70% { left: 55px; top: 150px; transform: scale(.85); }
  100% { left: 30px; top: 210px; transform: scale(1); }
}
.sim-toast { position: absolute; bottom: 8px; left: 12px; right: 12px; text-align: center; font-size: 9px; font-weight: 700; background: rgba(23,25,30,.85); color: #FFD500; border-radius: 99px; padding: 4px 0; }
.sim-log-box { margin-top: 12px; background: rgba(255,255,255,.07); border-radius: 10px; padding: 9px 10px; font-size: 10.5px; color: #A5F3FC; line-height: 1.65; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.shot-img { margin-top: 12px; height: 270px; background: #F1F5F9; border-radius: 12px; border: 1px solid #E2E8F0; position: relative; overflow: hidden; }
.shot-status { background: #FFD500; padding: 8px 12px; font-size: 12px; font-weight: 800; }
.shot-sk { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 10px; }
.shot-sk div { height: 78px; background: #E2E8F0; border-radius: 8px; }
.captcha-mask { position: absolute; inset: 0; background: rgba(15,23,42,.38); display: flex; align-items: center; justify-content: center; }
.captcha-box { width: 210px; background: #fff; border-radius: 12px; padding: 14px; box-shadow: 0 10px 30px rgba(0,0,0,.2); }
.captcha-box b { font-size: 13px; }
.captcha-box p { font-size: 11px; color: var(--muted); margin: 6px 0 10px; }
.captcha-track { height: 30px; background: #E2E8F0; border-radius: 6px; position: relative; }
.captcha-track span { position: absolute; left: 2px; top: 2px; bottom: 2px; width: 42px; background: #fff; border-radius: 5px; display: flex; align-items: center; justify-content: center; font-weight: 900; color: #64748B; box-shadow: 0 1px 3px rgba(0,0,0,.15); }
.shot-meta { margin: 12px 0 0; display: flex; flex-direction: column; gap: 8px; font-size: 12px; }
.shot-meta div { display: flex; justify-content: space-between; }
.shot-meta span { color: var(--muted); }
</style>
