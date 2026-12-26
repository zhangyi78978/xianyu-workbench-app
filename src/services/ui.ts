import { reactive } from 'vue';

/** 全局弹窗状态（在 App.vue 统一挂载一次，任意页面可触发） */
export const ui = reactive({
  reloginOpen: false,
  reloginAccountId: null as number | null,
  addAccountOpen: false,
  riskOpen: false,
  riskAccountId: null as number | null,
  settingsOpen: false,
  plansOpen: false,
  addProductOpen: false,
  defaultProductAccountId: null as number | null,
  screenOpen: false,
  screenAccountId: null as number | null,
  shotOpen: false,
  shotTitle: '',
  batchOpen: false,
  batchTarget: 'off' as 'selling' | 'off',
  selectedProductIds: [] as number[]
});

export function openBatch(target: 'selling' | 'off', ids: number[]) {
  ui.batchTarget = target;
  if (ids.length) ui.selectedProductIds = Array.from(new Set(ids));
  ui.batchOpen = true;
}

export function openRelogin(accountId?: number | null) {
  ui.reloginAccountId = accountId ?? null;
  ui.reloginOpen = true;
}

export function openRisk(accountId?: number | null) {
  ui.riskAccountId = accountId ?? null;
  ui.riskOpen = true;
}

export function openLiveScreen(accountId: number) {
  ui.screenAccountId = accountId;
  ui.screenOpen = true;
}
