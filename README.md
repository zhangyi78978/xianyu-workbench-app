# 闲鱼工作台助手（iOS / Android 移动管理 APP）

基于 **Vue 3 + TypeScript + Vite + Capacitor 9（Swift Package Manager）** 构建的移动管理端工程，可通过 GitHub Actions（macOS Xcode 27）无需 Mac 自动编译出**未签名 `.ipa` 安装包**。

## 功能模块

- **工作台首页**：全矩阵活跃均分、在线/任务/在售/预警统计、8 宫格快捷操作、异常待办卡片
- **账号状态管理**：多条件筛选、昵称/闲鱼号/设备号搜索、单号自动养号开关、扫码重登恢复、风控详情与小流量试跑
- **商品上下架**：账号筛选、状态分类、搜索、单商品滑动上下架、批量勾选与二次确认弹窗（立即/定时）、一键擦亮、发布新商品
- **自动任务中心**：全局养号引擎开关、执行中进度与 5 步骤推进、云手机实时画面预览动效、今日时间轴与实时日志流
- **消息通知中心**：风控熔断强提醒（含截图凭证弹窗）、掉线扫码授权卡片（重登后自动变为「已恢复」）、任务与上下架回执、一键已读
- **本地持久化与通知**：数据通过 `@capacitor/preferences` 持久化；提醒使用 `@capacitor/local-notifications` 本地通知（免费 Apple ID 自签同样可用，无需 APNs 证书）；扫码使用 `@capacitor/barcode-scanner` 调起原生相机

## 本地开发与预览

要求 Node.js ≥ 24：

```bash
npm ci
npm run dev        # 浏览器实时预览（自动模拟交互数据）
npm run build      # 生产构建到 dist/
npm run typecheck  # 类型检查
npx cap sync ios   # 同步 Web 资源到 iOS 原生工程（iOS 构建请在 macOS 或 GitHub Actions 上执行）
```

## 未签名 IPA 打包

工作流文件：`.github/workflows/build-ios-ipa.yml`

- 运行环境：`runs-on: xcode-27`（Apple Silicon，预装 Xcode 27.x，公开仓库使用标准 runner 免费）
- 编译命令：`xcodebuild -scheme App -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO`（真机 `arm64` 架构，非模拟器包）
- 产物位置：GitHub Actions Artifacts 中的 `XianyuWorkbench-iOS-unsigned`，或手动打 `v*` 标签时自动附加到 GitHub Release。

## 对接真实后端接口

当前 `src/stores/workbench.ts` 内置了完整的本地模拟调度引擎（可离线体验全部交互闭环），并预留了 `serverUrl`（设置弹窗可填）与本地存储键。对接后端时建议按以下接口对接 `src/stores/workbench.ts` 中的对应 action：

| 方法 | 建议接口路径 | 说明 |
| --- | --- | --- |
| GET | `/api/accounts` | 拉取账号状态列表（含设备、IP、活跃分、健康度） |
| POST | `/api/accounts/{id}/auto-task` | 开启/关闭单号自动养号 |
| POST | `/api/accounts/{id}/relogin` | 提交扫码授权凭证恢复会话 |
| POST | `/api/accounts/{id}/resume` | 风控冷却后小流量试跑恢复 |
| GET | `/api/products` | 拉取商品与上下架状态 |
| POST | `/api/products/toggle` | 单商品上下架（后端走分布式锁排队） |
| POST | `/api/products/batch` | 批量上下架工单（返回工单 ID 异步回执） |
| POST | `/api/tasks/start` | 手动立即触发一轮养号任务 |
| POST | `/api/tasks/engine` | 全局引擎启停 |
| WS/SSE | `/api/realtime` | 实时日志、执行进度与消息推送下行通道 |

## 安全与合规提示

客户端自动化操作需严格遵守闲鱼平台规则。本工程当前默认数据为演示模拟数据，不含真实闲鱼凭证或绕过平台验证的逻辑；接入真实业务时请优先使用闲鱼官方开放平台接口，并做好频率限制、验证码人工接管与异常熔断。
