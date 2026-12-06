import React, { useEffect, useState } from "react";
import { AMOEBA_BASELINES, CEO_HYPOTHESES, GLOSSARY_TERMS, VALUES_STORIES } from "../../lib/corridor-os/data";
import { runAmoebaSimulation } from "../../lib/corridor-os/amoeba-engine";
import { runSntComplianceAudit } from "../../lib/corridor-os/snt-compliance";
import type {
  AmoebaSimRequest,
  AmoebaSimResult,
  CorridorExceptionType,
  GlossaryTerm,
  SntAuditRequest,
  SntAuditResult,
  SupportedLang,
  ValueTag,
} from "../../lib/corridor-os/types";

interface Props {
  lang: SupportedLang;
}

type WorkbenchTab = "snt" | "glossary" | "stories" | "ceo" | "amoeba";

const PRESETS: Record<string, SntAuditRequest> = {
  clean: {
    shipmentRef: "HY2612-KHG-088",
    checkpoint: "khorgos_nur_zholy",
    hsCode: "8471300000",
    grossWeightKg: 18400,
    netWeightKg: 17100,
    invoiceValueUsd: 64000,
    sntFiled: true,
    esfSynced: true,
    taxRegime: "intl_transit",
    cargoMode: "general",
    tempSetpointC: null,
    unNumber: "",
    commodityZh: "工业交换机与服务器配件（已装车）",
    commodityRu: "Промышленные коммутаторы (погрузка завершена)",
    commodityKk: "Өнеркәсіптік коммутаторлар (тиеу аяқталды)",
    nativeReviewed: true,
  },
  kkTrap: {
    shipmentRef: "HY2612-KHG-091",
    checkpoint: "khorgos_nur_zholy",
    hsCode: "080810",
    grossWeightKg: 25200,
    netWeightKg: 23800,
    invoiceValueUsd: 29500,
    sntFiled: true,
    esfSynced: false,
    taxRegime: "kz_domestic",
    cargoMode: "reefer",
    tempSetpointC: null,
    unNumber: "",
    commodityZh: "新鲜苹果冷链装车出境",
    commodityRu: "Свежие яблоки, рефрижератор",
    commodityKk: "Жаңа піскен алма (сауат ашу)",
    nativeReviewed: false,
  },
  sntBlock: {
    shipmentRef: "HY2612-AKT-104",
    checkpoint: "aktau_kuryk_port",
    hsCode: "8507600000",
    grossWeightKg: 19000,
    netWeightKg: 20500,
    invoiceValueUsd: 112000,
    sntFiled: false,
    esfSynced: false,
    taxRegime: "intl_transit",
    cargoMode: "dg",
    tempSetpointC: null,
    unNumber: "",
    commodityZh: "储能锂电池模组",
    commodityRu: "Литиевые батарейные модули",
    commodityKk: "Литий батарея модульдері",
    nativeReviewed: false,
  },
};

function fmtUsd(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents) / 100;
  return `${sign}$${abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const LiveWorkbench: React.FC<Props> = ({ lang }) => {
  const [tab, setTab] = useState<WorkbenchTab>("snt");

  // 1. SNT / IS ESF Compliance State
  const [sntForm, setSntForm] = useState<SntAuditRequest>(PRESETS.kkTrap);
  const [sntResult, setSntResult] = useState<SntAuditResult>(() => runSntComplianceAudit(PRESETS.kkTrap));
  const [sntLoading, setSntLoading] = useState(false);
  const [sntHumanSigned, setSntHumanSigned] = useState(false);
  const [sntSource, setSntSource] = useState<"local" | "edge">("local");

  const submitSntAudit = async (payload: SntAuditRequest) => {
    setSntLoading(true);
    setSntHumanSigned(false);
    try {
      const res = await fetch("/_hpf/corridor-os/snt-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as SntAuditResult;
        setSntResult(data);
        setSntSource("edge");
      } else {
        setSntResult(runSntComplianceAudit(payload));
        setSntSource("local");
      }
    } catch {
      setSntResult(runSntComplianceAudit(payload));
      setSntSource("local");
    } finally {
      setSntLoading(false);
    }
  };

  // 2. Glossary State
  const [terms, setTerms] = useState<GlossaryTerm[]>(GLOSSARY_TERMS);
  const [termQuery, setTermQuery] = useState("");
  const [termFilter, setTermFilter] = useState<"all" | "reviewed" | "pending">("all");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("hpf_corridor_glossary_reviews_v1");
      if (saved) {
        const map = JSON.parse(saved) as Record<string, { kk?: string; nativeReviewed?: boolean }>;
        setTerms((prev) =>
          prev.map((t) => (map[t.id] ? { ...t, kk: map[t.id].kk ?? t.kk, nativeReviewed: map[t.id].nativeReviewed ?? t.nativeReviewed } : t))
        );
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  const toggleTermReview = (id: string) => {
    setTerms((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, nativeReviewed: !t.nativeReviewed } : t));
      try {
        const saveObj: Record<string, { kk: string; nativeReviewed: boolean }> = {};
        next.forEach((t) => {
          saveObj[t.id] = { kk: t.kk, nativeReviewed: t.nativeReviewed };
        });
        localStorage.setItem("hpf_corridor_glossary_reviews_v1", JSON.stringify(saveObj));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const filteredTerms = terms.filter((t) => {
    if (termFilter === "reviewed" && !t.nativeReviewed) return false;
    if (termFilter === "pending" && t.nativeReviewed) return false;
    if (!termQuery.trim()) return true;
    const q = termQuery.toLowerCase();
    return `${t.zh} ${t.en} ${t.ru} ${t.kk}`.toLowerCase().includes(q);
  });

  // 3. Values Story Wall
  const [storyLang, setStoryLang] = useState<"zh" | "ru" | "kk">("zh");
  const [valueFilter, setValueFilter] = useState<"all" | ValueTag>("all");
  const [praiseName, setPraiseName] = useState("Аскар · 霍尔果斯现场组");
  const [praiseTag, setPraiseTag] = useState<ValueTag>("reliability");
  const [praiseZh, setPraiseZh] = useState("提前发现货物超重并连夜协调换装，保住客户交期。");

  const filteredStories = valueFilter === "all" ? VALUES_STORIES : VALUES_STORIES.filter((s) => s.valueTag === valueFilter);

  // 4. CEO Hypothesis-Confirmation Cockpit
  const [hypoDecisions, setHypoDecisions] = useState<Record<string, "pending" | "approved" | "revised">>({});

  // 5. Phase 2 Read-Only Amoeba & Exception Flow
  const [amoebaReq, setAmoebaReq] = useState<AmoebaSimRequest>({
    unitId: AMOEBA_BASELINES[0].unitId,
    freightRevenueUsd: AMOEBA_BASELINES[0].defaultRevenueUsd,
    directTransportCostUsd: AMOEBA_BASELINES[0].defaultDirectCostUsd,
    customsAndPortFeeUsd: AMOEBA_BASELINES[0].defaultCustomsPortUsd,
    demurrageDays: 0,
    demurrageRatePerDayUsd: AMOEBA_BASELINES[0].defaultDemurrageRateUsd,
    sharingRatioPct: AMOEBA_BASELINES[0].defaultSharingPct,
    exceptionType: "khorgos_snt_hold",
  });
  const [amoebaRes, setAmoebaRes] = useState<AmoebaSimResult>(() =>
    runAmoebaSimulation({
      unitId: AMOEBA_BASELINES[0].unitId,
      freightRevenueUsd: AMOEBA_BASELINES[0].defaultRevenueUsd,
      directTransportCostUsd: AMOEBA_BASELINES[0].defaultDirectCostUsd,
      customsAndPortFeeUsd: AMOEBA_BASELINES[0].defaultCustomsPortUsd,
      demurrageDays: 0,
      demurrageRatePerDayUsd: AMOEBA_BASELINES[0].defaultDemurrageRateUsd,
      sharingRatioPct: AMOEBA_BASELINES[0].defaultSharingPct,
      exceptionType: "khorgos_snt_hold",
    })
  );
  const [amoebaSource, setAmoebaSource] = useState<"local" | "edge">("local");
  const [amoebaLoading, setAmoebaLoading] = useState(false);

  const runAmoebaEdge = async (req: AmoebaSimRequest) => {
    setAmoebaLoading(true);
    try {
      const res = await fetch("/_hpf/corridor-os/amoeba-sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req),
      });
      if (res.ok) {
        setAmoebaRes((await res.json()) as AmoebaSimResult);
        setAmoebaSource("edge");
      } else {
        setAmoebaRes(runAmoebaSimulation(req));
        setAmoebaSource("local");
      }
    } catch {
      setAmoebaRes(runAmoebaSimulation(req));
      setAmoebaSource("local");
    } finally {
      setAmoebaLoading(false);
    }
  };

  const selectAmoebaBaseline = (unitId: AmoebaSimRequest["unitId"]) => {
    const base = AMOEBA_BASELINES.find((u) => u.unitId === unitId) ?? AMOEBA_BASELINES[0];
    const next: AmoebaSimRequest = {
      unitId: base.unitId,
      freightRevenueUsd: base.defaultRevenueUsd,
      directTransportCostUsd: base.defaultDirectCostUsd,
      customsAndPortFeeUsd: base.defaultCustomsPortUsd,
      demurrageDays: 0,
      demurrageRatePerDayUsd: base.defaultDemurrageRateUsd,
      sharingRatioPct: base.defaultSharingPct,
      exceptionType: amoebaReq.exceptionType,
    };
    setAmoebaReq(next);
    void runAmoebaEdge(next);
  };

  const VALUE_META: Record<ValueTag, { zh: string; ru: string; kk: string; color: string }> = {
    reliability: { zh: "可信立身", ru: "Надёжность", kk: "Сенімділік", color: "#16387E" },
    compliance: { zh: "合规为本", ru: "Комплаенс", kk: "Заңдылық", color: "#D71920" },
    depth: { zh: "垂直为刃", ru: "Экспертность", kk: "Тереңдік", color: "#5b3ee4" },
    winwin: { zh: "共赢为道", ru: "Общая победа", kk: "Ортақ жеңіс", color: "#24a36a" },
  };

  const subTabs: Array<{ id: WorkbenchTab; label: string; phase: string }> = [
    { id: "snt", label: lang === "en" ? "SNT/ESF Compliance Gate" : lang === "ru" ? "Предпроверка СНТ/ЭСФ" : "SNT/ESF 合规预审门禁", phase: "Phase 1" },
    { id: "glossary", label: lang === "en" ? "Trilingual Glossary" : lang === "ru" ? "Трёхъязычный словарь" : "三语术语防错译校准库", phase: "Phase 1" },
    { id: "stories", label: lang === "en" ? "Values Story Wall" : lang === "ru" ? "Стена историй" : "价值观故事与荣誉墙", phase: "Phase 1" },
    { id: "ceo", label: lang === "en" ? "CEO Hypothesis Cockpit" : lang === "ru" ? "Гипотезы CEO" : "老板假设-确认驾驶舱", phase: "Phase 1+2" },
    { id: "amoeba", label: lang === "en" ? "Amoeba P&L & Exception" : lang === "ru" ? "Амёба и сбои" : "只读阿米巴与异常调度", phase: "Phase 2" },
  ];

  return (
    <div className="cos-stack">
      {/* Sub-navigation bar */}
      <div className="cos-card" style={{ padding: "0.85rem" }}>
        <div className="cos-tab-group">
          {subTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`cos-btn cos-btn-sm ${tab === t.id ? "cos-btn-primary" : ""}`}
            >
              <span className="cos-mono" style={{ opacity: 0.78 }}>{t.phase}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* PANEL 1: SNT / IS ESF COMPLIANCE GATE */}
      {tab === "snt" && (
        <div className="cos-card cos-stack">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
            <div>
              <div className="cos-badge"><span className="cos-dot-red" /> PHASE 1 CORE · /_hpf/corridor-os/snt-audit</div>
              <h2 className="cos-h2" style={{ marginTop: "0.45rem" }}>SNT / IS ESF / Astana-1 发前 AI 合规预审门禁</h2>
              <p className="cos-muted">结合哈国 2026 VAT 16% 规则、质量守恒与 Gemma 4 哈语防呆词典。结果直接由 Cloudflare Workers 边缘计算返回。</p>
            </div>
            <div className="cos-tab-group">
              <button type="button" className="cos-btn cos-btn-sm" onClick={() => { setSntForm(PRESETS.clean); void submitSntAudit(PRESETS.clean); }}>样本 A：合规放行</button>
              <button type="button" className="cos-btn cos-btn-sm" onClick={() => { setSntForm(PRESETS.kkTrap); void submitSntAudit(PRESETS.kkTrap); }}>样本 B：哈语错译+冷链拦截</button>
              <button type="button" className="cos-btn cos-btn-sm" onClick={() => { setSntForm(PRESETS.sntBlock); void submitSntAudit(PRESETS.sntBlock); }}>样本 C：缺SNT+物理超重</button>
            </div>
          </div>

          <div className="cos-grid-12">
            <div className="cos-col-6 cos-subcard cos-stack" style={{ gap: "0.8rem" }}>
              <div className="cos-grid-2">
                <div>
                  <label className="cos-label" htmlFor="snt-ref">运单号</label>
                  <input id="snt-ref" className="cos-input" value={sntForm.shipmentRef} onChange={(e) => setSntForm({ ...sntForm, shipmentRef: e.target.value })} />
                </div>
                <div>
                  <label className="cos-label" htmlFor="snt-cp">走廊口岸</label>
                  <select id="snt-cp" className="cos-select" value={sntForm.checkpoint} onChange={(e) => setSntForm({ ...sntForm, checkpoint: e.target.value as SntAuditRequest["checkpoint"] })}>
                    <option value="khorgos_nur_zholy">霍尔果斯 / Нұр Жолы</option>
                    <option value="dostyk_alashankou">多斯特克 / 阿拉山口</option>
                    <option value="aktau_kuryk_port">阿克套 / 库里克港</option>
                    <option value="baku_alat">巴库阿拉特港</option>
                    <option value="eu_destination">欧洲目的站</option>
                  </select>
                </div>
              </div>

              <div className="cos-grid-3">
                <div>
                  <label className="cos-label" htmlFor="snt-hs">HS 税号 (6–10位)</label>
                  <input id="snt-hs" className="cos-input cos-mono" value={sntForm.hsCode} onChange={(e) => setSntForm({ ...sntForm, hsCode: e.target.value })} />
                </div>
                <div>
                  <label className="cos-label" htmlFor="snt-gw">毛重 (kg)</label>
                  <input id="snt-gw" type="number" className="cos-input cos-mono" value={sntForm.grossWeightKg} onChange={(e) => setSntForm({ ...sntForm, grossWeightKg: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="cos-label" htmlFor="snt-nw">净重 (kg)</label>
                  <input id="snt-nw" type="number" className="cos-input cos-mono" value={sntForm.netWeightKg} onChange={(e) => setSntForm({ ...sntForm, netWeightKg: Number(e.target.value) })} />
                </div>
              </div>

              <div className="cos-grid-3">
                <div>
                  <label className="cos-label" htmlFor="snt-val">发票货值 (USD)</label>
                  <input id="snt-val" type="number" className="cos-input cos-mono" value={sntForm.invoiceValueUsd} onChange={(e) => setSntForm({ ...sntForm, invoiceValueUsd: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="cos-label" htmlFor="snt-tax">税务口径</label>
                  <select id="snt-tax" className="cos-select" value={sntForm.taxRegime} onChange={(e) => setSntForm({ ...sntForm, taxRegime: e.target.value as SntAuditRequest["taxRegime"] })}>
                    <option value="intl_transit">国际过境联运 (0% VAT)</option>
                    <option value="kz_domestic">哈国境内流转 (2026 16% VAT)</option>
                    <option value="eu_import">欧盟清关</option>
                  </select>
                </div>
                <div>
                  <label className="cos-label" htmlFor="snt-mode">货物类型</label>
                  <select id="snt-mode" className="cos-select" value={sntForm.cargoMode} onChange={(e) => setSntForm({ ...sntForm, cargoMode: e.target.value as SntAuditRequest["cargoMode"] })}>
                    <option value="general">普货</option>
                    <option value="reefer">冷链生鲜</option>
                    <option value="dg">危险品 / 锂电池</option>
                    <option value="oversized">大件超限</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="cos-label" htmlFor="snt-kk">哈语品名（可尝试输入“сауат ашу”测试拦截）</label>
                <input id="snt-kk" className="cos-input" value={sntForm.commodityKk} onChange={(e) => setSntForm({ ...sntForm, commodityKk: e.target.value })} />
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.8rem" }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <input type="checkbox" checked={sntForm.sntFiled} onChange={(e) => setSntForm({ ...sntForm, sntFiled: e.target.checked })} />
                  <span>SNT 已签发</span>
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <input type="checkbox" checked={sntForm.esfSynced} onChange={(e) => setSntForm({ ...sntForm, esfSynced: e.target.checked })} />
                  <span>IS ESF 已同步</span>
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <input type="checkbox" checked={sntForm.nativeReviewed} onChange={(e) => setSntForm({ ...sntForm, nativeReviewed: e.target.checked })} />
                  <span>俄/哈母语校对已确认</span>
                </label>
              </div>

              <button type="button" disabled={sntLoading} onClick={() => void submitSntAudit(sntForm)} className="cos-btn cos-btn-primary">
                {sntLoading ? "边缘预审计算中..." : "立即运行 Workers 合规预审 →"}
              </button>
            </div>

            <div className="cos-col-6 cos-subcard cos-stack" style={{ gap: "0.85rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <span className={`cos-pill ${sntResult.status === "PASS" ? "cos-pill-pass" : sntResult.status === "WARN" ? "cos-pill-warn" : "cos-pill-block"}`}>
                  状态：{sntResult.status} · 风险分 {sntResult.riskScore}/100
                </span>
                <span className="cos-mono cos-muted">源：{sntSource === "edge" ? "Cloudflare Workers Edge" : "Deterministic Preview"}</span>
              </div>
              <p style={{ fontWeight: 600 }}>{lang === "en" ? sntResult.summaryEn : lang === "ru" ? sntResult.summaryRu : sntResult.summaryZh}</p>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                {sntResult.findings.length === 0 ? (
                  <div className="cos-card" style={{ padding: "0.85rem", borderColor: "var(--green)" }}>
                    <strong style={{ color: "var(--green)" }}>✓ 全部物理、税务与三语术语规则校验通过</strong>
                  </div>
                ) : (
                  sntResult.findings.map((f) => (
                    <div key={f.code} className="cos-card" style={{ padding: "0.85rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.25rem" }}>
                        <span className={`cos-pill ${f.severity === "BLOCK" ? "cos-pill-block" : "cos-pill-warn"}`}>{f.severity} · {f.code}</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>{lang === "en" ? f.titleEn : lang === "ru" ? f.titleRu : f.titleZh}</div>
                      <p className="cos-muted" style={{ marginTop: "0.2rem" }}>{lang === "en" ? f.detailEn : lang === "ru" ? f.detailRu : f.detailZh}</p>
                      <div style={{ fontSize: "0.76rem", color: "#16387E", fontWeight: 600, marginTop: "0.3rem" }}>建议处置：{f.actionZh}</div>
                    </div>
                  ))
                )}
              </div>

              {sntResult.gateRequired && (
                <div className="cos-card" style={{ padding: "0.85rem", background: "var(--amber-bg)", borderColor: "rgba(186,114,25,0.35)" }}>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}>
                    <input type="checkbox" checked={sntHumanSigned} onChange={(e) => setSntHumanSigned(e.target.checked)} disabled={sntResult.status === "BLOCK"} />
                    <span>
                      {sntResult.status === "BLOCK"
                        ? "存在 BLOCK 级硬阻断，禁止人工强行放行，请先修正左侧单据参数。"
                        : "人类合规/母语专员签核确认：已人工核对警告项，允许进入下一发车环节。"}
                    </span>
                  </label>
                  {sntHumanSigned && sntResult.status !== "BLOCK" && (
                    <div style={{ marginTop: "0.4rem", color: "var(--green)", fontWeight: 700, fontSize: "0.78rem" }}>✓ 已记录专员门禁放行签核。</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PANEL 2: TRILINGUAL GLOSSARY */}
      {tab === "glossary" && (
        <div className="cos-card cos-stack">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
            <div>
              <div className="cos-badge"><span className="cos-dot-blue" /> PHASE 1 · TRILINGUAL GLOSSARY</div>
              <h2 className="cos-h2" style={{ marginTop: "0.45rem" }}>中 · 英 · 俄 · 哈物流术语校准库（防模型翻译翻车）</h2>
            </div>
            <div className="cos-tab-group">
              <input
                type="search"
                className="cos-input"
                style={{ width: 200 }}
                placeholder="搜索中/俄/哈/英术语..."
                value={termQuery}
                onChange={(e) => setTermQuery(e.target.value)}
              />
              {(["all", "reviewed", "pending"] as const).map((k) => (
                <button key={k} type="button" onClick={() => setTermFilter(k)} className={`cos-btn cos-btn-sm ${termFilter === k ? "cos-btn-primary" : ""}`}>
                  {k === "all" ? `全部 (${terms.length})` : k === "reviewed" ? "已母语核对" : "待校对"}
                </button>
              ))}
            </div>
          </div>

          <div className="cos-table-wrap">
            <table className="cos-table">
              <thead>
                <tr>
                  <th>中文</th>
                  <th>English</th>
                  <th>Русский</th>
                  <th>Қазақша (西里尔)</th>
                  <th>状态 / 校对操作</th>
                  <th>避坑备注</th>
                </tr>
              </thead>
              <tbody>
                {filteredTerms.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700 }}>{t.zh}</td>
                    <td>{t.en}</td>
                    <td>{t.ru}</td>
                    <td style={{ fontWeight: 600, color: "#16387E" }}>{t.kk}</td>
                    <td>
                      <button type="button" onClick={() => toggleTermReview(t.id)} className={`cos-pill ${t.nativeReviewed ? "cos-pill-pass" : "cos-pill-warn"}`} style={{ cursor: "pointer" }}>
                        {t.nativeReviewed ? "✓ 已母语锁定" : "⚠ 待母语校对 (点确认)"}
                      </button>
                    </td>
                    <td className="cos-muted">{lang === "en" ? t.pitfallNoteEn : lang === "ru" ? t.pitfallNoteRu : t.pitfallNoteZh}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PANEL 3: VALUES STORY WALL */}
      {tab === "stories" && (
        <div className="cos-card cos-stack">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
            <div>
              <div className="cos-badge"><span className="cos-dot-red" /> PHASE 1 · CULTURAL BROADCAST</div>
              <h2 className="cos-h2" style={{ marginTop: "0.45rem" }}>四条价值观故事库与一线表扬墙（中·俄·哈）</h2>
            </div>
            <div className="cos-tab-group">
              {(["zh", "ru", "kk"] as const).map((sl) => (
                <button key={sl} type="button" onClick={() => setStoryLang(sl)} className={`cos-btn cos-btn-sm ${storyLang === sl ? "cos-btn-primary" : ""}`}>
                  {sl === "zh" ? "中文" : sl === "ru" ? "Русский" : "Қазақша"}
                </button>
              ))}
            </div>
          </div>

          <div className="cos-tab-group">
            <button type="button" onClick={() => setValueFilter("all")} className={`cos-btn cos-btn-sm ${valueFilter === "all" ? "cos-btn-primary" : ""}`}>全部价值观</button>
            {(Object.keys(VALUE_META) as ValueTag[]).map((vk) => (
              <button key={vk} type="button" onClick={() => setValueFilter(vk)} className={`cos-btn cos-btn-sm ${valueFilter === vk ? "cos-btn-primary" : ""}`}>
                {VALUE_META[vk].zh}
              </button>
            ))}
          </div>

          <div className="cos-grid-2">
            {filteredStories.map((st) => {
              const vm = VALUE_META[st.valueTag];
              const txt = st[storyLang];
              return (
                <div key={st.id} className="cos-subcard">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.45rem" }}>
                    <span className="cos-pill" style={{ borderColor: vm.color, color: vm.color }}>{vm[storyLang]}</span>
                    <span className="cos-pill cos-pill-warn">{st.nativeReviewed ? "✓ 已校对" : "AI初译·待母语校对"}</span>
                  </div>
                  <h3 className="cos-h3">{txt.title}</h3>
                  <p className="cos-muted" style={{ marginBottom: "0.6rem" }}>{txt.body}</p>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: vm.color }}>★ {txt.recognition}</div>
                  <div className="cos-mono cos-muted" style={{ fontSize: "0.72rem", marginTop: "0.35rem" }}>{st.authorLocation} · {st.date}</div>
                </div>
              );
            })}
          </div>

          <div className="cos-subcard">
            <h3 className="cos-h3">快速生成表扬广播卡预览（老板端 → 员工 PWA）</h3>
            <div className="cos-grid-3" style={{ marginTop: "0.5rem" }}>
              <div>
                <label className="cos-label" htmlFor="pr-name">表扬对象</label>
                <input id="pr-name" className="cos-input" value={praiseName} onChange={(e) => setPraiseName(e.target.value)} />
              </div>
              <div>
                <label className="cos-label" htmlFor="pr-tag">价值观标签</label>
                <select id="pr-tag" className="cos-select" value={praiseTag} onChange={(e) => setPraiseTag(e.target.value as ValueTag)}>
                  {(Object.keys(VALUE_META) as ValueTag[]).map((k) => <option key={k} value={k}>{VALUE_META[k].zh}</option>)}
                </select>
              </div>
              <div>
                <label className="cos-label" htmlFor="pr-msg">中文事迹</label>
                <input id="pr-msg" className="cos-input" value={praiseZh} onChange={(e) => setPraiseZh(e.target.value)} />
              </div>
            </div>
            <div className="cos-card" style={{ marginTop: "0.75rem", padding: "0.9rem", borderLeft: `4px solid ${VALUE_META[praiseTag].color}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.35rem" }}>
                <strong>👏 点名表扬：{praiseName}</strong>
                <span className="cos-pill">{VALUE_META[praiseTag].zh} / {VALUE_META[praiseTag].ru} / {VALUE_META[praiseTag].kk}</span>
              </div>
              <p className="cos-muted">{praiseZh}</p>
            </div>
          </div>
        </div>
      )}

      {/* PANEL 4: CEO HYPOTHESIS-CONFIRMATION COCKPIT */}
      {tab === "ceo" && (
        <div className="cos-card cos-stack">
          <div>
            <div className="cos-badge"><span className="cos-dot-blue" /> PHASE 1+2 · CEO COCKPIT</div>
            <h2 className="cos-h2" style={{ marginTop: "0.45rem" }}>老板“假设-确认”经营驾驶舱</h2>
            <p className="cos-muted">不给老板堆 100 张报表，而是主动提交带版本号、置信度、依据与可证伪指标的经营假设卡，老板只需「确认采纳」或「驳回修订」。</p>
          </div>
          <div className="cos-grid-3">
            {CEO_HYPOTHESES.map((h) => {
              const dec = hypoDecisions[h.id] ?? "pending";
              return (
                <div key={h.id} className="cos-subcard" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.75rem" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                      <span className="cos-mono" style={{ fontWeight: 700, fontSize: "0.75rem" }}>{h.id} · {h.version}</span>
                      <span className="cos-pill cos-pill-pass">置信度 {h.confidencePct}%</span>
                    </div>
                    <div className="cos-muted" style={{ marginBottom: "0.3rem" }}>{h.domain}</div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem", marginBottom: "0.45rem" }}>
                      {lang === "en" ? h.statementEn : lang === "ru" ? h.statementRu : h.statementZh}
                    </div>
                    <p className="cos-muted" style={{ marginBottom: "0.4rem" }}>{lang === "en" ? h.evidenceEn : lang === "ru" ? h.evidenceRu : h.evidenceZh}</p>
                    <div className="cos-card" style={{ padding: "0.6rem", fontSize: "0.76rem" }}>
                      <strong>可证伪指标：</strong>{lang === "en" ? h.falsifiableMetricEn : lang === "ru" ? h.falsifiableMetricRu : h.falsifiableMetricZh}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", paddingTop: "0.5rem", borderTop: "1px solid var(--line)" }}>
                    <button
                      type="button"
                      onClick={() => setHypoDecisions((p) => ({ ...p, [h.id]: "approved" }))}
                      className={`cos-btn cos-btn-sm ${dec === "approved" ? "cos-btn-primary" : ""}`}
                    >
                      {dec === "approved" ? "✓ 已拍板采纳" : "确认采纳"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHypoDecisions((p) => ({ ...p, [h.id]: "revised" }))}
                      className={`cos-btn cos-btn-sm ${dec === "revised" ? "cos-btn-red" : ""}`}
                    >
                      {dec === "revised" ? "↺ 已退回修订" : "驳回修订"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PANEL 5: PHASE 2 READ-ONLY AMOEBA & EXCEPTION DISPATCH */}
      {tab === "amoeba" && (
        <div className="cos-card cos-stack">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
            <div>
              <div className="cos-badge"><span className="cos-dot-red" /> PHASE 2 CORE · /_hpf/corridor-os/amoeba-sim</div>
              <h2 className="cos-h2" style={{ marginTop: "0.45rem" }}>只读阿米巴单元毛利核算与异常三语自愈流</h2>
              <p className="cos-muted">严格遵守红线：BigInt 整数分精确核算；单元利润公开透明，个人工资严格保密；示范基线数据用于策略推演。</p>
            </div>
            <span className="cos-pill cos-pill-pass">🔒 个人薪资字段已强制剥离</span>
          </div>

          <div className="cos-grid-3">
            {AMOEBA_BASELINES.map((u) => (
              <button
                key={u.unitId}
                type="button"
                onClick={() => selectAmoebaBaseline(u.unitId)}
                className="cos-subcard"
                style={{
                  textAlign: "left",
                  cursor: "pointer",
                  borderColor: amoebaReq.unitId === u.unitId ? "#16387E" : "var(--line)",
                  background: amoebaReq.unitId === u.unitId ? "#ffffff" : "var(--paper)",
                }}
              >
                <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>{lang === "en" ? u.nameEn : lang === "ru" ? u.nameRu : u.nameZh}</div>
                <div className="cos-muted" style={{ marginTop: "0.25rem" }}>{u.corridorLeg}</div>
              </button>
            ))}
          </div>

          <div className="cos-grid-12">
            <div className="cos-col-5 cos-subcard cos-stack" style={{ gap: "0.75rem" }}>
              <div className="cos-grid-2">
                <div>
                  <label className="cos-label" htmlFor="am-rev">单元营收 (USD)</label>
                  <input id="am-rev" type="number" className="cos-input cos-mono" value={amoebaReq.freightRevenueUsd} onChange={(e) => setAmoebaReq({ ...amoebaReq, freightRevenueUsd: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="cos-label" htmlFor="am-cost">干线直付成本 (USD)</label>
                  <input id="am-cost" type="number" className="cos-input cos-mono" value={amoebaReq.directTransportCostUsd} onChange={(e) => setAmoebaReq({ ...amoebaReq, directTransportCostUsd: Number(e.target.value) })} />
                </div>
              </div>
              <div className="cos-grid-2">
                <div>
                  <label className="cos-label" htmlFor="am-port">口岸报关/港杂 (USD)</label>
                  <input id="am-port" type="number" className="cos-input cos-mono" value={amoebaReq.customsAndPortFeeUsd} onChange={(e) => setAmoebaReq({ ...amoebaReq, customsAndPortFeeUsd: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="cos-label" htmlFor="am-share">阿米巴分享比例 (%)</label>
                  <input id="am-share" type="number" min={5} max={40} className="cos-input cos-mono" value={amoebaReq.sharingRatioPct} onChange={(e) => setAmoebaReq({ ...amoebaReq, sharingRatioPct: Number(e.target.value) })} />
                </div>
              </div>
              <div className="cos-grid-2">
                <div>
                  <label className="cos-label" htmlFor="am-days">已发生押车天数</label>
                  <input id="am-days" type="number" min={0} max={30} className="cos-input cos-mono" value={amoebaReq.demurrageDays} onChange={(e) => setAmoebaReq({ ...amoebaReq, demurrageDays: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="cos-label" htmlFor="am-rate">押车日费率 (USD/天)</label>
                  <input id="am-rate" type="number" min={0} max={2000} className="cos-input cos-mono" value={amoebaReq.demurrageRatePerDayUsd} onChange={(e) => setAmoebaReq({ ...amoebaReq, demurrageRatePerDayUsd: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="cos-label" htmlFor="am-exc">模拟走廊突发异常流</label>
                <select id="am-exc" className="cos-select" value={amoebaReq.exceptionType} onChange={(e) => setAmoebaReq({ ...amoebaReq, exceptionType: e.target.value as CorridorExceptionType })}>
                  <option value="none">无异常（健康运转）</option>
                  <option value="khorgos_snt_hold">霍尔果斯 SNT 单货不符扣车 (+2天)</option>
                  <option value="aktau_ferry_weather">阿克套/库里克里海大风停航 (+3天)</option>
                  <option value="baku_rail_congestion">巴库-第比利斯铁路换装拥堵 (+2天)</option>
                </select>
              </div>
              <button type="button" disabled={amoebaLoading} onClick={() => void runAmoebaEdge(amoebaReq)} className="cos-btn cos-btn-primary">
                {amoebaLoading ? "Workers 核算中..." : "运行边缘阿米巴与异常流模拟 →"}
              </button>
            </div>

            <div className="cos-col-7 cos-subcard cos-stack" style={{ gap: "0.85rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
                <strong>{lang === "en" ? amoebaRes.unitNameEn : lang === "ru" ? amoebaRes.unitNameRu : amoebaRes.unitNameZh}</strong>
                <span className="cos-mono cos-muted">源：{amoebaSource === "edge" ? "Cloudflare Workers Edge" : "Local BigInt Engine"}</span>
              </div>

              <div className="cos-grid-3">
                <div className="cos-card" style={{ padding: "0.85rem" }}>
                  <div className="cos-muted">单元净毛利 (扣损耗)</div>
                  <div className="cos-mono" style={{ fontSize: "1.25rem", fontWeight: 800, color: amoebaRes.netUnitProfitCents >= 0 ? "#16387E" : "#D71920" }}>
                    {fmtUsd(amoebaRes.netUnitProfitCents)}
                  </div>
                  <div className="cos-mono cos-muted">净利率 {amoebaRes.marginPct.toFixed(1)}%</div>
                </div>
                <div className="cos-card" style={{ padding: "0.85rem" }}>
                  <div className="cos-muted">异常预计额外损耗</div>
                  <div className="cos-mono" style={{ fontSize: "1.25rem", fontWeight: 800, color: "#D71920" }}>
                    -{fmtUsd(amoebaRes.projectedExtraLossCents + amoebaRes.demurrageLossCents)}
                  </div>
                  <div className="cos-muted">直接侵蚀单元池</div>
                </div>
                <div className="cos-card" style={{ padding: "0.85rem" }}>
                  <div className="cos-muted">阿米巴团队分享池 ({amoebaRes.sharingRatioPct}%)</div>
                  <div className="cos-mono" style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--green)" }}>
                    {fmtUsd(amoebaRes.amoebaSharedPoolCents)}
                  </div>
                  <div className="cos-muted">个人薪资严格保密</div>
                </div>
              </div>

              <div className="cos-card" style={{ padding: "0.9rem" }}>
                <div style={{ fontWeight: 700, fontSize: "0.84rem", marginBottom: "0.3rem" }}>
                  ⚡ {lang === "en" ? amoebaRes.exceptionSummaryEn : lang === "ru" ? amoebaRes.exceptionSummaryRu : amoebaRes.exceptionSummaryZh}
                </div>
                <p className="cos-muted">{amoebaRes.mitigationZh}</p>
              </div>

              <div className="cos-card" style={{ padding: "0.9rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                  <strong style={{ fontSize: "0.82rem" }}>三语一线调度指令草稿</strong>
                  <span className="cos-pill cos-pill-warn">哈语待母语确认</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", fontSize: "0.78rem" }}>
                  <div><strong>ZH：</strong>{amoebaRes.dispatchDraft.zh}</div>
                  <div><strong>RU：</strong>{amoebaRes.dispatchDraft.ru}</div>
                  <div><strong>KK：</strong>{amoebaRes.dispatchDraft.kk}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
