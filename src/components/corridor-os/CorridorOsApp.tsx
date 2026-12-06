import React, { useState } from "react";
import type { SupportedLang } from "../../lib/corridor-os/types";
import { BlueprintOverview } from "./BlueprintOverview";
import { LiveWorkbench } from "./LiveWorkbench";

interface Props {
  lang: SupportedLang;
}

const COPY: Record<
  SupportedLang,
  {
    eyebrow: string;
    title: string;
    lead: string;
    tabBlueprint: string;
    tabWorkbench: string;
    pitchBtn: string;
  }
> = {
  zh: {
    eyebrow: "HPF KZ · MIDDLE CORRIDOR AI-NATIVE OS",
    title: "华鹏飞 1000x 第一性原理战略蓝图与实战工作台",
    lead: "融合全球 10 家物流与 AI 标杆同行深度复盘、八维竞品雷达、五层走廊本体架构，以及直接跑在 Cloudflare Workers 边缘的 Phase 1 合规预审与 Phase 2 阿米巴核算实战引擎。",
    tabBlueprint: "01 · 1000x 战略蓝图全景",
    tabWorkbench: "02 · Phase 1+2 实战工作台 (Workers 实时引擎)",
    pitchBtn: "进入宣讲模式 (Pitch)",
  },
  en: {
    eyebrow: "HPF KZ · MIDDLE CORRIDOR AI-NATIVE OS",
    title: "HPF 1000x First-Principles Strategic Blueprint & Live Corridor OS",
    lead: "Synthesizing 10 global freight & AI-native peers, an 8-axis competitive radar, 5-layer Corridor Ontology, and live Cloudflare Workers edge engines for SNT/ESF compliance pre-audits and BigInt Amoeba unit P&L.",
    tabBlueprint: "01 · 1000x Strategic Blueprint",
    tabWorkbench: "02 · Phase 1+2 Live Workbench",
    pitchBtn: "Pitch Mode",
  },
  ru: {
    eyebrow: "HPF KZ · MIDDLE CORRIDOR AI-NATIVE OS",
    title: "Стратегия HPF 1000x и рабочая среда Срединного коридора",
    lead: "Разбор 10 мировых платформ логистики и ИИ, 8-осевой радар, 5-уровневая архитектура и реальные edge-движки Cloudflare Workers для предаудита СНТ/ЭСФ и экономики юнитов (Амёба).",
    tabBlueprint: "01 · Стратегия 1000x",
    tabWorkbench: "02 · Среда Phase 1+2 (Workers)",
    pitchBtn: "Режим презентации",
  },
};

export const CorridorOsApp: React.FC<Props> = ({ lang }) => {
  const [activeTab, setActiveTab] = useState<"blueprint" | "workbench">("blueprint");
  const [pitchMode, setPitchMode] = useState(false);
  const t = COPY[lang];

  return (
    <article className="cos-shell">
      <div className="cos-container">
        <header className="cos-hero">
          <div className="cos-hero-bar" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <span className="cos-badge">
              <span className="cos-dot-blue" />
              <span>{t.eyebrow}</span>
            </span>
            <span className="cos-mono cos-muted">BRIGHT EDITORIAL · ZERO D1 POLLUTION</span>
          </div>
          <h1>{t.title}</h1>
          <p className="cos-lead">{t.lead}</p>
        </header>

        <div className="cos-mode-tabs">
          <div className="cos-tab-group">
            <button
              type="button"
              onClick={() => setActiveTab("blueprint")}
              className={`cos-btn ${activeTab === "blueprint" ? "cos-btn-primary" : ""}`}
            >
              {t.tabBlueprint}
            </button>
            <button
              type="button"
              onClick={() => {
                setPitchMode(false);
                setActiveTab("workbench");
              }}
              className={`cos-btn ${activeTab === "workbench" ? "cos-btn-primary" : ""}`}
            >
              {t.tabWorkbench}
            </button>
          </div>
          {activeTab === "blueprint" && (
            <button
              type="button"
              onClick={() => setPitchMode(true)}
              className="cos-btn cos-btn-red"
            >
              {t.pitchBtn}
            </button>
          )}
        </div>

        {activeTab === "blueprint" ? (
          <BlueprintOverview lang={lang} pitchMode={pitchMode} onExitPitch={() => setPitchMode(false)} />
        ) : (
          <LiveWorkbench lang={lang} />
        )}
      </div>
    </article>
  );
};
