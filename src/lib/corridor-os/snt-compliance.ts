import type { AuditSeverity, SntAuditFinding, SntAuditRequest, SntAuditResult } from "./types";

const ENGINE_VERSION = "corridor-snt-guard/2026.12";

// Known AI Kazakh mistranslations observed in production Gemma 4 / rejected Hunyuan tests.
const KNOWN_KK_TRAPS: Array<{ pattern: RegExp; reasonZh: string; reasonEn: string; reasonRu: string }> = [
  {
    pattern: /сауат\s*ашу/i,
    reasonZh: "检测到 Gemma 4 高危错译「сауат ашу（扫盲）」替代了「装车 (тиеу)」，发往口岸将引发严重误解。",
    reasonEn: "Detected Gemma 4 mistranslation 'сауат ашу' (literacy) instead of cargo loading ('тиеу').",
    reasonRu: "Обнаружена ошибка перевода Gemma 4 «сауат ашу» (ликбез) вместо погрузки («тиеу»).",
  },
  {
    pattern: /[\u0600-\u06FF]/,
    reasonZh: "检测到阿拉伯字母拼写（非哈萨克斯坦官方西里尔哈语），已被哈国单证规范禁止。",
    reasonEn: "Detected Arabic-script Kazakh characters; Kazakhstan official manifests require Cyrillic Kazakh.",
    reasonRu: "Обнаружена арабская графика вместо официальной кириллицы Казахстана.",
  },
];

function sanitizeText(val: unknown, maxLen = 200): string {
  return typeof val === "string" ? val.trim().slice(0, maxLen) : "";
}

function toFiniteNumber(val: unknown, fallback = 0): number {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

export function runSntComplianceAudit(raw: Partial<SntAuditRequest>): SntAuditResult {
  const req: SntAuditRequest = {
    shipmentRef: sanitizeText(raw.shipmentRef, 64) || "HPF-DRAFT-001",
    checkpoint: raw.checkpoint ?? "khorgos_nur_zholy",
    hsCode: sanitizeText(raw.hsCode, 20).replace(/\s+/g, ""),
    grossWeightKg: toFiniteNumber(raw.grossWeightKg, 0),
    netWeightKg: toFiniteNumber(raw.netWeightKg, 0),
    invoiceValueUsd: toFiniteNumber(raw.invoiceValueUsd, 0),
    sntFiled: Boolean(raw.sntFiled),
    esfSynced: Boolean(raw.esfSynced),
    taxRegime: raw.taxRegime ?? "intl_transit",
    cargoMode: raw.cargoMode ?? "general",
    tempSetpointC: raw.tempSetpointC === null || raw.tempSetpointC === undefined ? null : toFiniteNumber(raw.tempSetpointC, NaN),
    unNumber: sanitizeText(raw.unNumber, 16),
    commodityZh: sanitizeText(raw.commodityZh, 180),
    commodityRu: sanitizeText(raw.commodityRu, 180),
    commodityKk: sanitizeText(raw.commodityKk, 180),
    nativeReviewed: Boolean(raw.nativeReviewed),
  };

  const findings: SntAuditFinding[] = [];

  // 1. HS Code format check (6 to 10 digits)
  if (!/^\d{6,10}$/.test(req.hsCode)) {
    findings.push({
      code: "HS_CODE_INVALID",
      severity: "BLOCK",
      field: "hsCode",
      titleZh: "HS 税号格式不合规",
      titleEn: "Invalid HS tariff code",
      titleRu: "Некорректный код ТН ВЭД / HS",
      detailZh: `当前 HS 编码「${req.hsCode || "空"}」不符合 EAEU/哈萨克斯坦 6–10 位纯数字编码规范，Astana-1 报关将被自动退单。`,
      detailEn: `HS code "${req.hsCode || "empty"}" must be 6–10 digits for EAEU/Astana-1 declaration.`,
      detailRu: `Код ТН ВЭД «${req.hsCode || "пусто"}» должен содержать 6–10 цифр для Astana-1.`,
      actionZh: "由持牌报关行或 AI 税则助手补全 10 位 EAEU 编码。",
    });
  }

  // 2. Physical conservation of mass check
  if (req.grossWeightKg <= 0 || req.netWeightKg <= 0) {
    findings.push({
      code: "WEIGHT_MISSING",
      severity: "BLOCK",
      field: "grossWeightKg",
      titleZh: "毛重或净重缺失",
      titleEn: "Missing gross or net weight",
      titleRu: "Не указан вес брутто или нетто",
      detailZh: "物理重量必须大于 0 kg，否则口岸过磅无法放行。",
      detailEn: "Both gross and net weights must exceed 0 kg.",
      detailRu: "Вес брутто и нетто должен быть больше 0 кг.",
      actionZh: "回填真实装箱毛重与净重。",
    });
  } else if (req.netWeightKg > req.grossWeightKg) {
    findings.push({
      code: "WEIGHT_PHYSICS_VIOLATION",
      severity: "BLOCK",
      field: "netWeightKg",
      titleZh: "净重大于毛重（违反物理守恒）",
      titleEn: "Net weight exceeds gross weight",
      titleRu: "Вес нетто превышает вес брутто",
      detailZh: `净重 (${req.netWeightKg} kg) > 毛重 (${req.grossWeightKg} kg)，霍尔果斯/多斯特克重磅比对将直接触发查验扣车。`,
      detailEn: `Net weight (${req.netWeightKg} kg) > gross weight (${req.grossWeightKg} kg) will trigger automatic border hold.`,
      detailRu: `Нетто (${req.netWeightKg} кг) > брутто (${req.grossWeightKg} кг) приведёт к задержке на границе.`,
      actionZh: "立即核对装箱单并更正包装皮重。",
    });
  } else if (req.grossWeightKg > 24000 && (req.checkpoint === "khorgos_nur_zholy" || req.checkpoint === "dostyk_alashankou")) {
    findings.push({
      code: "KHORGOS_AXLE_WEIGHT_ALERT",
      severity: "WARN",
      field: "grossWeightKg",
      titleZh: "公路单车超 24 吨轴荷预警",
      titleEn: "Road axle-weight threshold warning (>24t)",
      titleRu: "Предупреждение по осевой нагрузке (>24 т)",
      detailZh: `当前毛重 ${req.grossWeightKg} kg 接近/超过中哈公路口岸常规限重，可能产生超限罚款或强制倒装。`,
      detailEn: `Gross weight ${req.grossWeightKg} kg risks road axle fines at Khorgos/Dostyk.`,
      detailRu: `Брутто ${req.grossWeightKg} кг создаёт риск штрафа за перегруз на Нур Жолы / Достыке.`,
      actionZh: "建议分车配载或转 1520mm 宽轨铁路运输。",
    });
  }

  // 3. Invoice value & Kazakhstan SNT / IS ESF mandatory gate
  if (req.invoiceValueUsd <= 0) {
    findings.push({
      code: "INVOICE_VALUE_INVALID",
      severity: "BLOCK",
      field: "invoiceValueUsd",
      titleZh: "发票申报货值无效",
      titleEn: "Invalid commercial invoice value",
      titleRu: "Некорректная инвойсовая стоимость",
      detailZh: "商业发票金额必须大于 0 USD，否则无法通过海关审价与 SNT 校验。",
      detailEn: "Invoice value must exceed $0 USD for customs valuation.",
      detailRu: "Стоимость по инвойсу должна быть больше 0 USD.",
      actionZh: "填入与商业发票一致的申报货值。",
    });
  }

  const isKzBorder =
    req.checkpoint === "khorgos_nur_zholy" ||
    req.checkpoint === "dostyk_alashankou" ||
    req.checkpoint === "aktau_kuryk_port";

  if (isKzBorder && !req.sntFiled) {
    findings.push({
      code: "SNT_MANDATORY_MISSING",
      severity: "BLOCK",
      field: "sntFiled",
      titleZh: "哈萨克斯坦 SNT 货物随行单未签发",
      titleEn: "Mandatory Kazakhstan SNT missing",
      titleRu: "Не оформлена обязательная СНТ (РК)",
      detailZh: "进入哈萨克斯坦境内口岸前必须在线签发电子 SNT，未签发将导致国税系统自动阻断并高额罚款。",
      detailEn: "Electronic SNT is mandatory prior to KZ border entry; missing SNT causes immediate tax hold and fines.",
      detailRu: "Электронная СНТ обязательна до въезда в РК; отсутствие ведёт к блокировке и штрафу.",
      actionZh: "先在 IS ESF 门户生成并确认 SNT 编号后再发车。",
    });
  }

  if (isKzBorder && !req.esfSynced) {
    findings.push({
      code: "IS_ESF_DESYNC",
      severity: "WARN",
      field: "esfSynced",
      titleZh: "IS ESF 电子发票与 1C 尚未同步",
      titleEn: "IS ESF & 1C ledger not yet synced",
      titleRu: "ИС ЭСФ ещё не синхронизирована с 1С",
      detailZh: "存在先发车后补票的开票脱节风险，建议在出境/入库前完成 ESF 与业务单号绑定。",
      detailEn: "Invoice sync lag risks mismatch between 1C accounting and state portal.",
      detailRu: "Рассинхронизация ЭСФ с 1С создаёт налоговые риски при закрытии рейса.",
      actionZh: "推送只读预填包至财务专员核对 ESF。",
    });
  }

  // 4. 2026 Kazakhstan VAT regime notice
  if (req.taxRegime === "kz_domestic") {
    findings.push({
      code: "KZ_2026_VAT_16",
      severity: "WARN",
      field: "taxRegime",
      titleZh: "适用 2026 哈国标准 VAT 16% 税制提示",
      titleEn: "Kazakhstan 2026 standard 16% VAT check",
      titleRu: "Проверка ставки НДС РК 16% (с 2026 г.)",
      detailZh: "哈萨克斯坦自 2026-01-01 起标准增值税率为 16%；若属国际过境联运，请核实是否应切换为 0% 国际运输税率。",
      detailEn: "KZ standard VAT is 16% from 2026-01-01; confirm if 0% international transport exemption applies.",
      detailRu: "С 2026 г. базовая ставка НДС в РК — 16%; проверьте право на ставку 0% для международного транзита.",
      actionZh: "财务核对运输合同性质后确认税码。",
    });
  }

  // 5. Cold-chain & Dangerous Goods hard gate
  if (req.cargoMode === "reefer" && (req.tempSetpointC === null || Number.isNaN(req.tempSetpointC))) {
    findings.push({
      code: "REEFER_SETPOINT_MISSING",
      severity: "BLOCK",
      field: "tempSetpointC",
      titleZh: "冷链温控设定点缺失",
      titleEn: "Missing reefer temperature setpoint",
      titleRu: "Не указан температурный режим рефрижератора",
      detailZh: "冷链货物必须明确温区（如 -18°C 或 +4°C）与 ATP 证书核验，否则果蔬/生鲜将在霍尔果斯延误腐损。",
      detailEn: "Reefer cargo requires explicit temperature setpoint and ATP certificate check.",
      detailRu: "Для рефгруза обязательны целевая температура и проверка сертификата ATP.",
      actionZh: "填入合同温控区间并检查预冷验收记录。",
    });
  }

  if (req.cargoMode === "dg" && !/^UN\d{4}$/i.test(req.unNumber ?? "")) {
    findings.push({
      code: "DG_UN_NUMBER_MISSING",
      severity: "BLOCK",
      field: "unNumber",
      titleZh: "危险品 UN 编号缺失或格式错误",
      titleEn: "Missing or invalid UN dangerous goods code",
      titleRu: "Отсутствует или неверен номер ООН (UN) для опасного груза",
      detailZh: "锂电池/储能等危险品必须填写标准 4 位 UN 编号（如 UN3480 / UN3481）及 MSDS 随车。",
      detailEn: "Dangerous goods require a valid UNxxxx code (e.g. UN3480) and MSDS documentation.",
      detailRu: "Опасный груз требует кода формата UNxxxx (напр., UN3480) и паспорта MSDS.",
      actionZh: "补全 UN 编号及跨里海轮渡危险品批复。",
    });
  }

  // 6. Trilingual & Gemma 4 Kazakh safety gate (Red Line #5 from Blueprint)
  const kkCombined = `${req.commodityKk} ${req.commodityRu}`;
  for (const trap of KNOWN_KK_TRAPS) {
    if (trap.pattern.test(kkCombined)) {
      findings.push({
        code: "KK_MISTRANSLATION_TRAP",
        severity: "BLOCK",
        field: "commodityKk",
        titleZh: "拦截高危哈语 AI 误译陷阱",
        titleEn: "Blocked critical Kazakh AI mistranslation",
        titleRu: "Заблокирована критическая ошибка ИИ-перевода (каз.)",
        detailZh: trap.reasonZh,
        detailEn: trap.reasonEn,
        detailRu: trap.reasonRu,
        actionZh: "立即从三语术语校准库拉取标准译文，禁止直接发往现场。",
      });
    }
  }

  if (!req.commodityZh || !req.commodityRu || !req.commodityKk) {
    findings.push({
      code: "TRILINGUAL_COMMODITY_INCOMPLETE",
      severity: "WARN",
      field: "commodityKk",
      titleZh: "中/俄/哈三语品名尚未齐备",
      titleEn: "Trilingual commodity names incomplete",
      titleRu: "Неполное трёхъязычное описание груза",
      detailZh: "面向跨国与哈国本土清关的货物品名建议同时备齐中、俄、哈三语。",
      detailEn: "Provide ZH, RU, and KK commodity descriptions for cross-border handoffs.",
      detailRu: "Рекомендуется указать наименование груза на ZH, RU и KK.",
      actionZh: "调用术语校准库自动补全三语品名。",
    });
  }

  if (!req.nativeReviewed) {
    findings.push({
      code: "NATIVE_REVIEW_REQUIRED",
      severity: "WARN",
      field: "nativeReviewed",
      titleZh: "待母语校对门禁（Gemma 4 防护）",
      titleEn: "Pending native speaker review gate",
      titleRu: "Требуется проверка носителем языка",
      detailZh: "根据蓝图红线 #5：本地大模型哈语译文不得无校对直接用于正式单证，必须由俄/哈母语专员确认。",
      detailEn: "Per Blueprint Guardrail #5, AI-translated Kazakh/Russian terms require native review before dispatch.",
      detailRu: "По правилу #5 ИИ-перевод на казахский/русский должен быть проверен носителем перед отправкой.",
      actionZh: "勾选「母语校对已确认」或转交驻哈同事复核。",
    });
  }

  const blockCount = findings.filter((f) => f.severity === "BLOCK").length;
  const warnCount = findings.filter((f) => f.severity === "WARN").length;
  const status: AuditSeverity = blockCount > 0 ? "BLOCK" : warnCount > 0 ? "WARN" : "PASS";
  const riskScore = Math.min(100, blockCount * 35 + warnCount * 14 + (req.invoiceValueUsd >= 100000 ? 8 : 0));
  const gateRequired = status !== "PASS" || req.invoiceValueUsd >= 50000;

  const summaryZh =
    status === "BLOCK"
      ? `阻断放行：发现 ${blockCount} 项硬性合规/物理错误、${warnCount} 项风险提示，必须在发车前解决。`
      : status === "WARN"
        ? `警告待核：无硬阻断，但存在 ${warnCount} 项需人工/母语门禁确认的风险项。`
        : "全部预检项通过，物理重量、SNT/ESF 与三语术语一致（高货值仍保留人类签核记录）。";

  const summaryEn =
    status === "BLOCK"
      ? `BLOCKED: ${blockCount} hard compliance/physics failure(s) and ${warnCount} warning(s) must be fixed before dispatch.`
      : status === "WARN"
        ? `WARNING: ${warnCount} item(s) require native/compliance human sign-off.`
        : "PASSED: All physics, SNT/ESF, and trilingual checks verified.";

  const summaryRu =
    status === "BLOCK"
      ? `БЛОКИРОВКА: выявлено ${blockCount} критических нарушений и ${warnCount} предупреждений до выезда.`
      : status === "WARN"
        ? `ТРЕБУЕТ ПРОВЕРКИ: критических ошибок нет, но есть ${warnCount} пунктов для ручного контроля.`
        : "ПРОЙДЕНО: все проверки веса, СНТ/ЭСФ и терминологии подтверждены.";

  return {
    shipmentRef: req.shipmentRef,
    status,
    riskScore,
    gateRequired,
    findings,
    summaryZh,
    summaryEn,
    summaryRu,
    checkedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
  };
}
