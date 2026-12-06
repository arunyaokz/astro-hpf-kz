# HPF.kz 官网状态

更新：2026-12-07（Asia/Almaty）

## 1000x 战略蓝图与 Phase 1+2 Corridor OS 实战工作台上线（2026-12-07）

- 基于真实生产基线 `9fe8a34` 在隔离分支 `feat/corridor-os-1000x`（已合入推送 `origin/codex/website-astro-update`）新增三语交互蓝图与实战工作台：`/blueprint/`（EN）、`/zh/blueprint/`（ZH）、`/ru/blueprint/`（RU），采用官网明亮浅色视觉体系（`tokens.css` + `corridor-os.css`），未改动 `wrangler.json`、首页/新闻/产品及 EmDash D1 表结构。
- 上线无状态确定性边缘接口（零 D1 写入）：`GET /_hpf/corridor-os/snapshot`、`POST /_hpf/corridor-os/snt-audit`（SNT/IS ESF/Astana-1 预审、2026 KZ 16% VAT、物理守恒及 Gemma 4 哈语错译陷阱拦截）与 `POST /_hpf/corridor-os/amoeba-sim`（`BigInt` 阿米巴单元毛利核算、异常损耗测算与三语一线调度草稿，强制剥离个人薪资字段）。
- 验证：`node scripts/verify-corridor-os.mjs` 全过；`npm run check`（后台中文 3874 条校验、facts 检查、Astro 构建、TypeScript 严格校验、`wrangler deploy --dry-run` 3082.99 KiB gzip）通过；提交 `72b1d56` 部署生产 Worker 版本 `3567a008-ccc5-407c-9a78-293dba874edd`（回滚版本 `8022a312-34b7-41ad-b531-d159cd279ff0`）；线上实测 `/`、`/zh/`、`/zh/news/`、`/about/`、三语 `/blueprint/`、`/_hpf/corridor-os/{snapshot,snt-audit,amoeba-sim}` 全部 200 且返回与预期一致。

## 首页圣诞新年轮播（已上线，2026-12-04）

- 仅更新首页轮播的雪地公路、冬日口岸和跨年港口三张 AI 概念图，车身使用官网原版 SVG。保留后台自定义图片优先级，手机使用独立裁图，仍按需加载。
- 正式发布源码 `f0de937`，生产 Worker `8022a312-34b7-41ad-b531-d159cd279ff0` 接收 100% 流量，上一版 `cf5529b2-8b2d-461f-b7b2-6ff60c9e8841`。保留其首页旧 CSS 地址 `HomePage.bioHgJ1E.css`。
- Chrome 实测中英俄桌面和手机首页、轮播、键盘操作及暂停恢复。六个 WebP 版本与发布包一致。复查 25 个公开页面、新闻和内页配图及统计脚本。

## 内页场景图更新（已上线，2026-12-01）

- 服务、路线、公司介绍、询价及运输产品共替换五张 AI 概念图。车身标志直接来自官网原版 SVG，保留低位扬尘和日常作业磨损。三语共用新素材，后台自定义图片沿用原优先级。新闻图片、首页及统计代码保持原样。
- 正式发布源码 `7ef62bd`，Worker `cf5529b2-8b2d-461f-b7b2-6ff60c9e8841` 接收 100% 生产流量，上一版 `0580dd8a-bec8-4e69-aa93-e38f30c2c9fd`。构建、类型检查和部署预演通过。
- 发布后验收 28 个页面、10 个 WebP 文件和旧静态地址。Chrome 中英俄桌面和 390 像素手机视口均完成五类页面检查，普通手机视口选用小尺寸 WebP。三语新闻列表、详情和询价入口通过复查。当前产品列表没有已发布条目，产品详情默认图已同步到源码。

## 官网性能优化（已上线，2026-12-01）

- 基于正式发布分支优化首页轮播、仓库图、桌面地图、新闻列表和文章封面、新闻摘要查询与子站点地图。中文新闻第一页 20 张封面的原图共 44.13 MB，按 390 像素手机的普通屏和三倍屏选图，分别为 0.447 MB 和 2.86 MB。
- 已通过 `npm run check`、浏览器图片清晰度与加载回退验证、新闻发布与授权预览回归。代码提交 `b2ab293` 已推送至正式发布分支。生产 Worker `0580dd8a-bec8-4e69-aa93-e38f30c2c9fd` 接收 100% 流量，上一版为 `1cdf08ae-ef6b-41a3-89b6-8d375a92716f`。公网 14 个路由返回 200，手机 Chrome 验证首页首次只下载一张轮播图，新闻卡片及文章封面使用 WebP，详情显示三条推荐。测量条件和边界见 [性能核查记录](ops/performance-20261201/核查记录.md)。

## SEO v2.0 策略升级与自动运营上线（2026-11-27）

- 生产 Worker 版本 `1cdf08ae-ef6b-41a3-89b6-8d375a92716f` 已上线（回滚版本 `40100efb-00d4-4583-9d3c-1fb1c087ea42`，打包 gzip `3020.49 KiB`，启动 `22 ms`）。`npm run check` 与 `node scripts/seo-daily-audit.mjs --warm-cache --write-report` 全绿（**🟢 健康：0 严重错误、0 提醒**，核心 16 页平均耗时 `358 ms`，Sitemap 收录新闻 `157` 条）。
- **P0 修复**：
  - `/robots.txt` 显式放行 `Allow: /_emdash/api/media/file/` 并添加 Yandex `Host: https://hpf.kz`，解除全站新闻封面图与 `og:image` 抓取封锁。
  - 修复所有新闻页 `og:image` / `Article.image` 404 漏洞：`src/news.ts` 新增 `resolveMediaPath` 查询 D1 `media.storage_key` 输出真实可访问路径（此前误拼媒体数据库 `id`）。
  - 修复 IndexNow HTTP 429 死循环：改为每小时 `:05` 增量推送（单批限 10 条），按 `yandex.com` → `bing.com` → `api.indexnow.org` 多端点容灾，并落盘 `hpf_seo_indexnow_state` 指数退避（1h→24h），同步覆盖新闻与运输产品。
- **元数据、集群内链与 GEO**：
  - `NewsArticle.astro` 接通 `_emdash_seo` 自定义 `seo_title` / `seo_description` / `seo_no_index`；新建 `src/seo/clusters.ts` 按 5 大商业支柱集群匹配相关阅读并带 `?from=news:<slug>:<cluster>` 归因。
  - 上线动态 `/llms.txt`（`src/pages/llms.txt.ts`，移除静态 `public/llms.txt`），实时输出已发布产品与最新三语指南。
- **边缘防护与转化归因**：
  - `worker-seo.mjs` 边缘拦截 `.git`/`.env`/`wp-*` 等扫描器探针（返回 404 + `noindex`，不写入 D1 `_emdash_404_log`）；`/about-us`、`/contacts/` 等真实旧路 301；`/kk/` 临时 302 至 `/kk/news/`；`/news/insights/*` 归 410。
  - 升级 `/_hpf/contact-event` 与 `hpf-contact-analytics.js`：向后兼容 `hpf_contact_clicks`，新增零 PII 细分表 `hpf_contact_clicks_detail(day, event, lang, path, source_ref, count)`。
- **自动化运营**：新增 `scripts/seo-weekly-digest.mjs`（`npm run seo:weekly`，已产出首份 [weekly-2026-W48.md](ops/seo-reports/weekly-2026-W48.md)）与 `.github/workflows/seo-ops.yml`（每日 08:30 预热+晨报、每周一 09:00 周报）；完整策略与方案见 `ops/SEO策略与自动运营方案-20261127.md`。

## SEO 技术优化与每日自动巡检上线（2026-11-26）

- 生产 Worker 版本 `40100efb-00d4-4583-9d3c-1fb1c087ea42` 已上线（上一回滚版本 `74353978-1cf9-40cf-a179-41fd04a90d23`），`npm run check` 与 `node scripts/seo-daily-audit.mjs --write-report` 全绿（0 严重错误）。
- 清理模板页：移除 Astro 模板 `/blog/`、`/colors/` 与假 `/rss.xml`；旧地址及冲突的 `/sitemap-index.xml` 返回 `410 Gone` + `X-Robots-Tag: noindex`。
- 站点地图与规范化：移除 `@astrojs/sitemap`，统一以 `/sitemap.xml` 为唯一入口并过滤 `footer_settings` / `contact_settings` / `header_settings`，补充 `/sitemap-pages.xml`；全站公开页强制无尾斜杠 `301` 跳带尾斜杠，统一 `hreflang="zh-CN"`。
- 动态 RSS 与 GEO：上线 `/rss.xml`、`/zh/rss.xml`、`/ru/rss.xml`（实时读取 EmDash 已发布新闻）与 `/llms.txt`。
- 结构化数据、OG 与转化归因：修复 `Organization` + `LocalBusiness`（移除非法 `LogisticsBusiness`，补 BIN/经纬度/多语客服/PNG Logo）；生成 `1200×630` PNG `/og-hpf-kz.png` 与 `/brand/hpf-logo.png`；服务页接入 `FAQPage`；新闻详情接入 `og:type=article`、封面图 OG、`Article` + `BreadcrumbList`、相关文章内链及带 `?from=news:<slug>` 归因的 Farsail 询价 CTA；空产品页与核验中绿通页自动 `noindex`。
- 匿名边缘缓存与 IndexNow：匿名访客公开 HTML 开启 `public, max-age=60, s-maxage=300, stale-while-revalidate=3600`（已登录管理员与预览保持 `private, no-store`）；接入 IndexNow 公钥验证文件及 Worker 每 15 分钟自动增量推送（首次核心 16 页推送返回 HTTP 202）。
- 每日巡检脚本：`scripts/seo-daily-audit.mjs`（`npm run seo:audit`），支持落盘 `ops/seo-reports/YYYY-MM-DD.md` 与 `WECOM_SEO_WEBHOOK` 企微推送。

## 当前正式发布源码（2026-11-26）

- 正式发布分支为 `codex/website-astro-update`，本机发布工作树为 `/Users/arunyao/Developer/HPFKZ/website-production`。GitHub 默认分支 `main` 同步本次升级及首页换图，并保留其新闻分享、文章首屏和 Farsail 询价对接。
- 本次询价修复前的生产 Worker 为 `5d99e129-a956-4375-a94d-6c94280d4226`。正式发布分支已收录其 Astro 7.4.13、EmDash 1.6.0 升级源码、依赖锁和迁移清单，以及三语首页的三张 `hero-tir-*-wide-20261126-v2.webp`、手机裁切适配和原有首页 CSS 兼容地址。EmDash 升级的七项生产数据库迁移已在此前完成。
- 用锁文件运行 `npm ci`，然后运行 `npm run check` 构建、检查类型和预演部署。按发布流程切流后，回查三语首页图片、轮播、新闻和统计脚本。
- 亮色品牌版 `hero-tir-*-wide-20261126-bright-svg.webp` 已上线。三张 AI 概念图的车身标志直接由官网原版 `public/brand/hpf-mark.svg` 渲染到图片。2026-11-26 发布自 `6ff4de0`，Worker `74353978-1cf9-40cf-a179-41fd04a90d23` 接收 100% 生产流量，发布前版本为 `f486045a-597b-431d-b003-00b695e5bc81`。
- Chrome 实测中英俄桌面和手机轮播、键盘切换、暂停与恢复。三张线上图片与发布包一致，四语新闻列表、中英俄新闻详情和询价入口正常。统计脚本及现有记录通过检查，未写入测试点击。绿通指数仍显示数据核验状态。

## 官网询价与文案（2026-11-26）

- 生产发布分支漏合 11 月 8 日主线询价接入，导致公开表单退回邮件、提交接口 404。正式分支已补回原接入（`f8929fa`），首页四张服务卡已链接至对应语言的具体服务（`8001340`）。该次发布的 Worker 为 `f486045a-597b-431d-b003-00b695e5bc81`。
- 从中文官网在浏览器提交标明无需回复的测试询价，网站显示成功。正式 Farsail 询盘箱显示 #8，来源 HPF、货物及西安至阿拉木图的路线匹配，拉取无报错。验证使用部署账号。核对当时正式成员中，除部署账号外只有一名已启用的老板角色；业务员本人访问仍待开户及验收。
- EmDash 已发布中英俄三语首页、页脚和公司介绍共九条。首页突出中国至哈萨克斯坦及经里海至欧洲的服务，公司页采用《走廊宪章》的使命、愿景和四项价值观。外语新增文案待母语校对。
- 后续发布核对三语公司页表单具备在线提交逻辑、官网询价入口可达，以及正式工作台可读取官网询盘。

## 初始上线记录（2026-10-26）

- 官网源码在 `/Users/arunyao/Developer/HPFKZ/website`，独立仓库 `arunyaokz/astro-hpf-kz`。
- 生产基准源码来自 `origin/codex/services-page` 的 `abf88a5`；`main` 旧于生产，不能直接覆盖。
- 本地分支 `codex/website-astro-update`：已接入并部署 EmDash 1.3.1 官网内容管理（新闻、服务介绍、路线网络、公司介绍、首页、页脚、全站联系方式、顶部导航）。Astro 7.4.2、Cloudflare 适配器14.4.1、MDX8.1.1、Wrangler4.152.0；Node>=22.23.4，本次用24.16.0。
- 后台 https://hpf.kz/_emdash/admin/ ，名称“华鹏飞 · 官网管理”，默认简体中文；各页面与设置栏目默认打开中文版本。
- **老板已自行完成登记**：`yao@hpf.kz` / YAO，管理员（role50）。使用通行密钥登录，没有独立密码。未代建或注册生产测试账号。
- 公开新闻列表：`/news/`、`/zh/news/`、`/ru/news/`；详情按语言与 slug 动态渲染。保存草稿、发布/撤回、定时发布、富文本及封面图由 EmDash 提供。翻译版本需要编辑人员自行录入与母语校对，没有接翻译模型。
- 官网使用全站页脚的页面均按请求渲染，HTML 禁止缓存；RSS 与激活页面保留静态预渲染。新增三语新闻导航；修正新闻详情 canonical 与语言链接。
- 官网专用 D1：`hpf-website-cms`（2ec63897-0d36-49a5-9ad2-0ac742f884fa）；R2：`hpf-website-media`；定时任务每分钟执行。密钥保存在 Cloudflare Secrets，受保护本地备份在被 Git 忽略的 `ops/production-snapshot/credentials/`。
- 本地完整验证通过：草稿匿名404→发布可见→撤回404、语言隔离、匿名创建401、图片上传及匿名读取。测试内容已清理。构建、TypeScript、发布模拟均通过；原有11项业务事实提醒仍待确认。
- 6个历史 CSS/JS 地址在生产已逐个恢复200。构建 postbuild 保留历史资源及依赖，防止旧HTML缓存继续404。线上中文首页浏览器检查：无失败图片、无400以上资源请求，新闻链接正确。
- 最终生产版本：`0fcaafe4-c128-443b-b923-afbababaeda9`，2026-10-26 发布。
- 发布详情、检查记录见 `ops/production-check.json`；使用说明见 `ops/EmDash新闻后台使用说明.md`。
- 当前改动尚未推送远端。正式后台高级插件等非新闻页面未逐屏完成中文验收。

## 官网页面接入（2026-10-25）

- 新增内容类型：`service_pages`（服务介绍）、`route_pages`（路线网络）、`company_pages`（公司介绍），各3个中英俄版本，共9条。翻译版本已关联；原正文、网址和版式原样迁移。
- 中文表单可编辑标题、说明、清单、路线节点、地图地名、使命愿景、法人展示资料、页面内联系表单文字与业务邮箱；首屏图片可从媒体库替换。现有结构的条目数量保持不变，清单文本每行一项。首页摘要和全站共用页脚仍使用原配置，不属于这三类内页的正文。
- 保存草稿不改变公开内容；支持签名预览、发布和定时发布。公开页面只读取对应语言的已发布版本；撤回后不再回退到代码旧文案。
- 发布策略会校验固定网址、完整结构及重复路线/服务类型。原始事实核验状态保留，没有把未核验信息自动标记为已核验。
- 已通过9页正文往返与迁移前后线上对比、本地草稿隔离/预览/发布/匿名写入保护、重复路线类型拒绝发布。线上路线图从中线切至北线成功，无失败图片或资源；新闻3入口及历史6资源均正常。
- 生产结构通过已登录管理员会话执行增量内容API创建；修改 seed 本身不会更新已有数据库。只新增模型和页面，未覆盖新闻或账号。迁移前可恢复时间点和72张原始表快照保存在被Git忽略的 `ops/production-snapshot/corporate-before/`。全文索引因D1整库导出限制跳过，可由原始内容重建。
- 数据源与中文字段模型：`src/cms/page-model.mjs`；首次导入文件：`src/cms/corporate-import.json`；运行时查询：`src/cms/pages.ts`；发布校验：`src/cms/page-policy.mjs`。
- 新验证脚本：`scripts/verify-corporate-local.py`（本地，结束后恢复测试前文案）、`scripts/verify-corporate-production.py`（只读线上，使用迁移前私有快照比较）。记录：`ops/corporate-production-check.json`。
- 使用说明：`ops/EmDash官网页面使用说明.md`。俄语仍为现有公开译文，此次未新增或自动重译对外文案。

## 本地运行与维护

`npm ci` 后 `npm run dev`（默认4321）。本地测试可使用官方 dev-bypass；生产 dev-bypass 返回403，禁止模拟生产用户登录。

回归：`python3 scripts/verify-news-local.py`、`python3 scripts/verify-media-local.py`；发布前 `npm run check`，通过后 `npm run deploy`。本地回归脚本固定使用 localhost，不要改到生产。

改绑定后重新运行 `npm run cf-typegen`。`emdash doctor` 的 data.db 缺失不适用于本项目D1部署，scheduler wiring 已通过。


## Codex 图文草稿接入（2026-10-25）

- Codex 已保存 `hpf-emdash` 远程 MCP 连接，姚总以 YAO 管理员账号批准 OAuth；仅授权内容/媒体读写与模型只读，凭据由 Codex 管理，不写入源码。配置只展示本流程所需的10个工具；脚本另外强制只存草稿，不提供发布、定时发布、删除或站点设置调用。
- 已跑通《中间走廊发货前，先把五件事问清楚》：中文、俄文、哈文均存为 `news` 草稿，并以 `translationOf` 关联；同一张内置生图封面已入 R2/媒体库并绑定三稿。保留资料来源、编辑分析标签与 AI 图片说明，`native_reviewed=false`，未发布、未定时。
- 已验证：媒体匿名读取200且文件 SHA-256一致；三稿富文本、封面引用、语言关联、未校对状态正确；匿名新闻详情全部404；真实后台中、哈编辑页显示已保存、草稿与关闭的校对开关，哈稿显示关联 ZH/RU。
- 为支持哈语草稿，在 Astro i18n 添加 `kk`；公开哈语导航与新闻渲染仍未实现。本次用生产基线 `c4c9b61` 单独构建，排除并行首页/页脚迁移改动，构建、类型检查和发布模拟通过；配置部署版本 `d3f53367-4d3a-471f-baab-725a3b479b87`。后续并行发布应保留 `kk`，不应回退成仅 en/zh/ru。
- 本批原稿/封面/完整提示词/回执位于 `ops/editorial/middle-corridor-shipping-checklist-20261025/`；草稿ID与验证结果见 `receipt.json`，配置发布结果见 `deployment-check.json`。
- 可复用工具：`scripts/emdash-mcp.mjs`（通过官方 App Server 管理授权，不导出 token；仅内存临时工具会话，无模型调用、无新聊天保存），`scripts/emdash-draft-workflow.mjs`（本选题可重试入库与回读程序）。流程说明：`ops/EmDash与Codex图文草稿流程.md`。旧 `AI_NEWS_WORKFLOW.md` 已标为历史方案。
- 俄哈稿仍需真实母语校对；本次没有对外发布文章，也不代表哈语官网上线。

## 首页、页脚和统一联系方式（2026-10-25）

- 新增 `home_pages`（41字段）、`footer_settings`（6字段）、`contact_settings`（20字段），导入7条已发布内容：首页和页脚各中英俄三语，联系方式为一个中文管理条目。
- 首页包括当前所有可见栏目文案、地图节点、搜索摘要及首屏图片；页脚包括品牌介绍、导航链接、法人展示、版权与备注。现有版式和译文保持不变。
- 全站邮箱、电话、地图及三语地址和运营城市统一维护。页脚、公司介绍办公地址、邮件联系表单、隐私说明和组织结构化资料统一读取。公司介绍重复邮箱字段和办公地址条目已迁出，保留4条法人资料；旧五条版本仍可读取。
- 保留草稿隔离、签名预览和定时发布。链接、邮箱、国家代码和固定网址在发布时校验；页脚及联系方式禁止撤下与删除，避免全站设置缺失。
- 本地验收：16个页面可见文字与迁移前完全一致；3类内容的草稿隔离、签名预览、发布联动、匿名写入拒绝、非法字段拒绝、全站设置防误删/撤下均通过；邮箱、电话、地图、表单与搜索资料同步通过。公司联系方式去重在本地、生产均完成。
- 线上只读验收：16个页面正文和缓存策略、3个新闻入口、6个旧资源地址均通过；中文首页图片加载正常。构建、TypeScript、Wrangler发布模拟通过，包gzip约2903KiB。
- 迁移前75张原始表快照、D1恢复书签及16页HTML保存在Git忽略的 `ops/production-snapshot/global-before/`；未覆盖新闻、媒体、账号或已有未发布草稿。
- 原有哈语草稿语言配置由并行新闻工作维护；本次没有新增哈语公开页面。其他会话的新闻工作脚本与编辑文档不属于本次提交。
- 使用说明：`ops/EmDash首页页脚联系方式使用说明.md`；线上记录：`ops/global-production-check.json`；本地验收：`scripts/verify-global-local.py`；线上只读验收：`scripts/verify-global-production.py`。

## 顶部导航接入（2026-10-25）

- 新增 `header_settings`（顶部导航），14个中文字段、3条中英俄已发布内容。现有菜单、链接、品牌图片、语言切换和手机样式保持不变。
- 可修改导航名称与链接、增删与排序（1至6项），以及询价按钮、品牌点击链接、菜单/关闭文字和语言名称。桌面与手机菜单共用同一发布版本；语言切换仍按当前栏目自动生成。
- 保留草稿隔离、签名预览、定时发布。阻止空名称、空链接、重复链接、脚本/协议相对/含反斜线或控制字符的链接发布；阻止撤下与删除全站导航。
- 本地16页可见文字和双端导航与迁移前一致；中英俄各自的草稿、预览、发布、菜单增项/排序/链接、询价按钮同步、当前栏目高亮、语言隔离、匿名写入保护及错误拦截全部通过，测试后已恢复原导航。构建、类型检查和发布模拟通过，gzip约2907KiB。
- 迁移只新增导航模型及三语内容，没有覆盖现有内容或账号。迁移前16页快照与D1恢复书签保存在Git忽略的 `ops/production-snapshot/header-before/`。
- 使用说明：`ops/EmDash顶部导航使用说明.md`；首次导入：`src/cms/header-import.json`；本地验收：`scripts/verify-header-local.py`；线上只读验收：`scripts/verify-header-production.py`；线上记录：`ops/header-production-check.json`。

- 顶部导航最终线上验收：16页文字、导航链接、当前栏目高亮及HTML缓存策略均与迁移前一致；3个新闻入口、6个旧资源正常。500px手机视口菜单可打开/关闭，三语切换指向对应公司介绍页面；中文编辑页链接已标为必填，发布侧栏中文已核验，不显示无关SEO设置。


## 可复用三语图文运营技能（2026-10-26）

- 已创建并安装个人技能 `hpf-emdash-ops`（华鹏飞三语图文运营），源码在 `skills/hpf-emdash-ops/`，安装在 `~/.codex/skills/hpf-emdash-ops/`。Codex `skills/list` 已识别且 enabled=true，默认允许自动选择；官网运营上下文中只给选题即可执行，不适用于其他项目或网站。
- 工作范围：资料核验、中文写作、内置生图、图片入库、中俄哈关联草稿与回读。默认未发布/未定时，俄哈稿待真实母语校对；不把本次技能请求视为发布授权。
- 通用入库工具 `skills/hpf-emdash-ops/scripts/draft-bundle.mjs` 读取每篇 `bundle.json`，不再写死首篇标题、来源、摘要或日期。包含本地预检、全语言分页查重、完整正文比对、回执指纹、pending 写入标记和并发锁；冲突或写入结果不明时停止，不盲目重建或覆盖。
- 验证：6组本地模拟测试通过（不同选题/重跑无重复、分页同名冲突、响应丢失、远端更改/发布、旧回执配新包、非法发布参数/语言/图片类型）；与现有真实中文草稿完整正文的只读比对通过；技能源码和安装副本均通过官方格式校验，6个安装文件摘要一致。
- 本次未生新图、未新增或修改生产文章、未发布、未部署官网。原首篇样板程序保留，新的选题按技能内稿件包格式执行。使用说明见 `ops/EmDash与Codex图文草稿流程.md`。


## 南美—上海—阿拉木图三语图文草稿（2026-10-26）

- 已使用 `hpf-emdash-ops` 完成《南美货物经上海到阿拉木图：如何接好海运与陆运》的资料核验、内置生图、媒体入库及中俄哈关联草稿，核验状态“分析观点”，未发布、未定时，native_reviewed=false。
- 原稿、封面、完整提示词、来源、编辑核验说明与回执：`ops/editorial/south-america-shanghai-almaty-intermodal-20261026/`。正文分别说明监管路径、箱务、铁路/公路接续、单证、费用和哈方交付；不声称具体上海过境方案已获准，不承诺固定班期、运价或时效，俄哈待母语校对。
- 媒体ID `01M5TAP7KEQ69G8HK382P78H8F`；中文草稿 `01M5TAP8725T4JCYJ3VPXCF84B`，俄文 `01M5TAP97VDNTV86R5JA2JDRB6`，哈文 `01M5TAPASPNWGHSQW717XW777T`。
- 通用稿件包实际入库及回读通过：三稿完整正文、标题、摘要、来源、封面、翻译组、未校对/未发布/未定时状态正确；媒体匿名200且SHA-256一致，中俄公开详情404。哈语公开页仍不在本批范围，没有用其404充当隔离验证。
- 本次没有修改网站结构、站点设置、其他文章或技能，也没有部署官网。

## 后台底座完整中文补丁（2026-10-26）

- 完整审阅 EmDash 1.3.1 的3512条简体中文消息，新增补充词典1928条翻译及术语修订；普通界面英文扫描为0，品牌、代码示例、协议和编程语言等保留原样。
- 覆盖日历、媒体库、菜单、小部件、分类/标签、署名字段、内容类型、用户权限、插件、设置、安全、令牌、邮件、备份、导入导出及错误提示。默认分类标签只在显示位置中文化；不改数据库标签、表单原始值、字段标识、文章或账号。
- 翻译器按ICU结构处理，完整保留变量名称、复数与选择分支、格式参数、独立数字占位符和标签。补充静态控件翻译，并保留组件标识；修正导出/导入等软件术语。
- `npm run check:admin-chinese` 已接入 `npm run check`。3512条消息的结构、标记、普通英文遗漏、字段值与业务内容隔离，以及带查询参数的模块和开关组件标识测试均通过。完整构建、TypeScript与Wrangler发布模拟通过，gzip约2904KiB。
- 线上逐屏只读验收28个后台页面，开关提示与迁移页的软件术语复核通过；16个官网页面、3个新闻入口及6个旧资源地址均正常。本次未改生产内容、用户、权限、令牌或站点设置。
- 实现：`src/cms/chinese-ui.mjs`、`src/cms/localize-admin.mjs`、`src/cms/zh-CN-extra-words.json`；回归：`scripts/verify-admin-chinese.mjs`；记录：`ops/admin-chinese-check.json`、`ops/admin-chinese-public-check.json`；说明：`ops/EmDash后台中文说明.md`。

## 哈语新闻开通（2026-10-30）

- 已开通 `/kk/news/` 列表和 `/kk/news/<slug>/` 详情；新闻页提供 KK 语言入口和哈语新闻界面。其他官网栏目尚无哈语版本，哈语新闻页中的其他栏目入口明确指向俄语网站。
- 本地隔离测试通过：哈语草稿匿名不可见、发布后列表和详情可见、撤回后不可见、英文隔离与匿名写入保护；构建、TypeScript 和发布模拟通过。测试只用本地数据库。
- 生产 Worker 版本 `be68d412-b6e4-4ddc-955f-0462869fb1a1` 已上线；哈语文章 `01M65K7X2BNZ08DABHJRGE11ZC` 已发布，公开列表与详情、正文和封面已检查。哈语译文仍为 AI 初译，待母语者校对。
- 本次保留项目内并行未提交改动；上述代码尚未提交或推送，后续部署需保留该功能。

## 官网图片更新（2026-10-30）

- 按用户要求将六张 AI 概念图用于首页、服务、路线、公司介绍、公司介绍页内联系询价区及新闻页；生成原图和提示词保存在 `ops/image-refresh-20261030/`。发布图片为独立命名 WebP，保留原图与历史资源。图片不代表真实员工、现场或自有资产；相关页面已提供概念图说明。
- 使用包含 `33befdd` 哈语新闻功能及当时线上品牌标识的隔离构建，未带入其他未提交文档；Cloudflare Worker 版本 `f7746c8d-08fc-4f11-9cb9-f17238d6d0c6`。构建、类型检查、发布模拟通过；线上中文首页、服务、路线、公司、新闻、英俄公司和哈语新闻均返回 200 且引用对应图片，六图文件线上与本地摘要一致。未完成真实手机视觉验收。
- 相关源码和图片为本地未提交改动；后续发布需保留。首页、服务、路线、公司首屏若日后在后台设置自定义图片，将由后台图片覆盖默认图。

## 运输产品栏目（Horiza 商户独立站，2026-10-30，本地完成、未部署）

- 老板 10-30 定：hpf.kz 作为 Horiza 的商户独立站和客户；HPF 的运输服务（中国至欧洲 TIR、电池危险品、冷链等）在 Horiza 当产品卖，官网只是宣传站。
- 新增 `products`（运输产品，16 字段）：Horiza 同步约定的 7 个基础字段 + 询价标记 + 4 个服务资料字段（服务范围、服务区域 / 线路、时效、计价方式），另有官网自管的分类、服务要点、图片、译文已校对。只建结构，不写任何产品内容。
- 三语页面 `/products/`、`/zh/products/`、`/ru/products/` 及详情：实景大图页头、浅色正文；未填价格或询价标记显示「按需报价」；「询价」带产品名跳到联系表单并预填「货物」。顶部导航入口待上线后在后台加。
- 本地验收：`scripts/verify-products-local.py` 全过；电脑与手机宽度浏览器检查、询价预填通过；`npm run check` 通过（gzip 约 2912 KiB）。
- 用 Horiza 后台同步模块对本地站联调（`scripts/verify-horiza-sync-local.mts`）：服务产品建草稿 → 发布 → 页面显示服务资料与价格，通过。原卡在 Horiza 的两处（有中俄译稿时同步停止、「按需报价」被拒写）已在 Horiza 分支 `feat/emdash-site-locale`（`957a39ab`）修好并对本地站实测通过，未合并、未发布；Horiza 网站卡片的「网站语言」「询价展示已核对」设置也已在同分支 `7411613b` 加好；分支待合入 Horiza main 并发布。
- 上线需老板：生产后台执行增量结构迁移、部署、在后台建 Horiza 令牌并自己粘进 Horiza。说明：`ops/EmDash运输产品使用说明.md`。

## EmDash 升级到 1.4.0（2026-10-30，已上线）

- 分支 `claude/emdash-1.4.0`（提交 `af29cdf`，基于 `23e9cef`，即线上 `f7746c8d` 那次的代码）：`emdash`、`@emdash-cms/cloudflare` 从 1.3.1 升到 1.4.0。没有新增数据库迁移（106 个迁移文件两版完全一致，`.emdash/migrations.json` 只变版本号和由它算出的指纹），写接口面不变（192 个）。
- 后台文案从 3512 条增到 3525 条，补了 13 条官方漏翻的中文（`src/cms/zh-CN-extra-words.json`），中文门禁条数改为 3525，漏翻 0。
- 验证：`npm run check` 通过（gzip 2908.71 KiB）；本地数据副本上新闻、媒体、公司页、首页页脚联系方式回归全过。顶部导航回归失败，原因是 10-25 快照早于 10-30 换图（只差图片说明「AI 概念图」），与升级无关，快照需更新。线上页面引用的 17 个资源在该分支全都有。
- 老板 10-30 确认后已从该分支发布：生产 Worker 版本 `00cc8318-2c63-4c36-8611-b5933f1ce511`（上一版 `f7746c8d-08fc-4f11-9cb9-f17238d6d0c6`，回滚用）。没有改动线上数据库、媒体或账号。
- 线上只读验收：健康检查报 1.4.0；首页中英俄、服务、路线、公司、新闻中英俄哈共 10 页正文与发布前逐字一致，HTML 仍为 private, no-store，引用资源无坏链；RSS 200；后台登录页中文正常；匿名写入 403、dev-bypass 403。后台登录页控制台有 Cloudflare 统计脚本被安全策略拦下的提示，是 EmDash 后台原有规则，旧版就有，不影响使用。
- 10-30 已合进 `codex/website-astro-update`（合并提交 `7262504`，含运输产品），该目录 node_modules 已换成 1.4.0。合并后 `npm run check` 通过，本地运输产品、新闻回归全过。之后从这个分支发布即可，不会退回 1.3.1；升级分支已删除。

- 2026-10-30 下午：老板叫停 Horiza 的 EmDash 独立站（Horiza 改做自有独立站服务），Horiza 侧同步不发布。官网「运输产品」栏目本身不受影响，可在官网后台人工维护产品；与 Horiza 怎么接待老板另定。
- 2026-10-30 老板定：运输产品改为官网后台人工维护（不接 Horiza）；栏目说明已改（`f03bab9`），在 EmDash 1.4.0 上本地验收、从零建栏目、`npm run check` 均通过。老板暂不上线：生产后台未建栏目、未部署，线上 `/products/` 仍为 404。上线时：老板登录后台 → 增量建栏目 → 部署 → 线上只读检查 → 后台录产品、顶部导航加入口。
- 2026-10-31 老板要求上线测试：在老板已登录的 Chrome 后台增量新建 `products` 栏目（16 字段，原有 8 个栏目未动），从 `218d1b2` 部署，线上版本 `60096d5f-004f-4d03-8025-f425d93d22d3`，回滚用 `b6e13ffd-981b-4603-a372-e9d2e96f6cc0`。线上只读检查：三语 `/products/` 200 并显示「暂时没有已上线的运输产品」，不存在的产品 404，首页三语、公司、服务、新闻正常，匿名写入 401、dev-bypass 403。顶部导航未加入口；下一步老板在后台录产品（先英文，再加中俄译文，俄语母语者校对）。

## 新闻页“在页面上直接改”（2026-10-30，已上线）
- 提交 `218d1b2`（在 `codex/website-astro-update` 上）：打开 EmDash 页面工具条（`astro.config.mjs` 的 `toolbar` 从 `false` 改为 `"server"`）。新闻详情页的标题、摘要、封面图、正文，以及新闻列表卡片的标题、摘要，都加上了编辑标记。
- 用法：编辑登录后台后打开官网新闻页，页面底部出现中文工具条，点“编辑模式”，直接点文字修改。改动先存为草稿，访客看不到；点工具条上的“发布”才上线。
- 本地验证：访客页面没有工具条，也没有编辑标记；编辑登录后有工具条。浏览器实测：改标题、正文加一段、点发布，之后访客看到新内容。编辑模式下点卡片上的“阅读文章”仍能正常打开文章。新闻回归和 `npm run check` 都通过，打包 gzip 2910.44 KiB。测试新闻已删除。
- 没测到的：封面图在页面上直接换图（测试新闻没有封面）。编辑登录后，其他页面也会出现工具条，但没有可改的地方；在编辑模式下浏览公司介绍等页面，会看到这些页面未发布的草稿（只有编辑自己能看到）。
- 10-30 已发布：线上版本 `b6e13ffd-981b-4603-a372-e9d2e96f6cc0`，回滚用上一版 `00cc8318-2c63-4c36-8611-b5933f1ce511`。因为老板定了运输产品暂不上线，这次是在线上那一版（`af29cdf`）上只加这个改动（临时分支提交 `08b51f7`，内容同 `218d1b2`）单独构建发布的，没有带上运输产品。下次从 `codex/website-astro-update` 发布时会一起带上运输产品，要先等老板放行运输产品。
- 线上只读验收：10 个页面（三语首页、四个新闻入口、一篇中文文章、公司介绍、服务）文字和发布前完全一致，缓存策略还是 `private, no-store`，访客页面没有工具条和编辑标记；健康检查显示 1.4.0；`/products/` 仍然 404。
- 下一步：老板用自己的账号登录后台，在线上新闻页点一遍“编辑模式”（顺便试一下换封面图）；再考虑首页等页面要不要接。
