import type { AmoebaSimRequest, AmoebaSimResult, AmoebaUnitId, CeoHypothesisCard, CorridorExceptionType } from "./types";

const ENGINE_VERSION = "corridor-amoeba/2026.12";

const UNIT_META: Record<AmoebaUnitId, { zh: string; en: string; ru: string }> = {
  khorgos_road: {
    zh: "阿米巴单元 01 · 霍尔果斯公路 TIR 专线",
    en: "Amoeba Unit 01 · Khorgos Road TIR Line",
    ru: "Юнит 01 · Автомаршрут TIR через Хоргос",
  },
  caspian_multimodal: {
    zh: "阿米巴单元 02 · 跨里海铁海多式联运",
    en: "Amoeba Unit 02 · Trans-Caspian Multimodal",
    ru: "Юнит 02 · Транскаспийский мультимодал",
  },
  eu_customs_delivery: {
    zh: "阿米巴单元 03 · 南高加索至欧洲清关交付",
    en: "Amoeba Unit 03 · South Caucasus to EU Delivery",
    ru: "Юнит 03 · Южный Кавказ — доставка и очистка в ЕС",
  },
};

function toCents(usd: unknown): bigint {
  const n = Number(usd);
  if (!Number.isFinite(n)) return 0n;
  return BigInt(Math.round(n * 100));
}

function clamp(num: number, min: number, max: number): number {
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

function buildExceptionResponse(
  exceptionType: CorridorExceptionType,
  unitNameZh: string,
  demurrageRatePerDayUsd: number
): {
  extraDays: number;
  summaryZh: string;
  summaryEn: string;
  summaryRu: string;
  mitigationZh: string;
  dispatchZh: string;
  dispatchRu: string;
  dispatchKk: string;
  hypothesis: CeoHypothesisCard;
} {
  if (exceptionType === "khorgos_snt_hold") {
    return {
      extraDays: 2,
      summaryZh: `霍尔果斯 SNT 单货不符触发口岸滞留预警（预计 +2 天，额外押车损益 -$${(2 * demurrageRatePerDayUsd).toFixed(0)}）`,
      summaryEn: `Khorgos SNT mismatch hold alert (est. +2 days, -$${(2 * demurrageRatePerDayUsd).toFixed(0)} demurrage)`,
      summaryRu: `Риск простоя на Хоргосе из-за СНТ (+2 дня, -$${(2 * demurrageRatePerDayUsd).toFixed(0)})`,
      mitigationZh: "立即由 AI 预审锁定差异编码并下发三语工单至口岸专员修正 SNT，预计可将 2 天滞留压回 4 小时内。",
      dispatchZh: "【紧急合规调度】请立即核对本车 SNT 与装箱单 HS 编码差异，修正后回传截图，避免发生额外押车费。",
      dispatchRu: "【Срочно·СНТ】Проверьте расхождение кода ТН ВЭД в СНТ и упаковочном листе, обновите СНТ до заезда на терминал.",
      dispatchKk: "【Шұғыл·ІЖЖ (SNT)】Ілеспе жүкқұжат пен орау парағындағы ТН ВЭД айырмашылығын тексеріп, түзетілген нұсқасын жіберіңіз.",
      hypothesis: {
        id: "HYP-CORRIDOR-EXC-01",
        version: "v2.4-live",
        confidencePct: 91,
        domain: unitNameZh,
        statementZh: "提前 24 小时执行 SNT-装箱单交叉预审，可避免本次霍尔果斯 2 天滞留并保住单元净毛利。",
        statementEn: "24h pre-arrival SNT vs packing-list cross-check prevents the 2-day Khorgos hold.",
        statementRu: "Предварительная сверка СНТ за 24 часа предотвращает 2-дневный простой на Хоргосе.",
        evidenceZh: "依据：按当前 $200+/天押车基线，口岸每停 1 天直接吞噬阿米巴可分配利润池。",
        evidenceEn: "Evidence: At $200+/day demurrage, every border day erodes the unit profit pool directly.",
        evidenceRu: "Факт: при ставке простоя $200+/день каждые сутки напрямую снижают прибыль юнита.",
        falsifiableMetricZh: "若口岸专员 4 小时内完成 SNT 订正，实际滞留天数 = 0。",
        falsifiableMetricEn: "Actual border hold days = 0 if corrected within 4 hours.",
        falsifiableMetricRu: "Фактический простой = 0 дн. при корректировке за 4 часа.",
        recommendedActionZh: "批准一键下发三语合规工单并冻结发车直到 SNT 绿灯",
      },
    };
  }

  if (exceptionType === "aktau_ferry_weather") {
    return {
      extraDays: 3,
      summaryZh: `阿克套/库里克里海大风停航预警（预计 +3 天等泊，额外损益 -$${(3 * demurrageRatePerDayUsd).toFixed(0)}）`,
      summaryEn: `Aktau/Kuryk Caspian wind hold alert (est. +3 days, -$${(3 * demurrageRatePerDayUsd).toFixed(0)})`,
      summaryRu: `Штормовое ожидание парома в Актау/Курыке (+3 дня, -$${(3 * demurrageRatePerDayUsd).toFixed(0)})`,
      mitigationZh: "本体模型建议：同步评估切换库里克替代船期与巴库接驳车队顺延，并主动向客户推送透明ETA。",
      dispatchZh: "【里海船期预警】阿克套海域大风停航，请车队暂缓集港至指定待命区，待库里克港下一窗口放行通知。",
      dispatchRu: "【Каспий·Погода】Из-за ветра в Актау задержка парома: держите машины в зоне ожидания до окна погрузки в Курыке.",
      dispatchKk: "【Каспий·Ауа райы】Ақтаудағы желге байланысты паром кідірді: Құрық портының келесі терезесіне дейін күту аймағында болыңыз.",
      hypothesis: {
        id: "HYP-CORRIDOR-EXC-02",
        version: "v2.4-live",
        confidencePct: 86,
        domain: unitNameZh,
        statementZh: "提前让车队在低费率堆场待命并顺延巴库接驳，可降低 40% 港口滞箱与空等损失。",
        statementEn: "Staging trucks off-port and shifting Baku relay cuts port demurrage exposure by ~40%.",
        statementRu: "Вынесение ожидания вне порта и сдвиг плеча в Баку снижают потери на 40%.",
        evidenceZh: "依据：库里克港外待命成本低于港区泊位滞留，且避免巴库侧车队提前空等。",
        evidenceEn: "Evidence: Off-port staging plus synchronized Baku dispatch avoids double waiting fees.",
        evidenceRu: "Факт: ожидание вне терминала и сдвиг авто в Баку исключают двойной простой.",
        falsifiableMetricZh: "巴库接驳车队空等小时数 ≤ 6 小时。",
        falsifiableMetricEn: "Baku relay truck idle time <= 6 hours.",
        falsifiableMetricRu: "Простой сцепки в Баку <= 6 часов.",
        recommendedActionZh: "批准自动通知巴库车队顺延 72h 并向客户发送双语简报",
      },
    };
  }

  if (exceptionType === "baku_rail_congestion") {
    return {
      extraDays: 2,
      summaryZh: `巴库-第比利斯铁路换装拥堵（预计 +2 天，额外损益 -$${(2 * demurrageRatePerDayUsd).toFixed(0)}）`,
      summaryEn: `Baku–Tbilisi rail congestion alert (est. +2 days, -$${(2 * demurrageRatePerDayUsd).toFixed(0)})`,
      summaryRu: `Затор на ж/д плече Баку–Тбилиси (+2 дня, -$${(2 * demurrageRatePerDayUsd).toFixed(0)})`,
      mitigationZh: "建议对比经土耳其卡尔斯公路分流方案与原铁路等待成本，仅当净毛利高于阈值时切换公路。",
      dispatchZh: "【南高加索分流核查】巴库站编组积压，请第比利斯协调员即刻回传公路接驳实时报价与时效。",
      dispatchRu: "【Баку–Тбилиси】Задержка ж/д состава в Баку: просим срочно дать ставку и срок по автовывозу через Тбилиси.",
      dispatchKk: "【Баку–Тбилиси】Бакудегі теміржол кідірісіне байланысты Тбилиси арқылы автотасымал бағасы мен мерзімін шұғыл жіберіңіз.",
      hypothesis: {
        id: "HYP-CORRIDOR-EXC-03",
        version: "v2.4-live",
        confidencePct: 83,
        domain: unitNameZh,
        statementZh: "对高货值急单启用第比利斯公路分流可保住交付 SLA，同时单元净利仍维持正值。",
        statementEn: "Rerouting urgent cargo via Tbilisi road preserves SLA while keeping net unit margin positive.",
        statementRu: "Автообъезд через Тбилиси для срочных грузов сохраняет SLA при положительной марже.",
        evidenceZh: "依据：对比 2 天滞留赔付风险与公路溢价差额后得出的单元最优化解。",
        evidenceEn: "Evidence: Trade-off between 2-day SLA penalty risk and road reroute delta.",
        evidenceRu: "Факт: расчёт баланса между штрафом за срыв срока и доплатой за автоплечо.",
        falsifiableMetricZh: "切换公路后整体到达欧洲时间 ≤ D18 承诺窗口。",
        falsifiableMetricEn: "Total Europe arrival <= D18 SLA window.",
        falsifiableMetricRu: "Прибытие в ЕС не позднее D18.",
        recommendedActionZh: "批准获取第比利斯车队 2 小时锁价后决定是否切换",
      },
    };
  }

  return {
    extraDays: 0,
    summaryZh: "走廊运行正常：零突发滞留异常，阿米巴单元按基准毛利健康运转。",
    summaryEn: "Corridor nominal: zero active disruption; unit margin healthy.",
    summaryRu: "Коридор в норме: внештатных задержек нет, маржа юнита стабильна.",
    mitigationZh: "继续维持“信息只录一次 + 发前 AI 合规预审”标准节拍。",
    dispatchZh: "【例行播报】本批次中间走廊各节点运行正常，请按既定窗口准时交接单证。",
    dispatchRu: "【Штатный статус】Все этапы Срединного коридора идут по графику, передавайте документы в срок.",
    dispatchKk: "【Қалыпты барыс】Орта дәліз бойынша барлық кезеңдер кестеге сай жүруде, құжаттарды уақытылы тапсырыңыз.",
    hypothesis: {
      id: "HYP-CORRIDOR-BASE",
      version: "v2.4-live",
      confidencePct: 94,
      domain: unitNameZh,
      statementZh: "维持当前阿米巴透明核算（单元账公开、个人薪资保密）可稳定推动一线主动压缩口岸空等。",
      statementEn: "Transparent unit P&L (with private individual pay) motivates frontline teams to cut idle time.",
      statementRu: "Прозрачный баланс юнита (при конфиденциальности личных окладов) снижает простои.",
      evidenceZh: "依据：将押车损益实时映射到阿米巴奖金池后，团队会在口岸前主动查错。",
      evidenceEn: "Evidence: Linking demurrage directly to the unit pool drives proactive pre-border checks.",
      evidenceRu: "Факт: привязка простоя к фонду юнита мотивирует команду проверять документы заранее.",
      falsifiableMetricZh: "连续 30 天单元平均押车天数 < 0.5 天/票。",
      falsifiableMetricEn: "30-day rolling average demurrage < 0.5 days/shipment.",
      falsifiableMetricRu: "Средний простой за 30 дней < 0,5 дня на отправку.",
      recommendedActionZh: "保持当前配置并每周在员工端荣誉墙表扬零滞留小组",
    },
  };
}

export function runAmoebaSimulation(raw: Partial<AmoebaSimRequest>): AmoebaSimResult {
  const unitId: AmoebaUnitId = raw.unitId && UNIT_META[raw.unitId] ? raw.unitId : "khorgos_road";
  const unitMeta = UNIT_META[unitId];

  const revenueCents = toCents(clamp(Number(raw.freightRevenueUsd ?? 0), 0, 10_000_000));
  const directCostCents = toCents(clamp(Number(raw.directTransportCostUsd ?? 0), 0, 10_000_000));
  const customsPortCents = toCents(clamp(Number(raw.customsAndPortFeeUsd ?? 0), 0, 10_000_000));
  const demurrageDays = clamp(Number(raw.demurrageDays ?? 0), 0, 60);
  const demurrageRate = clamp(Number(raw.demurrageRatePerDayUsd ?? 200), 0, 5000);
  const demurrageLossCents = BigInt(Math.round(demurrageDays * demurrageRate * 100));
  const sharingRatioPct = Math.round(clamp(Number(raw.sharingRatioPct ?? 18), 5, 40));
  const exceptionType: CorridorExceptionType = raw.exceptionType ?? "none";

  const exc = buildExceptionResponse(exceptionType, unitMeta.zh, demurrageRate);
  const projectedExtraLossCents = BigInt(Math.round(exc.extraDays * demurrageRate * 100));

  // BigInt exact arithmetic — zero floating point rounding errors in P&L
  const netUnitProfitCents =
    revenueCents - directCostCents - customsPortCents - demurrageLossCents - projectedExtraLossCents;

  const amoebaSharedPoolCents =
    netUnitProfitCents > 0n
      ? (netUnitProfitCents * BigInt(sharingRatioPct)) / 100n
      : 0n;

  const marginPct =
    revenueCents > 0n
      ? Number((netUnitProfitCents * 10000n) / revenueCents) / 100
      : 0;

  return {
    unitId,
    unitNameZh: unitMeta.zh,
    unitNameEn: unitMeta.en,
    unitNameRu: unitMeta.ru,
    revenueCents: Number(revenueCents),
    directCostCents: Number(directCostCents),
    customsPortCents: Number(customsPortCents),
    demurrageLossCents: Number(demurrageLossCents),
    projectedExtraLossCents: Number(projectedExtraLossCents),
    netUnitProfitCents: Number(netUnitProfitCents),
    marginPct,
    sharingRatioPct,
    amoebaSharedPoolCents: Number(amoebaSharedPoolCents),
    salaryPrivacyEnforced: true,
    exceptionSummaryZh: exc.summaryZh,
    exceptionSummaryEn: exc.summaryEn,
    exceptionSummaryRu: exc.summaryRu,
    mitigationZh: exc.mitigationZh,
    dispatchDraft: {
      zh: exc.dispatchZh,
      ru: exc.dispatchRu,
      kk: exc.dispatchKk,
      nativeReviewRequired: true,
    },
    generatedHypothesis: exc.hypothesis,
    engineVersion: ENGINE_VERSION,
  };
}
