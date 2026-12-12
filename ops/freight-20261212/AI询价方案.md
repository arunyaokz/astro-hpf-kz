# AI 运输询价方案与接口约定

以官网 07e91dc 为基线。沿用首页视觉、用户主动上传与录音、手动核对和 Farsail 正式联系表。增加明确的 AI 整理入口，主动追问缺失与冲突，允许补充、更正或留待确认，展示可编辑的结构化询价单，下载 JSON、复制或带入原表。保留最后人工确认发送。无定时 AI、自动承诺报价或运营数据变更。

## 分工

1. 服务负责 inquiry-worker/ 全部，独立 Cloudflare Worker hpf-kz-freight-intake，路由 hpf.kz/_hpf/intake*，Workers AI，限流和全局预算，三语、严格结构及证据校验。POST /_hpf/intake，JSON 输入 {lang:'zh'|'en'|'ru',text:string,voice:string,sheet:string,turns:[{key:string,answer:string}]}。text 最多 2000 字，voice 3000 字，sheet 2000 字，只接收可见摘要，turns 最多 10 轮，每次 500 字。key 是下述字段或 general。返回 {fields,conflicts,questions}。fields 必须含 from,to,cargo,weight,pieces,volume,dimensions,ready,window,service,notes 共 11 个字符串，空串为未知，cargo 120 字以内，其余最多 500 字。conflicts 是 [{key,values:string[]}]。questions 是 [{key,text}]，依次为冲突和关键缺项，按当前语言，最多 3 个。允许只答一个问题时顺带补多项。缺失起运地、目的地、货名、重量、件数、到达时间应追问。不得臆造事实。最终发送与 AI 隔离。错误非 2xx，{error:code}。
2. 首页入口和追问负责 src/freight-ui/editor.js、inputs.css、新增 assistant.js 和 assistant.css、src/site-v2.ts、scripts/intake-ui-tests.mjs。editor 将现有 review() 组装出的 raw 和 ctx 传进 AI 会话，模型输入限可见摘要，充分告知，明示用户操作，保留原手动路径。追问每次展示一个，可跳过、修改、直接核对。结果待编辑时调用 startInquiry(raw,{...ctx,ai:{fields,conflicts,questions}})，ctx.back 回到原输入，禁止丢失已有回答或把未确认冲突当正式值。显示错误、重试、取消、手动兜底。
3. 核对、预览、导出和联系表负责 src/freight-ui/review.js、flow.css、handoff.ts、src/farsail-inquiry-form.ts 和 scripts/intake-review-tests.mjs。保留手动路径以及 startInquiry 接口。ctx.ai 存在时仅采用 ai.fields，不可回填旧规则推断，11 项可编辑，展示未解决冲突，未知可留空。预览与复制、JSON 下载和联系表须同步。window 交给联系表期望到达字段，其他明确字段写入有标签的 message，禁止混入原文冲突、未核实或已删除的旧值。尊重原字段长度，不截断，不越过用户提交。
4. 主会话负责验证、发布及验收记录。先验证服务，再发布官网，正式站仅用虚构样本，禁止创建真实询价。
