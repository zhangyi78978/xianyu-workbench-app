export type AccountStatus = 'online' | 'running' | 'cooldown' | 'offline' | 'queued';

export interface Account {
  id: number;
  nickname: string;
  tag: string;
  xianyuId: string;
  ch: string;
  bg: string;
  col: string;
  group: string;
  dev: string;
  ip: string;
  score: number;
  yuli: number;
  credit: string;
  status: AccountStatus;
  autoTask: boolean;
  taskDone: number;
  taskTotal: number;
  stepIndex: number; // 0..4
  note: string;
  coolHoursLeft?: number;
  soldCount: number;
}

export type ProductStatus = 'selling' | 'off' | 'draft';

export interface Product {
  id: number;
  title: string;
  category: string;
  accountId: number;
  price: number;
  views: string;
  wants: number;
  status: ProductStatus;
  polishedAt: string;
  kind: string;
  operating?: boolean;
}

export type MessageType = 'risk' | 'auth' | 'listing' | 'report';

export interface AppMessage {
  id: number;
  type: MessageType;
  title: string;
  body: string;
  time: string;
  read: boolean;
  accountId?: number;
}

export interface PersistedState {
  accounts: Account[];
  products: Product[];
  messages: AppMessage[];
  globalEngine: boolean;
  notifyEnabled: boolean;
  serverUrl: string;
  doneBatches: number;
  browseMinutes: number;
  dailyLimit: number;
}

export interface ToastPayload {
  text: string;
  type?: 'info' | 'success' | 'warn' | 'error';
}
