# HPF.kz 语音转写服务

此目录只管理独立的 hpf-kz-freight-voice Worker。主站、CMS、既有业务库和收集询价的流程都不在该服务里。无需定时任务或外部 API 密钥。

## 检查和发布

在官网仓库根目录执行以下命令。单独进入 voice-worker 并显式指定配置，避免误用主站的构建输出。

```sh
export PATH=/opt/homebrew/opt/node@24/bin:$PATH
node --test voice-worker/voice.test.mjs
cd voice-worker
../node_modules/.bin/wrangler deploy --config wrangler.jsonc --dry-run
```

预演应显示 AI、VOICE_BUDGET 和 VOICE_IP 三个绑定。正式发布由发布负责人核对账号、hpf.kz 域名和上述目标后单独执行。

```sh
../node_modules/.bin/wrangler deploy --config wrangler.jsonc
```

首次部署通过 v1 迁移创建 SQLite Durable Object 类 VoiceBudget。后续部署保留迁移历史。首次上线如需撤回，可先撤下该 Worker 的专属路由并回退官网入口，无需删除类或其计数。已有版本可先核查部署列表，再仅回滚此 Worker。

```sh
../node_modules/.bin/wrangler deployments list --config wrangler.jsonc
../node_modules/.bin/wrangler rollback VERSION_ID --config wrangler.jsonc
```

## 验收和运行边界

- 先用本站入口手动发送虚构需求，仅用户发起的转写会调用 [Workers AI Whisper](https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/) 。浏览器解码、重采样并下混音频，POST 至同源 `/_hpf/voice?lang=zh`、`?lang=en` 或 `?lang=ru`。需保留 Origin 与 Content-Length，类型为 audio/wav，最大 1,920,044 字节，44 字节标准 WAV 头、单声道 16 kHz PCM16，最长 60 秒。
- [路由匹配包含查询字符串](https://developers.cloudflare.com/workers/configuration/routing/routes/) ，故配置使用末尾通配符，Worker 内严格校验路径。只允许来自正式官网的浏览器请求，无跨域许可。公开入口的来源检查不提供用户身份认证。
- [每个节点按 IP 近似限流](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) ，一分钟 4 次。通过格式检查后才向全站单例申请调用名额。一条同步 SQL 原子更新 UTC 自然分钟及自然日计数，分别最多 20 和 200 次，以预占时刻为准。已预占后失败不退额。限额或服务故障时提示改用文字。
- 仅在计数对象保存一行时间窗口与调用次数，不传入 IP、录音或转写。Worker 代码不记录内容，不向 AI Gateway 写日志。转写服务与主站询价分离，最终提交的询价文字会按主站流程保存。
