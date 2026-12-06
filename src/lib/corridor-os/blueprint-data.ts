export interface MuskStepItem {
  id: string;
  short: string;
  title: string;
  rule: string;
  peerMistake: string;
  hpfAction: string;
}

export interface PeerBenchmarkItem {
  id: string;
  name: string;
  camp: "us" | "fail" | "local" | "ai";
  campLabel: string;
  tag: string;
  metrics: string;
  essence: string;
  pitfalls: string;
  takeaway: string;
}

export interface RadarSeriesItem {
  id: string;
  name: string;
  color: string;
  defaultOn: boolean;
  scores: number[];
  notes: string[];
}

export interface GuardrailItem {
  num: string;
  title: string;
  peerCase: string;
  hpfRule: string;
}

export interface ArchNodeItem {
  id: string;
  title: string;
  badge: string;
  desc: string;
  realAsset: string;
  upgrade: string;
  stack: string;
  boundary: string;
}

export interface ArchLayerItem {
  level: string;
  name: string;
  nodes: ArchNodeItem[];
}

export interface CorridorWaypointItem {
  code: string;
  name: string;
  day: string;
  physics: string;
  peerPain: string;
  hpfBreakthrough: string;
  gain: string;
}

export interface RoadmapPhaseItem {
  id: string;
  label: string;
  window: string;
  status: string;
  goal: string;
  milestones: string[];
  gate: string;
  nonGoals: string;
}

export const IDIOT_DATA = {
  legacy: {
    summary: "传统跨境货代每 1 美元物理运力成本之外，往往叠加 1.8×–2.5× 的隐性组织、滞留与转包摩擦成本。",
    items: [
      { label: "基础物理成本 (燃油/铁路/海运折旧)", pct: 38, note: "不可压缩的物理底座", color: "#16387E" },
      { label: "口岸单证出错 / SNT 滞留罚金", pct: 22, note: "手工搬运到 Astana-1/IS ESF 引发扣车", color: "#D71920" },
      { label: "跨语言管理衰减与反复核对", pct: 16, note: "中/俄/哈三语信息失真、老板看不见一线", color: "#ba7219" },
      { label: "多层转包与多系统重复录入 (1C/Excel/微信)", pct: 15, note: "同一票货人工敲 4–6 遍", color: "#5b3ee4" },
      { label: "线性雇佣冗余协调岗", pct: 9, note: "单量翻倍就得加一倍跟单员", color: "#655f79" },
    ],
  },
  hpf: {
    summary: "通过第一性原理删除冗余录入、Agentic 三语自动预审与阿米巴穿透，将非物理摩擦压缩 75%+，逼近物理成本极限。",
    items: [
      { label: "基础物理成本 (燃油/铁路/海运折旧)", pct: 78, note: "绝大部分成本直接买在物理运输本身", color: "#16387E" },
      { label: "AI 预检 + 母语兜底门禁余量", pct: 7, note: "SNT/ESF 发货前拦截，异常自动派单", color: "#24a36a" },
      { label: "三语语音/消息瞬时无损直达", pct: 5, note: "本地 Gemma4 + 术语库消除语言衰减", color: "#5b3ee4" },
      { label: "单一走廊本体 (零重录)", pct: 6, note: "一次录入生成全部合规与财务投影", color: "#3D72E8" },
      { label: "极精简 30 人特种兵组织余量", pct: 4, note: "人只处理关键决策与客户深度信任", color: "#D71920" },
    ],
  },
};

export const MUSK_STEPS: MuskStepItem[] = [
  {
    id: "01",
    short: "质疑需求",
    title: "Step 01 · 让需求变得没那么蠢",
    rule: "所有既定需求——不管来自行业老兵、ERP 厂商还是创始人自己——默认都是蠢的，必须绑上物理第一性原理重新质询。",
    peerMistake: "Flexport 在 Dave Clark 时期照搬亚马逊重资产逻辑，强上包机与北美末梢履约，偏离跨境清关核心命题；CargoWise 假设所有公司都需要填 200 个强耦合字段。",
    hpfAction: "质疑“管人系统必须嵌进 CRM/ERP”的伪需求——把管人中台做成只读旁路；质疑“员工必须用桌面 ERP”，改用零门槛手机 PWA + 免密落地。",
  },
  {
    id: "02",
    short: "删除流程",
    title: "Step 02 · 拼命删掉多余部件与流程",
    rule: "如果你删完后没有至少把 10% 的东西加回来，说明你删得还远远不够。不存在的环节永远零故障。",
    peerMistake: "传统货代保留大量“邮件转发→Excel 汇总→人工录 1C→再录 SNT→再发微信群截图”的纯内耗流程；1C 实施商喜欢无限叠加审批节点。",
    hpfAction: "砍掉跨系统手抄：删掉重复对账表、删掉“先写日报再译给老板”的汇报环节（改为脉冲打卡+AI 摘要）、删掉面向一线外语员工的繁琐密码体系。",
  },
  {
    id: "03",
    short: "简化优化",
    title: "Step 03 · 简化与优化",
    rule: "工程界最常犯的错误，是去拼命优化一个本不该存在的流程。前两步没做完，绝不许优化。",
    peerMistake: "project44/FourKites 把精力全放在提高 GPS 地图刷新频率上，却没简化“延迟发生后怎么改派与清关”的处置动作，导致客户陷入警报疲劳。",
    hpfAction: "把“老板→员工”沟通简化为单一气泡流：中文输入→自动译俄/哈→附带「查看原文」与语音播报；把复杂阿米巴账目简化为单元实时毛利与可解释 KPI 卡片。",
  },
  {
    id: "04",
    short: "加速循环",
    title: "Step 04 · 加速周期时间",
    rule: "每个周期都能更快，但只能在完成前三步之后提速，否则只是加速制造垃圾。",
    peerMistake: "TradeLens 与老牌 ERP 迭代周期按季度算；部分 AI 翻译直接把未校对哈萨克语丢上生产，造成“加速产出错误”。",
    hpfAction: "本地 Gemma 4 通过绕过思考链将单句翻译压至 1–3s；关键合规单证与哈语输出强制经母语校对表闭环沉淀成术语记忆，越跑越快且越准。",
  },
  {
    id: "05",
    short: "智能体化",
    title: "Step 05 · 自动化与智能体闭环",
    rule: "自动化永远是最后一步。当物理规则干净、本体模型清晰、异常路径明确后，让 AI Agent 接管执行。",
    peerMistake: "Convoy 在单位经济未跑通前用算法猛冲补贴撮合规模，freight 下行周期一来现金流直接崩盘。",
    hpfAction: "吸收 HappyRobot/Augment 与 Palantir AIP 范式，只在验证过的走廊本体 Actions 上放行三语调度、SNT/ESF 预校验与阿米巴分润，人守在合规最后一关。",
  },
];

export const PEERS_DATA: PeerBenchmarkItem[] = [
  {
    id: "flexport",
    name: "Flexport (飞协博)",
    camp: "us",
    campLabel: "欧美货运巨头",
    tag: "数字货代标杆",
    metrics: "FY24 营收约 $21亿 · 参考估值 ~$80亿 · 2025-26 货量增 ~40% 人力仅增 ~5%",
    essence: "首创货代单屏控制塔 + AI 关税模拟器与 10 位 HTS 税号智能助手，强守“AI 推荐 + 持牌报关行人工签字”红线。",
    pitfalls: "2022–23 Dave Clark 照搬亚马逊重资产扩张（租货机、收购 Shopify Logistics），引发连续裁员并错过 2024 有机盈利目标；对中亚五国合规毫无渗透。",
    takeaway: "学其“AI 解耦货量与人数”及 AI 关务人机协同；反其重资产扩张，死守轻资产高利润中间走廊。",
  },
  {
    id: "cargowise",
    name: "WiseTech CargoWise",
    camp: "us",
    campLabel: "欧美货运巨头",
    tag: "全球货代 ERP 霸主",
    metrics: "全球头部货代事实标准 · 单一全局数据库 · SARA 智能体",
    essence: "真正做到订舱、报关、仓储、财务共享同一底层数据库，彻底消灭跨部门二次录入；多国关务引擎极深。",
    pitfalls: "2000 年代密集表格恐龙 UI；流程脆性（漏填一格锁死整单）；按量计费阶梯暴涨；极度依赖天价外部顾问与内部老员工。",
    takeaway: "继承“单一数据源”内核，但用明亮消费级三语界面 + AI 容错补全彻底打死培训成本。",
  },
  {
    id: "p44",
    name: "project44 / FourKites",
    camp: "us",
    campLabel: "欧美货运巨头",
    tag: "实时可视双雄",
    metrics: "全球最大承运商 GPS/EDI 遥测网 · 预测性 ETA",
    essence: "打通海量承运商位置节点数据，把“盲盒运输”变成可预测到达时间（ETA）。",
    pitfalls: "“只看不干”的警报疲劳——告诉你卡车晚了 8 小时，但既不能重算里海船期，也不能用俄/哈语催司机改派；封闭竞争引发同行诉讼内耗。",
    takeaway: "绝不做纯地图打点控制塔！每条延迟预警必须自带 Agentic 修复建议与一键触达责任人。",
  },
  {
    id: "tradelens",
    name: "TradeLens (Maersk + IBM)",
    camp: "fail",
    campLabel: "破产与失败警示",
    tag: "2022 年关停警示",
    metrics: "航运区块链联盟 · 2022 年末正式关停",
    essence: "试图建立全行业统一的电子提单与集装箱状态共享网络。",
    pitfalls: "致命的“竞对拥有生态悖论”——由马士基牵头主导，竞争对手绝不愿把核心客户与运价数据交到对手收费站里。",
    takeaway: "HPF 对外开放走廊协同时必须尊重伙伴数据主权与细粒度权限隔离。",
  },
  {
    id: "convoy",
    name: "Convoy (数字货运独角兽)",
    camp: "fail",
    campLabel: "破产与失败警示",
    tag: "2023 年倒闭警示",
    metrics: "曾估值 $38亿 · 2023年10月核心业务突然关停",
    essence: "自动化甩挂、动态报价与车货匹配算法技术领先。",
    pitfalls: "用互联网“烧钱换规模”逻辑经营低毛利周期性货运；运费下行周期风投一断，现金流瞬间断裂。",
    takeaway: "每一条线、每一个阿米巴单元必须从第一天起算清正毛利与正现金流。",
  },
  {
    id: "manbang",
    name: "满帮 & 运去哪",
    camp: "local",
    campLabel: "中国与哈国本土",
    tag: "中国数字货运双样本",
    metrics: "满帮(公路撮合+闭环) · 运去哪(直连船司透明跨境)",
    essence: "满帮从信息黄页走向交易履约闭环防跳单；运去哪用直连现舱与透明报价打破跨境货代黑箱。",
    pitfalls: "满帮出海踩过海外司机数字习惯缺失的坑；运去哪在海外目的港内陆段同样面临数据断流。",
    takeaway: "靠核心节点与阿米巴绑定防跳单；一线工具必须极轻（手机 PWA），绝不强推重型本地软件。",
  },
  {
    id: "cainiao",
    name: "菜鸟 (Cainiao 智慧物流)",
    camp: "local",
    campLabel: "中国与哈国本土",
    tag: "云边端基础设施标杆",
    metrics: "eHub 全球枢纽 · RFID/AGV · 海外轻量 LEMO PDA",
    essence: "海外 3PL 系统简陋时，与其等对方改 ERP，不如直接发轻量手持端把边缘数据抓回来。",
    pitfalls: "自建全球分拨中心 CapEx 极重；低价平邮向合规高时效转型承受巨大关务阵痛。",
    takeaway: "学其“轻量化边缘端”思路（员工手机里的 PWA 就是零硬件成本超级终端），避开重资产建仓。",
  },
  {
    id: "cis",
    name: "ATI.SU & 1C (哈国本土双壁)",
    camp: "local",
    campLabel: "中国与哈国本土",
    tag: "本土现存核心痛点",
    metrics: "ATI.SU(独联体撮合) · 1C(财务) · IS ESF/SNT/Astana-1",
    essence: "ATI.SU 掌握独联体车货池；1C 卡住哈国企业账务与强制税务电子发票(ESF)、货物随行单(SNT)申报。",
    pitfalls: "商业撮合、内部记账、海关和聊天软件完全割裂！跨系统反复敲单，SNT 稍有不符直接扣车罚款。",
    takeaway: "HPF 最大的结构性护城河——打造中亚首个打通业务单、SNT/ESF 预检与三语现场协同的合规中枢。",
  },
  {
    id: "happyrobot",
    name: "HappyRobot / Augment / FleetWorks",
    camp: "ai",
    campLabel: "AI原生与本体范式",
    tag: "2025–26 Agentic 新贵",
    metrics: "HappyRobot $44M B轮 · Augment 累计 $210M · FleetWorks $17M",
    essence: "跳过让人填表单的 SaaS，派多模态 AI 数字同事直接打电话催司机、读邮件建单、回写 ERP。",
    pitfalls: "聚焦北美英语公路市场，既不懂中俄哈三语与欧亚换轨，也不管企业内部文化与分钱激励。",
    takeaway: "吸收其“多模态 Agent 直接推进履约”范式，叠加上 HPF 三语与阿米巴组织底座，形成跨维超越！",
  },
  {
    id: "palantir",
    name: "Palantir AIP / SpaceX Warp",
    camp: "ai",
    campLabel: "AI原生与本体范式",
    tag: "工业 OS 终极范式",
    metrics: "Palantir Ontology(对象-关系-动作) · SpaceX 自研 Warp ERP",
    essence: "构建企业数字孪生 Ontology（Objects + Links + Actions），让 LLM 在权限护栏内安全调用真实动作。",
    pitfalls: "Palantir 实施成本动辄数百万美元且依赖驻场团队，中小跨境企业用不起。",
    takeaway: "HPF 用轻量现代栈复刻“本体中台 + 假设确认驾驶舱”精髓，成本不到 1%，敏捷度高 100 倍。",
  },
];

export const RADAR_AXES = [
  "单一本体/零重录",
  "中间走廊/SNT合规",
  "Agentic自主执行",
  "中俄哈无墙协同",
  "阿米巴/精神激励",
  "单位经济反脆弱",
  "本地AI数据主权",
  "零培训极速UX",
];

export const RADAR_SERIES: RadarSeriesItem[] = [
  {
    id: "hpf",
    name: "HPF KZ 1000x (目标态)",
    color: "#D71920",
    defaultOn: true,
    scores: [9.5, 9.8, 9.2, 9.8, 9.6, 9.5, 9.4, 9.6],
    notes: [
      "Corridor Ontology 只读映射业务交易底座",
      "原生预检 IS ESF/SNT/Astana-1 + 五国换轨规则",
      "三语语音+单证 Agent 预审+人类合规门禁",
      "中俄哈实时双向翻译+每日文化故事墙",
      "阿米巴单元实时毛利公示+TUP+情绪脉搏",
      "零风投补贴，单票/单元正毛利铁律",
      "本地 Gemma 4 数据不出域 + Edge 确定性核算",
      "明亮轻界面免密/企微直达，30 秒零培训上手",
    ],
  },
  {
    id: "flexport",
    name: "Flexport",
    color: "#16387E",
    defaultOn: true,
    scores: [8.5, 3.0, 8.2, 1.5, 1.0, 6.2, 4.5, 8.8],
    notes: [
      "单屏控制塔数据整合能力极强",
      "强在美欧海空清关，中亚/SNT 几乎空白",
      "AI 关税模拟器与报关分类已规模化落地",
      "英语中心化，无中俄哈一线协同架构",
      "纯西方雇佣制，经历多轮裁员震荡",
      "曾因重资产扩张大幅亏损，现重回精简纪律",
      "公有云 SaaS 架构",
      "现代 Web 控制塔体验行业顶尖",
    ],
  },
  {
    id: "cargowise",
    name: "CargoWise",
    color: "#ba7219",
    defaultOn: true,
    scores: [9.2, 5.5, 7.0, 2.0, 1.0, 8.0, 5.0, 2.5],
    notes: [
      "全局单一数据库是其核心护城河",
      "具备国际通用报关深度，但缺乏本地 SNT 敏捷适配",
      "SARA 代理可自动抓邮件建单，但刚性偏高",
      "传统多语言菜单，无实时口语翻译与文化沟通",
      "纯流程 ERP，无员工激励与组织脉搏层",
      "现金牛盈利能力极强，但对使用方收费高昂",
      "云托管为主，企业深度绑定生态",
      "密集表格与复杂认证体系，学习曲线极陡",
    ],
  },
  {
    id: "cis_stack",
    name: "1C + ATI.SU (本土现状)",
    color: "#24a36a",
    defaultOn: true,
    scores: [2.2, 8.0, 1.5, 4.5, 1.5, 7.0, 8.5, 3.0],
    notes: [
      "ATI 撮合、1C 账务、微信沟通严重割裂",
      "1C 强制挂接哈国 ESF/SNT，但靠人工核对",
      "几乎无 Agentic 自动执行，依赖人工电话催单",
      "俄/哈本地使用习惯好，但中国老板完全看不懂",
      "仅记账发薪，无法驱动精神愿景与实时阿米巴",
      "本土低成本生存，但靠堆人扩张效率低",
      "本地服务器部署，数据可控但呈孤岛态",
      "1C 界面繁琐，一线多靠社交软件替代",
    ],
  },
  {
    id: "happyrobot",
    name: "HappyRobot / Augment",
    color: "#5b3ee4",
    defaultOn: false,
    scores: [6.0, 2.0, 9.5, 2.0, 1.0, 7.5, 5.0, 8.5],
    notes: [
      "通过 API/RPA 回写客户已有 TMS",
      "专注北美标准货运，无中亚多式联运合规知识",
      "语音通话与邮件自动推进履约属于全球天花板",
      "英语/西语为主，缺少中亚小语种与内部跨语桥",
      "纯执行效率工具，无组织激励与价值观体系",
      "以替客户省人力按任务收费，单位经济健康",
      "云端商业大模型驱动",
      "以对话与自动执行替代复杂表单界面",
    ],
  },
];

export const GUARDRAILS_DATA: GuardrailItem[] = [
  {
    num: "01",
    title: "绝不把管人中台耦合进业务事务库",
    peerCase: "传统公司把绩效/文化硬塞进 ERP/CRM 生产库，算错一次奖金污染订单数据，迭代激励需等业务库排期数月。",
    hpfRule: "铁律：管人/决策中台彻底独立且趴在业务系统之上「只读不回写」，算错了删掉重来零风险。",
  },
  {
    num: "02",
    title: "绝不用 VC 烧钱逻辑做负毛利货运",
    peerCase: "Convoy 烧光融资补贴车货匹配、Flexport 扩张期重金租飞机，运费周期一下行立刻失血断链。",
    hpfRule: "第一性现金流纪律：每一票货、每一个阿米巴单元必须算清正毛利与回款周期，AI 用来砍摩擦而非补贴运价。",
  },
  {
    num: "03",
    title: "绝不建「只报警不执行」的控制塔",
    peerCase: "project44 早期给客户每天发几百条“车辆延迟”推送，却没有给出下一步动作，导致用户直接屏蔽。",
    hpfRule: "所有异常绑定 Action：系统抛出异常时同步带出损耗测算、假设卡与三语一线调度指令。",
  },
  {
    num: "04",
    title: "绝不做「强迫伙伴交底牌」的中心化联盟",
    peerCase: "TradeLens 被竞对抵制关停：马士基既当裁判又当运动员，同行拒绝上传核心商业数据。",
    hpfRule: "对外开放走廊协同时坚持最小必要数据原则与严格权限隔离，绝不转售伙伴底价。",
  },
  {
    num: "05",
    title: "绝不让高风险合规/哈语单证无兜底直发",
    peerCase: "实测本地 Gemma 4 哈语存在约半数翻车（如“装车”译成“扫盲”）；SNT 错一字直接扣车罚款。",
    hpfRule: "学 Flexport 持牌审核双保险：高风险词拦截 + 强制「待母语校对」开关 + 人类合规签核。",
  },
  {
    num: "06",
    title: "绝不生搬硬套狼性高浮动到中亚团队",
    peerCase: "照搬低底薪高提成去哈国导致员工缺乏安全感迅速流失；公开个人工资引发剧烈内耗。",
    hpfRule: "60–70% 稳定底薪打底 + 浮动作惊喜；单元账公开、个人薪资严格保密；分配承诺绝不向下反悔。",
  },
  {
    num: "07",
    title: "绝不陷入「恐龙级全能 ERP」复杂度陷阱",
    peerCase: "CargoWise 与 1C 功能庞杂，新员工培训数周仍不敢点错，一线退回微信群口头沟通。",
    hpfRule: "一线只用极简轻量工作台（文化/对话/术语/打卡/阿米巴看板），复杂校验全部压进后台引擎。",
  },
];

export const ARCH_LAYERS: ArchLayerItem[] = [
  {
    level: "L4",
    name: "交互与驾驶舱层 · 明亮轻量多端触点",
    nodes: [
      {
        id: "ceo_os",
        title: "CEO 假设-确认驾驶舱 + 官网门户",
        badge: "已接入 hpf.kz",
        desc: "版本化经营假设审批 + 四语品牌官网 + 蓝图实战工作台",
        realAsset: "hpf.kz Cloudflare Workers + /blueprint/ 实战中枢",
        upgrade: "把老板从“到处问情况”解放为审批带置信度与可证伪指标的经营假设卡。",
        stack: "Astro + React 19 + Cloudflare Workers",
        boundary: "老板只看中文与汇总洞察，不直接陷入琐碎外语表单。",
      },
      {
        id: "emp_pwa",
        title: "一线员工三语 PWA 终端",
        badge: "独立组织端",
        desc: "文化主页 / 双向带原文气泡对话 / 荣誉故事墙 / 每日心情脉搏",
        realAsset: "HPFManage / ONE (三语文化、对话、脉搏与 Web Push 架构)",
        upgrade: "与边缘术语校准库、异常三语工单直连，消除一线重复汇报。",
        stack: "PWA + Service Worker + Web Speech",
        boundary: "彻底替代零散社交群指令，严守个人薪资隐私。",
      },
      {
        id: "sso_hub",
        title: "集团统一身份中枢 (SSO IdP)",
        badge: "OIDC + 企微",
        desc: "全集团统一 OIDC 认证，企业微信扫码/静默登录",
        realAsset: "HPFAuth (one.huapengfei.com OIDC + Postgres)",
        upgrade: "逐一收口业务与管理后台登录入口，实现一次认证处处通行。",
        stack: "Express + oidc-provider + Postgres",
        boundary: "IdP 只管“你是谁(认证)”，各系统自管“你能干什么(授权)”。",
      },
    ],
  },
  {
    level: "L3",
    name: "智能体执行层 · 三语数字同事集群",
    nodes: [
      {
        id: "trilingual_agent",
        title: "三语术语校准与文化对齐 Agent",
        badge: "本工作台可实测",
        desc: "中↔俄/哈翻译 + 术语拦截防错译 + 故事库与每日一条",
        realAsset: "本地 Gemma 4 / Qwen + 哈语防呆拦截规则库",
        upgrade: "母语者锁定术语优先匹配，杜绝“装车→扫盲”类语义事故。",
        stack: "Term Guard Engine + Local/Cloud LLM",
        boundary: "高风险译文默认带「待母语校对」标记。",
      },
      {
        id: "compliance_agent",
        title: "SNT / IS ESF / Astana-1 预审 Agent",
        badge: "Workers 边缘在线",
        desc: "发车前交叉核验 HS 编码、物理重量守恒、SNT/ESF 与 2026 VAT",
        realAsset: "/_hpf/corridor-os/snt-audit 无状态确定性边缘引擎",
        upgrade: "在口岸 24 小时前拦截单货不符，直接绑定人类合规签核门禁。",
        stack: "TypeScript Deterministic Rule Engine",
        boundary: "AI 只做预检与建议，最终报关放行必须由人签核。",
      },
      {
        id: "amoeba_agent",
        title: "阿米巴实时核算与异常调度 Agent",
        badge: "Workers 边缘在线",
        desc: "BigInt 精确分钱算账 + 突发口岸异常损耗测算 + 三语催办草稿",
        realAsset: "/_hpf/corridor-os/amoeba-sim BigInt 分钱引擎",
        upgrade: "对接只读运单后实时计算押车对单元池的影响并自动草拟三语调度指令。",
        stack: "BigInt Cent Ledger + Trilingual Dispatch",
        boundary: "只读核算，严禁篡改底层财务账套。",
      },
    ],
  },
  {
    level: "L2",
    name: "语义本体中台层 · Corridor Ontology (只读映射)",
    nodes: [
      {
        id: "corridor_ontology",
        title: "中间走廊数字孪生本体 (Objects · Links · Actions)",
        badge: "核心解耦架构",
        desc: "将散落数据抽象为 Shipment / Waypoint / CustomsDoc / Unit，统一语义访问",
        realAsset: "设计蓝图核心层 · 对接只读快照模式",
        upgrade: "让上层驾驶舱与 AI 只需问语义对象，无需关心各子系统底层表结构。",
        stack: "Read-Only Projections + Action Registry",
        boundary: "严格「只读不回写」物理业务主库，算错可随时重建。",
      },
    ],
  },
  {
    level: "L1",
    name: "既有业务操作系统 · 稳态交易底座",
    nodes: [
      {
        id: "biz_crm_ltl",
        title: "HPFCRM / KZLTL / HPFENGINE / Esil",
        badge: "稳态生产底座",
        desc: "客户报价、零担拼车、多式联运订单、财务总账与 TIR 业务执行",
        realAsset: "各专业生产交易系统各自稳态演进",
        upgrade: "仅向外吐出只读事件流与报表快照，不被管理实验拖慢节奏。",
        stack: "Postgres RLS / BigInt Finance / OIDC",
        boundary: "绝不让管理层或未验证 AI 脚本直写生产订单表。",
      },
      {
        id: "biz_bos_fleet",
        title: "HPFBOS / 3D 装箱 / 车队运营",
        badge: "口岸现场底座",
        desc: "七环节口岸现场作业、3D 配载预览、押车预警与车辆定位",
        realAsset: "bos.huapengfei.com 七环节取证与立体作业台",
        upgrade: "把现场滞留与装载指标作为遥测信号喂给走廊本体。",
        stack: "Next.js + Postgres + Telemetry",
        boundary: "现场作业保持极简稳定，不额外强加后台复杂度。",
      },
    ],
  },
  {
    level: "L0",
    name: "物理现实与国家监管边缘 · 五国关口",
    nodes: [
      {
        id: "edge_state",
        title: "国家监管网关 (IS ESF / SNT / Astana-1 / e-CMR)",
        badge: "外部硬约束",
        desc: "哈国电子发票、货物随行单、海关申报与跨国电子运单",
        realAsset: "哈国国税与海关硬性合规规范（含 2026 VAT 16%）",
        upgrade: "通过 L3 预审引擎在出发前对齐全部字段。",
        stack: "Structured Manifest Validation",
        boundary: "100% 合规为本：宁可慢一天，不碰红线。",
      },
      {
        id: "edge_physical",
        title: "物理运力与口岸节点 (换轨 / 里海轮渡 / 卡车)",
        badge: "物理世界原子",
        desc: "西安集结、霍尔果斯 1435↔1520mm 换轨、阿克套/库里克轮渡、欧洲交付",
        realAsset: "真实在途集装箱、卡车与港口天气窗口",
        upgrade: "以精确信息流对冲物理世界换轨与大风停航的不确定性。",
        stack: "Waypoint Telemetry + Field Updates",
        boundary: "尊重物理极限，绝不以软件幻想代替现实运力。",
      },
    ],
  },
];

export const FLOW_SCENARIOS: Record<string, { text: string; activeIds: string[]; redIds: string[] } | null> = {
  none: null,
  cargo: {
    text: "模拟 A 已激活：订单进入走廊本体 → L3 合规 Agent 预检 SNT/ESF 与哈语品名 → 拦截高危差错并要求人工签核 → 零扣关放行过境。",
    activeIds: ["biz_crm_ltl", "corridor_ontology", "compliance_agent", "edge_state", "ceo_os"],
    redIds: ["compliance_agent", "edge_state"],
  },
  org: {
    text: "模拟 B 已激活：老板驾驶舱发出指令/表扬 → 三语 Agent 经术语校验后译成俄/哈直达员工 PWA → 阿米巴实时毛利与脉搏回流。",
    activeIds: ["ceo_os", "trilingual_agent", "amoeba_agent", "corridor_ontology", "emp_pwa"],
    redIds: ["emp_pwa", "amoeba_agent"],
  },
  exception: {
    text: "模拟 C 已激活：霍尔果斯/阿克套物理节点爆发延迟 → 本体测算对阿米巴毛利损耗 → 调度 Agent 生成三语催办草稿并提交 CEO 假设卡。",
    activeIds: ["edge_physical", "corridor_ontology", "amoeba_agent", "trilingual_agent", "ceo_os"],
    redIds: ["edge_physical", "ceo_os"],
  },
};

export const CORRIDOR_WAYPOINTS: CorridorWaypointItem[] = [
  {
    code: "XIAN",
    name: "西安集结中心",
    day: "D0 · 0 km",
    physics: "国内货源集拼、3D 装箱优化、国内出口报关与多语客户建档。",
    peerPain: "手工填 Excel 装箱单，到哈国后再人工重译一遍，错漏频发。",
    hpfBreakthrough: "一次建档即触发 L3 合规 Agent 预生成标准俄/哈双语随行单草稿。",
    gain: "建档耗时 ↓ 80%",
  },
  {
    code: "KHORGOS",
    name: "霍尔果斯 / 多斯特克",
    day: "D4 · ~3,100 km",
    physics: "1435↔1520mm 换轨 + 电子排队 + SNT/Astana-1 核心核验点。",
    peerPain: "SNT 随行单与重磅/税号不符直接被税局系统拦车罚款，日均损失 $200+。",
    hpfBreakthrough: "发车前 24h AI 三维预检（本页面可立即实测），口岸前消灭低级差错。",
    gain: "单证扣车率逼近 0",
  },
  {
    code: "AKTAU",
    name: "阿克套 / 库里克港",
    day: "D9 · 里海东岸",
    physics: "陆海转换核心港口，强受滚装轮渡泊位与里海大风窗口影响。",
    peerPain: "控制塔只告诉你“船晚了”，多时区电话催爆依然信息断层。",
    hpfBreakthrough: "库里克绿通指数基线 + 异常触发后自动重算巴库接驳并草拟三语通知。",
    gain: "无效沟通催单 ↓ 75%",
  },
  {
    code: "BAKU",
    name: "巴库 (阿塞拜疆)",
    day: "D11 · 里海西岸",
    physics: "里海卸船转铁路/公路，跨国过境担保与多语交接关键节点。",
    peerPain: "各段代理各自为战，单据断头，出事互相推诿。",
    hpfBreakthrough: "统一本体串联前后段，“可信立身”留痕清晰切分责任与单元成本。",
    gain: "交接黑盒消除 100%",
  },
  {
    code: "TBILISI",
    name: "第比利斯 (格鲁吉亚)",
    day: "D13 · 南高加索走廊",
    physics: "经波季港或土耳其陆路分流至欧洲的动态路径权衡点。",
    peerPain: "静态路由写死，黑海拥堵时无法快速重算利润最优解。",
    hpfBreakthrough: "异常模拟即刻输出“改道假设卡”，比对 SLA 违约金与分流毛利。",
    gain: "改道决策快 10×",
  },
  {
    code: "EUROPE",
    name: "欧洲目的港/站",
    day: "~D18 · ~11,000 km",
    physics: "欧盟清关、VAT 合规交付、POD 签收与多段结算归集。",
    peerPain: "货到一月算不清账，一线不知道这票赚没赚、奖金有多少。",
    hpfBreakthrough: "POD 回传即刻结算阿米巴单元池（单元账公开、个人薪保密）。",
    gain: "结算周期月级→小时级",
  },
];

export const ROADMAP_PHASES: RoadmapPhaseItem[] = [
  {
    id: "p0",
    label: "Phase 0 · 已建成基石",
    window: "已完成 (2026-06 起)",
    status: "已验证跑通",
    goal: "以零业务耦合方式立住集团官网与跨语管理/认证基础底座。",
    milestones: [
      "hpf.kz 四语官网与 EmDash 中文后台、SEO v2.0 闭环上线",
      "HPFAuth 集团 OIDC + 企微认证及独立组织对话原型验证跑通",
      "沉淀组织灵魂（愿景/使命/四价值观）与本地翻译踩坑经验库",
    ],
    gate: "✅ 线上 hpf.kz 稳定运行，零回归，为实战工作台提供统一公网入口。",
    nonGoals: "不把管人实验写入生产交易表；不依赖外部不可控服务。",
  },
  {
    id: "p1",
    label: "Phase 1 · 合规预检与三语校对（已集成）",
    window: "第 0 – 90 天",
    status: "本页实战工作台可运行",
    goal: "上线 SNT/ESF 合规预审门禁、三语术语防错译校准库、价值观故事墙与老板假设卡。",
    milestones: [
      "部署 /_hpf/corridor-os/snt-audit 边缘确定性合规引擎（含 Gemma4 哈语错译拦截）",
      "上线 12 项中间走廊核心术语校准库（区分已核对 vs 待母语终审）",
      "上线四价值观三语故事荣誉墙与 CEO 假设-确认卡片",
    ],
    gate: "🎯 退出门禁：哈语关键术语母语盲测 ≥ 95%；合规预检测试集差错拦截率 100%。",
    nonGoals: "暂不开放无人工签核的自动报关提交。",
  },
  {
    id: "p2",
    label: "Phase 2 · 只读阿米巴与异常自愈（已集成沙盒）",
    window: "第 3 – 9 个月",
    status: "本页模拟器可运行",
    goal: "上线 BigInt 阿米巴分钱引擎与走廊异常自动调度草稿流，实现“单票透明、分钱即时”。",
    milestones: [
      "部署 /_hpf/corridor-os/amoeba-sim 精确分钱引擎（强制单元透明、个人薪保密）",
      "异常发生自动生成损耗测算、假设卡与中/俄/哈三语一线调度指令",
      "只读对接上游 KZLTL / HPFBOS 实测订单快照替换示范基准",
    ],
    gate: "🎯 退出门禁：阿米巴单元对账脱离人工 Excel；30 人核心团队人均吞吐提升 ≥ 3×。",
    nonGoals: "严禁向交易主库回写脏数据；严禁套用低底薪高压模式。",
  },
  {
    id: "p3",
    label: "Phase 3 · 生态开放与千倍杠杆",
    window: "第 9 – 24 个月",
    status: "下一演进阶段",
    goal: "面向外部车队与客户提供中立走廊透明门户，叠加核心骨干 TUP 长期合伙人激励。",
    milestones: [
      "开放零侵入客户/车队追踪与单证协同入口（严守 TradeLens 教训保护数据主权）",
      "语音调度升级（Whisper + 哈本土 ISSAI Soyle / ElevenLabs）实现全语音无障碍调度",
      "落地 3–8 名核心骨干虚拟股 TUP，将中亚走廊能力模块化复制",
    ],
    gate: "🎯 退出门禁：外部伙伴无需重软件即可完成 80% 节点回传；货量 10× 时后台协调岗增幅 < 15%。",
    nonGoals: "绝不重资产自建低效车队与码头；绝不偏离中间走廊垂直深度。",
  },
];
