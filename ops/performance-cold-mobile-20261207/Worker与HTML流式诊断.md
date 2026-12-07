# Worker 与 HTML 流式诊断

正式版本 `2cc1143d`。从阿拉木图 Cloudflare 节点访问 `/zh/`，每次创建独立 HTTP/2 连接，发送 `Cache-Control: no-cache` 强制旁路上一轮的 Worker HTML 短缓存。对 Brotli 或 gzip 响应逐块解压，以首次出现 CSS 链接和标题标签作为标记。共 7 次，以下为中位数。

| 事件 | 时间 |
|---|---:|
| 客户端收到响应头 | 202.8 ms（自连接开始） |
| 浏览器所需 CSS 的第一个链接到达 | 响应头后 0.5 ms |
| HTML head 完整到达 | 响应头后 0.7 ms |
| 标题标签到达 | 响应头后 2.5 ms |
| HTML 解压接收完毕 | 响应头后 3.7 ms |
| EmDash `render` 计时 | 88 ms |
| Cloudflare `cfWorker` 计时 | 102 ms |
| Cloudflare `cfEdge` 计时 | 3 ms |

这批只测 HTTP，不含手机渲染。标题标签已经伴随响应到达，Worker 内的 HTML 流式传输不会再增加数百毫秒。首字节之前仍需查询已发布的 CMS 主内容，才能确定标题与页面状态。新访客离开这一步以后仍有独立 CSS 请求及绘制等待，应在浏览器重现条件下单独归因。把 HTML 响应头提到 CMS 查询之前会丢失撤稿、错误响应和预览状态的判断。

## Early Hints 核查

- 区域配置只读查询确认 `early_hints=on`。当前正式首页的 HTTP/2 响应没有 `Link` 预载头，七次旁路请求也没有收到 103。
- Workers 可用 200 响应的 `Link` 头向 Cloudflare 提交预载提示；Cloudflare 从已有提示记录异步发出后续 103。深冷节点缺少历史提示时不存在这部分收益。提示按路径复用并忽略查询字符串，适用对象应限于所有该路径版本均公开的静态资源。 [Cloudflare Workers 示例](https://developers.cloudflare.com/workers/examples/103-early-hints/) [Cloudflare CDN 发出条件](https://developers.cloudflare.com/cache/advanced-configuration/early-hints/)
- 首页样式文件带构建哈希，提示生命周期会跨请求。若单独给有哈希的样式发提示，需同时验证新旧构建的资源兼容，以及真实第二次请求的 103，再用慢网浏览器验证收益。首屏 LCP 为标题，提前预载大图可能占用关键文字资源的网络带宽。
