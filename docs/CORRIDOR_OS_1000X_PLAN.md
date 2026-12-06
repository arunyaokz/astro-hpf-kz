# HPF KZ 1000x 第一性原理战略蓝图与 Phase 1+2 Corridor OS 开发方案

## 1. 架构目标与边界原则
- **部署载体**：`hpf.kz` Cloudflare Workers（基于线上生产基线 `9fe8a34`，隔离分支 `feat/corridor-os-1000x`）。
- **零侵入铁律**：
  - 严禁修改 `wrangler.json`。
  - 严禁改动 EmDash CMS 生产 D1 数据表或现有官网 16 页/新闻/SEO v2.0 路由。
  - 所有新建边缘 API (`/_hpf/corridor-os/*`) 均为无状态确定性运算引擎，零 D1 写入。
  - 视觉规范遵循用户明亮浅色偏好（`tokens.css` `--paper` / `--card` + HPF 品牌蓝 `#16387E`、红 `#D71920`）。

## 2. 模块清单与数据流
### 2.1 Phase 1 · 合规与跨语免疫（`src/lib/corridor-os/snt-compliance.ts`）
- **输入**：运单号、口岸节点、HS 编码、毛/净重、发票货值、SNT 签发状态、IS ESF 同步状态、2026 哈国税制、温控/危险品参数、中/俄/哈品名与母语校对状态。
- **核心确定性门禁**：
  - 物理质量守恒检验（净重 > 毛重直接 `BLOCK`）。
  - 霍尔果斯/多斯特克公路超 24 吨轴荷预警。
  - 哈国口岸强制 SNT 签发阻断与 IS ESF 对齐提示（含 2026-01-01 起 16% VAT 口径检查）。
  - **哈语防呆拦截**：识别 Gemma 4 曾出现的错译陷阱（如 `сауат ашу` 替代 `тиеу`）及阿拉伯字母拼写，强制触发 `BLOCK` 与「待母语校对」人类签核门禁。

### 2.2 Phase 2 · 只读阿米巴与异常调度（`src/lib/corridor-os/amoeba-engine.ts`）
- 使用 `BigInt` 整数分完成全链路毛利、押车损益与团队阿米巴分享池核算。
- **隐私硬边界**：`salaryPrivacyEnforced: true`，接口与前端完全不含个人薪资字段，只展示单元层面公开经营账目。
- 当发生 `khorgos_snt_hold` / `aktau_ferry_weather` / `baku_rail_congestion` 异常时，实时生成损耗测算、CEO 假设-确认卡片与中/俄/哈三语一线调度草稿。

### 2.3 三语页面与交互工作台
- `/blueprint/`（EN）、`/zh/blueprint/`（ZH）、`/ru/blueprint/`（RU）
- 包含「01 1000x 战略蓝图全景（支持 Pitch 宣讲模式）」与「02 Phase 1+2 实战工作台（直接调用 `/_hpf/corridor-os/*`）」。

## 3. 自动化验证与发布门禁
1. `scripts/verify-corridor-os.mjs`：覆盖合规引擎、阿米巴 `BigInt` 核算与 Worker API 协议测试。
2. `npm run check`：官方全量发布门禁（后台中文校验 + facts 检查 + `astro build` + `postbuild` + `tsc --noEmit` + `wrangler deploy --dry-run`）。
3. 生产发布后对 `https://hpf.kz` 全路径执行匿名回归与边缘 API 实测。
