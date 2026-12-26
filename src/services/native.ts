import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { StatusBar, Style } from '@capacitor/status-bar';

let statusBarInited = false;

/** 初始化原生状态栏覆盖模式（仅 iOS/Android 生效，浏览器自动跳过） */
export async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform() || statusBarInited) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setStyle({ style: Style.Light });
    statusBarInited = true;
  } catch (e) {
    console.warn('[StatusBar] init skipped:', e);
  }
}

/** 根据当前页面顶部背景切换状态栏文字颜色：lightText=true 用于深色顶栏 */
export async function setStatusBarLightText(lightText: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: lightText ? Style.Dark : Style.Light });
  } catch {
    // 忽略非关键异常
  }
}

/** 发送本地通知（免费 Apple ID 自签同样支持，无需 APNs 开发者账号） */
export async function sendLocalNotification(title: string, body: string, enabled = true): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      perm = await LocalNotifications.requestPermissions();
    }
    if (perm.display !== 'granted') return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Math.random() * 2_000_000_000) + 1,
          title,
          body,
          sound: enabled ? 'default' : undefined
        }
      ]
    });
  } catch (e) {
    console.warn('[LocalNotification] skipped:', e);
  }
}

export interface ScanOutcome {
  ok: boolean;
  text?: string;
  reason?: string;
}

/** 调起原生扫码（iOS 相机权限在原生插件内自动申请） */
export async function scanQrCode(): Promise<ScanOutcome> {
  if (!Capacitor.isNativePlatform()) {
    return { ok: false, reason: 'web' };
  }
  try {
    const { CapacitorBarcodeScanner, CapacitorBarcodeScannerTypeHint } = await import('@capacitor/barcode-scanner');
    const res = await CapacitorBarcodeScanner.scanBarcode({
      hint: CapacitorBarcodeScannerTypeHint.QR_CODE,
      scanInstructions: '将闲鱼登录二维码放入框内，或点击下方按钮确认',
      scanButton: true,
      scanText: '确认授权',
      vibrateOnScan: true
    });
    const text = (res.ScanResult || '').trim();
    if (!text) return { ok: false, reason: 'empty' };
    return { ok: true, text };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/cancel/i.test(msg)) return { ok: false, reason: 'cancel' };
    return { ok: false, reason: msg };
  }
}
