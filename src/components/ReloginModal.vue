<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useWorkbenchStore } from '../stores/workbench';
import { ui } from '../services/ui';
import { scanQrCode } from '../services/native';
import { qrSvg } from '../services/qr';
import Icon from './Icon.vue';

const store = useWorkbenchStore();
const selectedId = ref<number>(3);
const busy = ref(false);
const scanning = ref(false);
const scannedText = ref('');
const webTip = ref('');

watch(
  () => ui.reloginOpen,
  (open) => {
    if (open) {
      scannedText.value = '';
      webTip.value = '';
      busy.value = false;
      scanning.value = false;
      if (ui.reloginAccountId) {
        selectedId.value = ui.reloginAccountId;
      } else {
        const off = store.accounts.find((a) => a.status === 'offline');
        selectedId.value = off ? off.id : store.accounts[0]?.id || 1;
      }
    }
  }
);

const account = computed(() => store.accountById(selectedId.value));
const qrHtml = computed(() => qrSvg(`${selectedId.value}_${account.value?.xianyuId || ''}`, 92));

function close() {
  if (busy.value) return;
  ui.reloginOpen = false;
}

async function doRelogin(hint?: string) {
  if (busy.value || !account.value) return;
  busy.value = true;
  await store.reloginAccount(account.value.id, hint);
  busy.value = false;
  ui.reloginOpen = false;
}

async function startCameraScan() {
  if (scanning.value || busy.value) return;
  scanning.value = true;
  webTip.value = '';
  const res = await scanQrCode();
  scanning.value = false;
  if (res.ok && res.text) {
    scannedText.value = res.text;
    await doRelogin(res.text);
    return;
  }
  if (res.reason === 'cancel' || res.reason === 'empty') {
    store.showToast('已取消扫码', 'info');
    return;
  }
  if (res.reason === 'web') {
    webTip.value = '当前为浏览器预览环境，无原生摄像头权限。真机 IPA 安装后此处会直接调起 iPhone 相机扫码。';
  } else {
    webTip.value = `相机扫码未完成（${res.reason || '未知原因'}），请检查相机权限，或使用下方快捷通道。`;
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="ui.reloginOpen" class="backdrop dialog-wrap" @click.self="close">
        <div class="dialog" role="dialog" aria-modal="true" aria-label="扫码重登">
          <div class="hd">
            <div class="title">扫码重登恢复登录</div>
            <button class="close-x" :disabled="busy" @click="close"><Icon name="close" :size="16" /></button>
          </div>

          <label class="field-label" for="relogin-acc">选择需要恢复的闲鱼账号</label>
          <select id="relogin-acc" v-model.number="selectedId" class="field-input" :disabled="busy">
            <option v-for="a in store.accounts" :key="a.id" :value="a.id">
              {{ a.nickname }}（{{ store.accountStatusBadge(a).text }}）
            </option>
          </select>

          <div class="qr-card" v-if="account">
            <div class="qr-box" v-html="qrHtml"></div>
            <div class="qr-info">
              <div class="acc-name">{{ account.nickname }}</div>
              <div class="acc-id num">{{ account.xianyuId }}</div>
              <div style="margin-top: 7px">
                <span :class="['badge', store.accountStatusBadge(account).cls]">
                  {{ store.accountStatusBadge(account).text }}
                </span>
              </div>
            </div>
          </div>

          <div class="steps">
            <div>1. 在电脑云手机或模拟器端打开闲鱼登录二维码</div>
            <div>2. 点击下方「打开相机扫码」，对准二维码扫描</div>
            <div>3. 确认后云端自动更新会话，恢复自动养号任务</div>
          </div>

          <div v-if="scannedText" class="scanned-tip num">已读取二维码凭证：{{ scannedText.slice(0, 36) }}…</div>
          <div v-if="webTip" class="web-tip">{{ webTip }}</div>

          <button class="btn btn-y scan-btn" :disabled="busy || scanning" @click="startCameraScan">
            <Icon name="camera" :size="18" />
            {{ scanning ? '正在打开相机…' : busy ? '正在恢复登录态…' : '打开相机扫码重登' }}
          </button>
          <button class="btn demo-btn" :disabled="busy" @click="doRelogin('模拟扫码')">
            模拟扫码成功（演示模式）
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.hd { display: flex; align-items: center; justify-content: space-between; }
.title { font-size: 18px; font-weight: 800; }
.close-x { width: 28px; height: 28px; border-radius: 50%; background: #F1F3F7; color: #64748B; display: flex; align-items: center; justify-content: center; }
.qr-card { margin-top: 14px; background: #F8FAFC; border: 1px solid #EEF0F5; border-radius: 14px; padding: 12px; display: flex; gap: 14px; align-items: center; }
.qr-box { padding: 5px; background: #fff; border: 1px solid #E2E8F0; border-radius: 10px; flex-shrink: 0; }
.acc-name { font-size: 14.5px; font-weight: 800; }
.acc-id { font-size: 11px; color: var(--muted); margin-top: 3px; }
.steps { margin-top: 12px; background: #FFFBEB; border-radius: 10px; padding: 10px 12px; font-size: 12px; color: #78350F; line-height: 1.75; }
.scanned-tip { margin-top: 10px; font-size: 11.5px; color: var(--green); background: var(--green-bg); padding: 8px 10px; border-radius: 8px; word-break: break-all; }
.web-tip { margin-top: 10px; font-size: 11.5px; color: var(--orange); background: var(--orange-bg); padding: 9px 10px; border-radius: 8px; line-height: 1.5; }
.scan-btn { width: 100%; height: 46px; margin-top: 14px; font-size: 14.5px; }
.demo-btn { width: 100%; height: 40px; margin-top: 9px; font-size: 12.5px; color: var(--text-2); background: #F8FAFC; }
</style>
