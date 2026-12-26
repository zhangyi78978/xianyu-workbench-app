import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { Preferences } from '@capacitor/preferences';
import type { Account, AccountStatus, AppMessage, MessageType, PersistedState, Product, ProductStatus, ToastPayload } from '../types';
import { sendLocalNotification } from '../services/native';

const STORAGE_KEY = 'xy_workbench_state_v1';
export const STEP_NAMES = ['签到领币', '模拟浏览', '宝贝擦亮', '真实互动', '结果上报'];

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function nowHM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function nowHMS(): string {
  const d = new Date();
  return `${nowHM()}:${String(d.getSeconds()).padStart(2, '0')}`;
}

const PALETTE = [
  ['#DBEAFE', '#1D4ED8'], ['#DCFCE7', '#15803D'], ['#F3E8FF', '#7E22CE'],
  ['#FEF3C7', '#B45309'], ['#E0F2FE', '#0369A1'], ['#FCE7F3', '#BE185D']
];

const GROUPS = ['数码矩阵', '自用主号', '闲置百货', '新号养号期'];
const DEV_IPS = [
  ['云手机 CP-01', '杭州 · 电信'], ['云手机 CP-02', '杭州 · 电信'], ['本地模拟器 #03', '上海 · 联通'],
  ['云手机 CP-07', '深圳 · 移动'], ['云手机 CP-12', '广州 · 移动'], ['云手机 CP-15', '成都 · 电信'],
  ['云手机 CP-18', '北京 · 联通'], ['云手机 CP-21', '南京 · 电信'], ['云手机 CP-25', '武汉 · 移动']
];

function buildInitialAccounts(): Account[] {
  const base: Account[] = [
    { id: 1, nickname: '数码优选阿杰', tag: '鱼小铺 L5', xianyuId: 'xy_88291034', ch: '阿', bg: '#DBEAFE', col: '#1D4ED8', group: '数码矩阵', dev: '云手机 CP-01', ip: '杭州 · 电信', score: 96, yuli: 782, credit: '极好', status: 'running', autoTask: true, taskDone: 3, taskTotal: 5, stepIndex: 1, note: '正在模拟浏览 · 已执行 18m', soldCount: 0 },
    { id: 2, nickname: '露营装备小铺', tag: '鱼小铺 L4', xianyuId: 'xy_66019482', ch: '露', bg: '#DCFCE7', col: '#15803D', group: '闲置百货', dev: '云手机 CP-02', ip: '杭州 · 电信', score: 92, yuli: 745, credit: '极好', status: 'online', autoTask: true, taskDone: 5, taskTotal: 5, stepIndex: 5, note: '今日擦亮已完成 · 下次 19:50', soldCount: 0 },
    { id: 3, nickname: '橘子家的闲置', tag: '普通账号', xianyuId: 'xy_55102938', ch: '橘', bg: '#FEE2E2', col: '#DC2626', group: '自用主号', dev: '本地模拟器 #03', ip: '上海 · 联通', score: 71, yuli: 580, credit: '优秀', status: 'offline', autoTask: false, taskDone: 1, taskTotal: 5, stepIndex: 1, note: '任务已安全挂起 · 10 分钟前', soldCount: 0 },
    { id: 4, nickname: '老陈严选百货', tag: '鱼小铺 L3', xianyuId: 'xy_99301827', ch: '陈', bg: '#FFEDD5', col: '#C2410C', group: '闲置百货', dev: '云手机 CP-07', ip: '深圳 · 移动', score: 64, yuli: 612, credit: '优秀', status: 'cooldown', autoTask: false, taskDone: 0, taskTotal: 5, stepIndex: 0, note: '滑块验证触发熔断 · 已推送通知', coolHoursLeft: 41, soldCount: 0 },
    { id: 5, nickname: '阿凯的相机铺', tag: '新号第 5 天', xianyuId: 'xy_77456210', ch: '凯', bg: '#F3E8FF', col: '#7E22CE', group: '新号养号期', dev: '云手机 CP-12', ip: '广州 · 移动', score: 88, yuli: 460, credit: '良好', status: 'online', autoTask: true, taskDone: 4, taskTotal: 4, stepIndex: 5, note: '新号轻量计划已完成', soldCount: 0 },
    { id: 6, nickname: '木木杂货铺', tag: '鱼小铺 L2', xianyuId: 'xy_33881290', ch: '木', bg: '#F1F5F9', col: '#475569', group: '闲置百货', dev: '云手机 CP-15', ip: '成都 · 电信', score: 90, yuli: 705, credit: '极好', status: 'running', autoTask: true, taskDone: 2, taskTotal: 5, stepIndex: 2, note: '宝贝擦亮中 · 已完成 6/12', soldCount: 0 }
  ];
  const names = ['星辰数码小店', '飞鸟闲置屋', '七七杂货铺', '南山好物集', '阿哲的外设店', '橙子二手数码', '清风露营社', '老周的书桌', '甜橘手作屋', '云边相机行', '大白闲置铺', '小鹿潮玩店', '苏北数码仓', '海棠优选阁', '青禾杂货铺', '逆光耳机铺', '旧城时光馆', '小熊家居铺', '小满电器店', '麦田手办社', '南山茶具坊', '简木生活馆', '拾光相机屋', '晴川百货铺', '晚风闲置店', '北辰数码屋'];
  for (let i = 0; i < 26; i++) {
    const id = 7 + i;
    const status: AccountStatus = i === 12 ? 'cooldown' : i % 5 === 0 ? 'running' : 'online';
    const pal = PALETTE[i % PALETTE.length];
    const devIp = DEV_IPS[(i + 3) % DEV_IPS.length];
    base.push({
      id,
      nickname: names[i],
      tag: i % 3 === 0 ? '鱼小铺 L2' : i % 3 === 1 ? '鱼小铺 L3' : '普通账号',
      xianyuId: `xy_${32010000 + id * 7919}`,
      ch: names[i][0],
      bg: pal[0],
      col: pal[1],
      group: GROUPS[i % GROUPS.length],
      dev: devIp[0].replace(/01|02|07|12|15/, String(8 + (i % 20)).padStart(2, '0')),
      ip: devIp[1],
      score: 80 + ((i * 7) % 18),
      yuli: 520 + ((i * 31) % 260),
      credit: i % 3 === 0 ? '极好' : '优秀',
      status,
      autoTask: status !== 'cooldown',
      taskDone: status === 'running' ? 2 : 5,
      taskTotal: 5,
      stepIndex: status === 'running' ? 2 : 5,
      note: status === 'cooldown' ? '频控提示冷却中 · 剩余 36h' : status === 'running' ? '正在执行日常活跃计划' : '今日养号计划已完成',
      coolHoursLeft: status === 'cooldown' ? 36 : undefined,
      soldCount: 0
    });
  }
  // 凑齐正常 29 / 冷却 2 / 掉线 1：base 当前 offline=1, cooldown=2 (id4, id19)
  return base;
}

const PRODUCT_SEED: Array<[string, string, string, number, string, number, ProductStatus]> = [
  ['索尼 A6000 微单套机 95新', '数码 · 相机', 'camera', 1850, '2.4w', 86, 'selling'],
  ['索尼 WH-1000XM4 降噪耳机', '数码 · 耳机', 'headset', 1199, '1.8w', 54, 'selling'],
  ['富士拍立得 mini90 黑色', '数码 · 相机', 'camera', 699, '9820', 41, 'selling'],
  ['Keychron K8 Pro 机械键盘', '数码 · 外设', 'keyboard', 368, '6412', 23, 'off'],
  ['Naturehike 露营氛围灯', '户外 · 露营', 'lamp', 89, '1.1w', 67, 'selling'],
  ['戴尔 U2720QM 4K 显示器', '数码 · 显示器', 'monitor', 2100, '3104', 5, 'selling'],
  ['德龙意式半自动咖啡机', '家电 · 咖啡', 'coffee', 899, '0', 0, 'draft'],
  ['万代 MG 卡版飞翼零式高达', '潮玩 · 模型', 'figure', 289, '4520', 19, 'selling'],
  ['Ninebot 九号电动滑板车', '出行 · 滑板', 'skate', 1450, '8900', 33, 'selling'],
  ['索尼 ZV-1 卡片vlog相机', '数码 · 相机', 'camera', 2699, '1.5w', 62, 'selling'],
  ['漫步者头戴蓝牙耳机 W820NB', '数码 · 耳机', 'headset', 269, '7600', 48, 'selling'],
  ['Leobog Hi75 铝坨坨键盘', '数码 · 外设', 'keyboard', 299, '4320', 31, 'selling'],
  ['牧高笛折叠露营灯 PRO', '户外 · 露营', 'lamp', 128, '5600', 42, 'selling'],
  ['明基 BenQ 护眼显示器 27寸', '数码 · 显示器', 'monitor', 1580, '2200', 12, 'off'],
  ['手冲咖啡壶套装 鹅颈壶', '家电 · 咖啡', 'coffee', 139, '3900', 28, 'selling'],
  ['泡泡玛特 MOLLY 手办摆件', '潮玩 · 模型', 'figure', 159, '8200', 75, 'selling'],
  ['小米滑板车 1S 9成新', '出行 · 滑板', 'skate', 980, '6700', 25, 'off'],
  ['佳能 EOS M50 微单 白色', '数码 · 相机', 'camera', 3299, '3.2w', 108, 'selling'],
  ['AirPods Pro 2 降噪耳机', '数码 · 耳机', 'headset', 1399, '5.6w', 210, 'selling'],
  ['RK R87 客制化机械键盘', '数码 · 外设', 'keyboard', 219, '5300', 39, 'selling'],
  ['黑鹿户外充气氛围灯', '户外 · 露营', 'lamp', 69, '1800', 16, 'draft'],
  ['AOC 27寸 2K 高刷显示器', '数码 · 显示器', 'monitor', 799, '4900', 30, 'selling'],
  ['摩卡壶双阀家用咖啡壶', '家电 · 咖啡', 'coffee', 168, '2700', 22, 'selling'],
  ['万代 RG 牛高达拼装模型', '潮玩 · 模型', 'figure', 245, '6100', 44, 'selling'],
  ['Ninebot 电动滑板车 F25', '出行 · 滑板', 'skate', 1099, '3400', 18, 'selling'],
  ['理光 GR3 街拍口袋相机', '数码 · 相机', 'camera', 5899, '1.9w', 156, 'selling'],
  ['BOSE QC45 无线消噪耳机', '数码 · 耳机', 'headset', 1299, '9800', 52, 'off'],
  ['VGN V98pro 机械键盘', '数码 · 外设', 'keyboard', 329, '7800', 61, 'selling'],
  ['山力士户外营地灯 超长续航', '户外 · 露营', 'lamp', 158, '4100', 35, 'selling'],
  ['LG 27GP850 电竞显示器', '数码 · 显示器', 'monitor', 1350, '6600', 29, 'selling'],
  ['泰摩栗子手摇磨豆机', '家电 · 咖啡', 'coffee', 320, '5200', 48, 'selling'],
  ['GSC 粘土人手办 初音未来', '潮玩 · 模型', 'figure', 198, '7300', 83, 'off'],
  ['DBH 专业双翘滑板套装', '出行 · 滑板', 'skate', 368, '2900', 27, 'selling'],
  ['奥林巴斯 PEN 微单套机', '数码 · 相机', 'camera', 2380, '8200', 59, 'selling'],
  ['JBL FLIP6 蓝牙便携音箱', '数码 · 耳机', 'headset', 599, '4300', 26, 'selling'],
  ['阿米洛静电容机械键盘', '数码 · 外设', 'keyboard', 680, '5100', 38, 'off']
];

function buildInitialProducts(accounts: Account[]): Product[] {
  return PRODUCT_SEED.map(([title, category, kind, price, views, wants, status], idx) => ({
    id: 1001 + idx,
    title,
    category,
    // 前 3 件默认勾选商品分给两个正常账号（方便首次体验批量操作），其余均匀分配
    accountId: accounts[idx < 3 ? idx % 2 : idx % accounts.length].id,
    price,
    views,
    wants,
    status,
    polishedAt: status === 'off' ? '昨天 21:00' : status === 'draft' ? '—' : '09:30',
    kind
  }));
}

function buildInitialMessages(): AppMessage[] {
  return [
    {
      id: 1, type: 'risk', title: '风控熔断强提醒',
      body: '「老陈严选百货」浏览时出现滑块验证，系统已立即停机并开启 72h 冷却保护，未造成进一步限制。',
      time: '09:39', read: false, accountId: 4
    },
    {
      id: 2, type: 'auth', title: '登录失效 · 一键扫码重登',
      body: '「橘子家的闲置」登录态已过期，养号任务已自动挂起，请使用闲鱼 APP 扫码恢复会话。',
      time: '09:31', read: false, accountId: 3
    },
    {
      id: 3, type: 'listing', title: '批量下架执行成功',
      body: '你远程提交的 12 件商品已全部下架成功，用时 3m24s。',
      time: '09:28', read: true, accountId: 1
    },
    {
      id: 4, type: 'report', title: '昨日活跃养成报告',
      body: '30 个计划账号达标率 93.8%，矩阵平均活跃分提升 +2.4 分。',
      time: '08:00', read: true
    }
  ];
}

export const useWorkbenchStore = defineStore('workbench', () => {
  const accounts = ref<Account[]>(buildInitialAccounts());
  const products = ref<Product[]>(buildInitialProducts(accounts.value));
  const messages = ref<AppMessage[]>(buildInitialMessages());
  const globalEngine = ref(true);
  const notifyEnabled = ref(true);
  const serverUrl = ref('');
  const doneBatches = ref(28);
  const browseMinutes = ref(25);
  const dailyLimit = ref(45);

  const toast = ref<(ToastPayload & { id: number }) | null>(null);
  const logs = ref<string[]>([
    '[09:41:20] [CP-02] 宝贝擦亮成功：剩余 4 件排队中',
    '[09:41:26] [CP-12] 新号轻量计划已完成，上报活跃凭证',
    '[09:41:32] [CP-01] 模拟滑动至第 4 屏 · 停留 4.2s…'
  ]);
  const liveElapsed = ref(18 * 60 + 24);
  const stepProgress = ref(72);
  let timer: ReturnType<typeof setInterval> | null = null;
  let tickCount = 0;
  let loaded = false;

  // ---------- 计算属性 ----------
  const offlineCount = computed(() => accounts.value.filter((a) => a.status === 'offline').length);
  const cooldownCount = computed(() => accounts.value.filter((a) => a.status === 'cooldown').length);
  const runningCount = computed(() => accounts.value.filter((a) => a.status === 'running').length);
  const normalCount = computed(() => accounts.value.length - offlineCount.value - cooldownCount.value);
  const onlineRate = computed(() => accounts.value.length ? Math.round((normalCount.value / accounts.value.length) * 1000) / 10 : 0);

  const avgScore = computed(() => {
    if (!accounts.value.length) return '0.0';
    const sum = accounts.value.reduce((s, a) => s + a.score, 0);
    return (sum / accounts.value.length).toFixed(1);
  });
  const onSaleCount = computed(() => products.value.filter((p) => p.status === 'selling').length);
  const offCount = computed(() => products.value.filter((p) => p.status === 'off').length);
  const draftCount = computed(() => products.value.filter((p) => p.status === 'draft').length);
  const unreadCount = computed(() => messages.value.filter((m) => !m.read).length);

  const mainRunningAccount = computed(() => {
    return accounts.value.find((a) => a.status === 'running') || null;
  });

  // ---------- 工具方法 ----------
  function showToast(text: string, type: ToastPayload['type'] = 'info') {
    toast.value = { text, type, id: Date.now() + Math.random() };
  }

  function pushMessage(type: MessageType, title: string, body: string, accountId?: number) {
    messages.value.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      type, title, body,
      time: nowHM(),
      read: false,
      accountId
    });
  }

  function pushLog(text: string, dev = 'CP-01') {
    logs.value.unshift(`[${nowHMS()}] [${dev}] ${text}`);
    if (logs.value.length > 50) logs.value.length = 50;
  }

  function accountById(id: number) {
    return accounts.value.find((a) => a.id === id);
  }

  function productCountOfAccount(id: number) {
    return products.value.filter((p) => p.accountId === id && p.status === 'selling').length;
  }

  function accountStatusBadge(a: Account): { text: string; cls: string } {
    if (a.status === 'offline') return { text: '登录失效', cls: 'b-red' };
    if (a.status === 'cooldown') return { text: '风控冷却中', cls: 'b-orange' };
    if (!globalEngine.value && a.autoTask) return { text: '引擎已暂停', cls: 'b-gray' };
    if (a.status === 'running') return { text: '养号执行中', cls: 'b-blue' };
    if (a.status === 'queued') return { text: '排队待执行', cls: 'b-gray' };
    if (a.tag.includes('新号')) return { text: '新号保护期', cls: 'b-purple' };
    return { text: '在线正常', cls: 'b-green' };
  }

  // ---------- 持久化 ----------
  async function init() {
    try {
      const { value } = await Preferences.get({ key: STORAGE_KEY });
      if (value) {
        const s = JSON.parse(value) as Partial<PersistedState>;
        if (Array.isArray(s.accounts) && s.accounts.length) accounts.value = s.accounts;
        if (Array.isArray(s.products) && s.products.length) products.value = s.products;
        if (Array.isArray(s.messages)) messages.value = s.messages;
        if (typeof s.globalEngine === 'boolean') globalEngine.value = s.globalEngine;
        if (typeof s.notifyEnabled === 'boolean') notifyEnabled.value = s.notifyEnabled;
        if (typeof s.serverUrl === 'string') serverUrl.value = s.serverUrl;
        if (typeof s.doneBatches === 'number') doneBatches.value = s.doneBatches;
        if (typeof s.browseMinutes === 'number') browseMinutes.value = s.browseMinutes;
        if (typeof s.dailyLimit === 'number') dailyLimit.value = s.dailyLimit;
      }
    } catch (e) {
      console.warn('[Preferences] load failed, use defaults:', e);
    }
    loaded = true;
    watch(
      [accounts, products, messages, globalEngine, notifyEnabled, serverUrl, doneBatches, browseMinutes, dailyLimit],
      async () => {
        if (!loaded) return;
        const data: PersistedState = {
          accounts: accounts.value,
          products: products.value,
          messages: messages.value.slice(0, 80),
          globalEngine: globalEngine.value,
          notifyEnabled: notifyEnabled.value,
          serverUrl: serverUrl.value,
          doneBatches: doneBatches.value,
          browseMinutes: browseMinutes.value,
          dailyLimit: dailyLimit.value
        };
        try {
          await Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(data) });
        } catch (e) {
          console.warn('[Preferences] save failed:', e);
        }
      },
      { deep: true }
    );
    startSimulationLoop();
  }

  async function resetDemoData() {
    accounts.value = buildInitialAccounts();
    products.value = buildInitialProducts(accounts.value);
    messages.value = buildInitialMessages();
    globalEngine.value = true;
    doneBatches.value = 28;
    liveElapsed.value = 18 * 60 + 24;
    stepProgress.value = 72;
    try {
      await Preferences.remove({ key: STORAGE_KEY });
    } catch { /* ignore */ }
    showToast('演示数据已恢复初始状态', 'success');
  }

  // ---------- 账号操作 ----------
  async function toggleAccountAuto(id: number) {
    const a = accountById(id);
    if (!a) return;
    if (a.status === 'offline') {
      showToast('该账号登录已失效，请先扫码重登', 'warn');
      openReloginHint(a.id);
      return;
    }
    if (a.status === 'cooldown') {
      showToast('风控冷却期间不可开启自动任务', 'warn');
      return;
    }
    a.autoTask = !a.autoTask;
    if (!a.autoTask && a.status === 'running') {
      a.status = 'online';
      a.note = '已手动关闭自动养号';
    } else if (a.autoTask) {
      a.status = globalEngine.value ? 'running' : 'queued';
      a.note = globalEngine.value ? '已加入自动养号执行队列' : '全局引擎暂停中，待恢复后执行';
    }
    showToast(`${a.nickname}：自动养号已${a.autoTask ? '开启' : '关闭'}`, 'success');
  }

  function openReloginHint(id: number) {
    // 由调用方打开重登弹窗；此处只触发自定义事件解耦
    window.dispatchEvent(new CustomEvent('xy-open-relogin', { detail: { accountId: id } }));
  }

  async function reloginAccount(id: number, credentialHint?: string) {
    const a = accountById(id);
    if (!a) return false;
    await sleep(900);
    a.autoTask = true;
    a.taskDone = Math.max(1, a.taskDone);
    a.stepIndex = 1;
    a.status = globalEngine.value ? 'running' : 'queued';
    a.note = globalEngine.value ? '重登成功 · 已重新加入养号队列' : '重登成功 · 等待引擎启动';
    // 将该账号未读的掉线消息标记已读
    messages.value.forEach((m) => {
      if (m.type === 'auth' && m.accountId === id) m.read = true;
    });
    pushMessage('report', '账号登录态已恢复', `「${a.nickname}」${credentialHint ? '已通过扫码授权' : '已完成重新授权'}，自动养号任务已恢复运行。`, id);
    pushLog(`账号「${a.nickname}」重新登录成功，恢复任务队列`, a.dev.split(' ')[1] || 'CP-01');
    showToast(`「${a.nickname}」重登成功，已恢复养号`, 'success');
    await sendLocalNotification('闲鱼账号已恢复登录', `「${a.nickname}」登录态已更新，自动养号已恢复`, notifyEnabled.value);
    return true;
  }

  async function resumeCooldown(id: number) {
    const a = accountById(id);
    if (!a) return;
    await sleep(800);
    a.status = globalEngine.value ? 'running' : 'online';
    a.coolHoursLeft = undefined;
    a.autoTask = true;
    a.taskDone = 0;
    a.stepIndex = 0;
    a.note = '风控试跑恢复 · 小流量轻量执行中';
    messages.value.forEach((m) => {
      if (m.type === 'risk' && m.accountId === id) m.read = true;
    });
    pushMessage('report', '冷却解除 · 小流量试跑中', `「${a.nickname}」已开启轻量试跑计划（仅签到与短时浏览），无异常将逐步恢复权重。`, id);
    showToast('已解除冷却，进入小流量试跑模式', 'success');
  }

  function addAccount(payload: { nickname: string; group: string }) {
    const id = Math.max(...accounts.value.map((a) => a.id), 0) + 1;
    const pal = PALETTE[id % PALETTE.length];
    const devIp = DEV_IPS[id % DEV_IPS.length];
    const acc: Account = {
      id,
      nickname: payload.nickname.trim() || `新接入账号${id}`,
      tag: '普通账号',
      xianyuId: `xy_${Math.floor(10000000 + Math.random() * 89999999)}`,
      ch: (payload.nickname.trim() || '新')[0],
      bg: pal[0], col: pal[1],
      group: payload.group,
      dev: devIp[0], ip: devIp[1],
      score: 75, yuli: 480, credit: '良好',
      status: 'online', autoTask: true,
      taskDone: 0, taskTotal: payload.group === '新号养号期' ? 4 : 5,
      stepIndex: 0,
      note: '新授权接入 · 待执行首轮养号计划',
      soldCount: 0
    };
    accounts.value.unshift(acc);
    pushMessage('report', '新账号接入成功', `「${acc.nickname}」已完成授权绑定（${acc.group}），分配环境 ${acc.dev}。`, id);
    showToast(`账号「${acc.nickname}」添加成功`, 'success');
    return acc;
  }

  // ---------- 商品操作 ----------
  async function toggleProduct(id: number): Promise<boolean> {
    const p = products.value.find((x) => x.id === id);
    if (!p || p.operating) return false;
    const a = accountById(p.accountId);
    if (a && (a.status === 'offline' || a.status === 'cooldown')) {
      showToast(`账号「${a.nickname}」${a.status === 'offline' ? '登录失效' : '风控冷却中'}，操作被拦截`, 'error');
      pushMessage(a.status === 'offline' ? 'auth' : 'risk', '商品操作被安全拦截', `尝试对「${p.title}」执行上下架时，账号「${a.nickname}」处于不可执行状态，请先处理账号异常。`, a.id);
      if (a.status === 'offline') openReloginHint(a.id);
      return false;
    }
    const target: ProductStatus = p.status === 'selling' ? 'off' : 'selling';
    const actionLabel = target === 'selling' ? '上架' : '下架';
    p.operating = true;
    const queuedNote = a?.status === 'running' ? '（账号执行中，已排队等待）' : '';
    await sleep(850);
    p.status = target;
    if (target === 'selling') p.polishedAt = nowHM();
    p.operating = false;
    pushLog(`商品「${p.title.slice(0, 10)}…」已${actionLabel}${queuedNote}`, a?.dev.split(' ')[1] || 'CP-01');
    showToast(`「${p.title.slice(0, 12)}」${actionLabel}成功`, 'success');
    return true;
  }

  async function polishProduct(id: number) {
    const p = products.value.find((x) => x.id === id);
    if (!p) return;
    p.polishedAt = nowHM();
    showToast('已擦亮该商品，提升搜索曝光', 'success');
  }

  async function polishAllOnline() {
    const list = products.value.filter((p) => p.status === 'selling');
    list.forEach((p) => (p.operating = true));
    showToast(`正在擦亮 ${list.length} 件在售商品…`, 'info');
    await sleep(1600);
    const hm = nowHM();
    list.forEach((p) => {
      p.polishedAt = hm;
      p.operating = false;
    });
    pushLog(`一键擦亮完成：共擦亮 ${list.length} 件在售商品`);
    showToast(`${list.length} 件在售商品已全部擦亮！`, 'success');
  }

  async function batchOperate(
    ids: number[],
    target: ProductStatus,
    mode: 'now' | 'schedule' = 'now',
    scheduleTime = '20:00',
    pushNotice = true,
    silentToast = false
  ): Promise<{ success: number; failed: number }> {
    const label = target === 'selling' ? '上架' : '下架';
    const items = products.value.filter((p) => ids.includes(p.id));
    if (!items.length) {
      showToast('请先勾选需要操作的商品', 'warn');
      return { success: 0, failed: 0 };
    }
    if (mode === 'schedule') {
      await sleep(500);
      pushMessage('listing', `定时批量${label}已预约`, `已预约 ${items.length} 件商品于今天 ${scheduleTime} 自动执行${label}，届时将通过消息推送结果。`);
      showToast(`已加入定时计划：今天 ${scheduleTime} 执行`, 'success');
      return { success: items.length, failed: 0 };
    }
    items.forEach((p) => (p.operating = true));
    await sleep(1800);
    let success = 0;
    let failed = 0;
    const failedAccounts = new Set<string>();
    for (const p of items) {
      const a = accountById(p.accountId);
      if (!a || a.status === 'offline' || a.status === 'cooldown') {
        failed++;
        if (a) failedAccounts.add(`${a.nickname}（${a.status === 'offline' ? '掉线' : '冷却'}）`);
      } else {
        p.status = target;
        if (target === 'selling') p.polishedAt = nowHM();
        success++;
      }
      p.operating = false;
    }
    const body = success
      ? `${success} 件商品已成功${label}。${failed ? `另有 ${failed} 件因账号异常未执行：${Array.from(failedAccounts).join('、')}` : ''} 用时 3m12s。`
      : `所选商品所属账号均处于掉线或风控冷却状态，已全部保护性拦截。`;
    pushMessage(failed && !success ? 'risk' : 'listing', `批量${label}完成（${success}/${items.length}）`, body);
    pushLog(`批量${label}任务完成：成功 ${success}，失败 ${failed}`);
    if (!silentToast) {
      showToast(`批量${label}完成：成功 ${success} 件${failed ? `，失败 ${failed} 件` : ''}`, failed ? 'warn' : 'success');
    }
    if (pushNotice) {
      await sendLocalNotification(`批量${label}完成（${success}/${items.length}）`, body, notifyEnabled.value);
    }
    return { success, failed };
  }

  function addProduct(payload: { title: string; price: number; accountId: number; kind: string; category: string }) {
    const p: Product = {
      id: Math.max(...products.value.map((x) => x.id), 1000) + 1,
      title: payload.title.trim() || '未命名闲置好物',
      category: payload.category,
      accountId: payload.accountId,
      price: Number(payload.price) || 0,
      views: '0', wants: 0,
      status: 'selling',
      polishedAt: nowHM(),
      kind: payload.kind || 'camera'
    };
    products.value.unshift(p);
    pushMessage('listing', '新商品发布上架成功', `「${p.title}」已发布至账号「${accountById(p.accountId)?.nickname || ''}」，价格 ¥${p.price}。`, p.accountId);
    showToast('商品发布上架成功！', 'success');
    return p;
  }

  // ---------- 任务控制 ----------
  function setGlobalEngine(on: boolean) {
    globalEngine.value = on;
    if (on) {
      accounts.value.forEach((a) => {
        if (a.autoTask && (a.status === 'online' || a.status === 'queued') && a.taskDone < a.taskTotal) {
          a.status = 'queued';
        }
      });
      showToast('全局自动养号引擎已启动', 'success');
      pushLog('全局自动养号引擎已启动');
    } else {
      accounts.value.forEach((a) => {
        if (a.status === 'running') {
          a.status = 'online';
          a.note = '全局引擎暂停 · 保留当前进度';
        }
      });
      showToast('全局自动养号引擎已暂停', 'info');
      pushLog('全局自动养号引擎已被手动暂停');
    }
  }

  async function runNowBatch() {
    const candidates = accounts.value.filter((a) => a.autoTask && (a.status === 'online' || a.status === 'queued')).slice(0, 3);
    if (!candidates.length) {
      // 如果当前全在运行，则模拟加推擦亮批次
      showToast('已加推一轮宝贝擦亮任务，正在下发云手机…', 'info');
      pushLog('手动下发「一键擦亮加推批次」至执行队列');
      await sleep(1200);
      await polishAllOnline();
      return;
    }
    globalEngine.value = true;
    candidates.forEach((a) => {
      a.status = 'running';
      a.taskDone = 0;
      a.stepIndex = 0;
      a.note = '手动下发任务 · 正在初始化执行环境';
    });
    liveElapsed.value = 0;
    stepProgress.value = 5;
    pushLog(`手动触发「立即养号」：下发 ${candidates.length} 个账号至空闲云手机`);
    showToast(`已下发立即养号任务（${candidates.length} 个账号）`, 'success');
  }

  async function pauseAccount(id: number) {
    const a = accountById(id);
    if (!a || a.status !== 'running') return;
    a.status = 'queued';
    a.note = '已暂停执行 · 保留进度等待恢复';
    pushLog(`手动暂停账号「${a.nickname}」当前任务`, a.dev.split(' ')[1] || 'CP-01');
    showToast(`已暂停「${a.nickname}」的当前任务`, 'info');
  }

  function startSimulationLoop() {
    if (timer) return;
    timer = setInterval(() => {
      if (!globalEngine.value) return;
      tickCount++;
      liveElapsed.value += 3;
      stepProgress.value = (stepProgress.value + 2) % 98 || 60;

      const running = accounts.value.filter((a) => a.status === 'running');
      // 队列补充：保持有任务在跑
      if (running.length < 2) {
        const next = accounts.value.find((a) => a.status === 'queued' && a.autoTask)
          || accounts.value.find((a) => a.status === 'online' && a.autoTask && a.taskDone < a.taskTotal);
        if (next) {
          next.status = 'running';
          next.stepIndex = 0;
          next.taskDone = 0;
        }
      }
      // 每 10 秒推进一个养号步骤
      if (tickCount % 4 === 0) {
        const stepsShort = ['完成签到领币', '模拟浏览推荐页 25min', '擦亮全部在售宝贝', '收藏 3 件兴趣商品', '上传活跃凭证'];
        running.slice(0, 4).forEach((a) => {
          if (a.stepIndex < 5) {
            pushLog(a.stepIndex === 0 ? `「${a.nickname}」签到成功，鱼币 +5` : `「${a.nickname}」${stepsShort[a.stepIndex - 1] || '执行中'}`, a.dev.split(' ')[1] || 'CP-01');
          }
          a.stepIndex += 1;
          a.taskDone = Math.min(a.taskTotal, a.taskDone + 1);
          a.note = a.stepIndex < 5 ? `正在执行：${STEP_NAMES[a.stepIndex]}` : '本轮任务已完成';
          if (a.stepIndex >= 5) {
            a.status = 'online';
            a.score = Math.min(99, a.score + 1);
            doneBatches.value = Math.min(accounts.value.length, doneBatches.value + 1);
            pushLog(`「${a.nickname}」本轮养号完成，活跃分提升至 ${a.score}`, a.dev.split(' ')[1] || 'CP-01');
          }
        });
      } else if (tickCount % 2 === 0 && running.length) {
        const samples = ['滑动屏幕至第 3 屏 · 停留 3.6s', '点击进入详情页查看参数', '随机滑动评论区域 · 停留 5.1s', '返回推荐流继续浏览', '执行拟人化随机停顿 6.4s'];
        const a = running[tickCount % running.length];
        pushLog(`「${a.nickname.slice(0, 6)}」${samples[tickCount % samples.length]}`, a.dev.split(' ')[1] || 'CP-01');
      }
    }, 2500);
  }

  // ---------- 消息 ----------
  function markMessageRead(id: number) {
    const m = messages.value.find((x) => x.id === id);
    if (m) m.read = true;
  }

  function markAllRead() {
    messages.value.forEach((m) => (m.read = true));
    showToast('已全部标记为已读', 'success');
  }

  return {
    accounts, products, messages, globalEngine, notifyEnabled, serverUrl, doneBatches, browseMinutes, dailyLimit,
    toast, logs, liveElapsed, stepProgress, STEP_NAMES,
    offlineCount, cooldownCount, runningCount, normalCount, onlineRate, avgScore,
    onSaleCount, offCount, draftCount, unreadCount, mainRunningAccount,
    showToast, pushMessage, pushLog, accountById, productCountOfAccount, accountStatusBadge,
    init, resetDemoData, toggleAccountAuto, reloginAccount, resumeCooldown, addAccount,
    toggleProduct, polishProduct, polishAllOnline, batchOperate, addProduct,
    setGlobalEngine, runNowBatch, pauseAccount, markMessageRead, markAllRead
  };
});
