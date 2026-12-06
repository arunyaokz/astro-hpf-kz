import React, { useEffect, useState } from "react";
import {
  ARCH_LAYERS,
  CORRIDOR_WAYPOINTS,
  FLOW_SCENARIOS,
  GUARDRAILS_DATA,
  IDIOT_DATA,
  MUSK_STEPS,
  PEERS_DATA,
  RADAR_AXES,
  RADAR_SERIES,
  ROADMAP_PHASES,
} from "../../lib/corridor-os/blueprint-data";
import type { SupportedLang } from "../../lib/corridor-os/types";

interface Props {
  lang: SupportedLang;
  pitchMode: boolean;
  onExitPitch: () => void;
}

const CHAPTERS = [
  { id: "bp-1", num: "01", zh: "第一性原理与 1000x", en: "First Principles & 1000x", ru: "Первые принципы и 1000x" },
  { id: "bp-2", num: "02", zh: "全球 10 家同行解构", en: "10 Global Peers", ru: "10 мировых аналогов" },
  { id: "bp-3", num: "03", zh: "8 维雷达与对比矩阵", en: "8-Axis Radar & Matrix", ru: "Радар 8 осей и матрица" },
  { id: "bp-4", num: "04", zh: "7 条行业踩坑红线", en: "7 Fatal Guardrails", ru: "7 красных линий" },
  { id: "bp-5", num: "05", zh: "五层架构与流模拟", en: "5-Layer Architecture", ru: "5-уровневая архитектура" },
  { id: "bp-6", num: "06", zh: "中间走廊轨迹与沙盒", en: "Corridor & Leverage", ru: "Коридор и рычаг" },
  { id: "bp-7", num: "07", zh: "四阶段演进路线图", en: "4-Phase Roadmap", ru: "Дорожная карта" },
];

export const BlueprintOverview: React.FC<Props> = ({ lang, pitchMode, onExitPitch }) => {
  const [activeChapter, setActiveChapter] = useState(0);
  const [idiotMode, setIdiotMode] = useState<"legacy" | "hpf">("legacy");
  const [muskIdx, setMuskIdx] = useState(0);
  const [camp, setCamp] = useState<"all" | "us" | "fail" | "local" | "ai">("all");
  const [peerId, setPeerId] = useState("flexport");
  const [radarIds, setRadarIds] = useState<string[]>(RADAR_SERIES.filter((s) => s.defaultOn).map((s) => s.id));
  const [matrixMode, setMatrixMode] = useState<"score" | "text">("score");
  const [flippedGuards, setFlippedGuards] = useState<Record<string, boolean>>({});
  const [archNodeId, setArchNodeId] = useState("corridor_ontology");
  const [flowKey, setFlowKey] = useState("none");
  const [wpIdx, setWpIdx] = useState(1);
  const [phaseIdx, setPhaseIdx] = useState(1);

  const [headcount, setHeadcount] = useState(30);
  const [docAuto, setDocAuto] = useState(85);
  const [langAuto, setLangAuto] = useState(75);
  const [amoebaMult, setAmoebaMult] = useState(2.2);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.classList.toggle("cos-pitch-mode", pitchMode);
    return () => {
      document.body.classList.remove("cos-pitch-mode");
    };
  }, [pitchMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (pitchMode) {
        if (e.key === "ArrowRight") setActiveChapter((prev) => (prev + 1) % CHAPTERS.length);
        else if (e.key === "ArrowLeft") setActiveChapter((prev) => (prev - 1 + CHAPTERS.length) % CHAPTERS.length);
        else if (e.key === "Escape") onExitPitch();
        else if (e.key >= "1" && e.key <= "7") setActiveChapter(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pitchMode, onExitPitch]);

  const filteredPeers = camp === "all" ? PEERS_DATA : PEERS_DATA.filter((p) => p.camp === camp);
  const selectedPeer = filteredPeers.find((p) => p.id === peerId) ?? filteredPeers[0] ?? PEERS_DATA[0];
  const activeRadar = RADAR_SERIES.filter((s) => radarIds.includes(s.id));

  const toggleRadar = (id: string) => {
    setRadarIds((prev) => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      return [...prev, id];
    });
  };

  const docFactor = 1 / Math.max(0.08, 1 - docAuto * 0.0082);
  const langFactor = 1 / Math.max(0.12, 1 - langAuto * 0.0078);
  const rawMult = Math.min(250, docFactor * langFactor * amoebaMult);
  const equivStaff = Math.round(headcount * rawMult);
  const delayCut = Math.min(92, Math.round(docAuto * 0.6 + langAuto * 0.32));

  const findArchNode = () => {
    for (const layer of ARCH_LAYERS) {
      const hit = layer.nodes.find((n) => n.id === archNodeId);
      if (hit) return { layer, node: hit };
    }
    return { layer: ARCH_LAYERS[0], node: ARCH_LAYERS[0].nodes[0] };
  };
  const currentArch = findArchNode();
  const currentFlow = FLOW_SCENARIOS[flowKey] ?? null;

  const showSection = (idx: number) => !pitchMode || activeChapter === idx;
  const scrollToChapter = (idx: number, id: string) => {
    setActiveChapter(idx);
    if (!pitchMode) {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // SVG Radar geometry
  const cx = 200;
  const cy = 180;
  const maxR = 115;
  const axisCount = RADAR_AXES.length;

  return (
    <div className="cos-layout">
      {/* Sticky Chapter Sidebar */}
      <aside className="cos-sidebar" aria-label="Blueprint navigation">
        <div className="cos-badge" style={{ width: "100%", justifyContent: "space-between" }}>
          <span>{lang === "en" ? "CHAPTERS" : lang === "ru" ? "РАЗДЕЛЫ" : "战略目录"}</span>
          <span className="cos-mono">01–07</span>
        </div>
        <div className="cos-nav-list">
          {CHAPTERS.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => scrollToChapter(idx, ch.id)}
              className={`cos-nav-btn ${activeChapter === idx ? "is-active" : ""}`}
            >
              <span className="cos-mono">{ch.num}</span>
              <span>{lang === "en" ? ch.en : lang === "ru" ? ch.ru : ch.zh}</span>
            </button>
          ))}
        </div>
      </aside>

      <div className="cos-stack">
        {/* CHAPTER 1 */}
        {showSection(0) && (
          <section id="bp-1" className="cos-card cos-stack">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
              <span className="cos-badge"><span className="cos-dot-red" /> 01 / 07 · FIRST PRINCIPLES &amp; 1000x</span>
              <span className="cos-mono cos-muted">10× ONTOLOGY × 10× AGENT × 10× AMOEBA</span>
            </div>
            <h2 className="cos-h2">为什么传统软件拼不出 1000x：三层复合乘法公式</h2>
            <p className="cos-muted">
              注：10 × 10 × 10 = 1000x 为第一性原理复合杠杆框架（非简单人力线性扩张）。全球没有任何现有 ERP 能同时解决五国换轨合规与中俄哈三语无墙协同。
            </p>
            <div className="cos-grid-3">
              <div className="cos-subcard">
                <div className="cos-mono" style={{ color: "#16387E", fontWeight: 700, fontSize: "0.82rem" }}>10× 单一本体与零重录</div>
                <p style={{ fontWeight: 700, margin: "0.3rem 0" }}>信息只进一次，全链路穿透</p>
                <p className="cos-muted">走廊本体只读映射业务交易库，一次建档同步生成 SNT、ESF 与 Astana-1 预审视图，彻底消灭跨 5 个表重复敲单。</p>
              </div>
              <div className="cos-subcard">
                <div className="cos-mono" style={{ color: "#5b3ee4", fontWeight: 700, fontSize: "0.82rem" }}>10× 三语智能体自主执行</div>
                <p style={{ fontWeight: 700, margin: "0.3rem 0" }}>AI 当调度同事，而非填表工具</p>
                <p className="cos-muted">预检口岸差错、测算异常损益、草拟三语一线指令；高风险合规与哈语术语强制经人类门禁。</p>
              </div>
              <div className="cos-subcard">
                <div className="cos-mono" style={{ color: "#D71920", fontWeight: 700, fontSize: "0.82rem" }}>10× 无语言墙阿米巴自驱动</div>
                <p style={{ fontWeight: 700, margin: "0.3rem 0" }}>65% 稳底薪 + 透明单元分享池</p>
                <p className="cos-muted">单元毛利实时扣除押车损益并公开（个人薪资严格保密），30 名特种兵协同爆发指数级人效。</p>
              </div>
            </div>

            <div className="cos-grid-12">
              <div className="cos-col-5 cos-subcard">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  <h3 className="cos-h3" style={{ margin: 0 }}>物流“愚蠢指数”拆解</h3>
                  <div className="cos-tab-group">
                    <button type="button" onClick={() => setIdiotMode("legacy")} className={`cos-btn cos-btn-sm ${idiotMode === "legacy" ? "cos-btn-primary" : ""}`}>传统货代</button>
                    <button type="button" onClick={() => setIdiotMode("hpf")} className={`cos-btn cos-btn-sm ${idiotMode === "hpf" ? "cos-btn-primary" : ""}`}>HPF 1000x</button>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                  {IDIOT_DATA[idiotMode].items.map((it) => (
                    <div key={it.label}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: "0.2rem" }}>
                        <span style={{ fontWeight: 600 }}>{it.label}</span>
                        <span className="cos-mono" style={{ fontWeight: 700 }}>{it.pct}%</span>
                      </div>
                      <div className="cos-bar-track">
                        <div className="cos-bar-fill" style={{ width: `${it.pct}%`, background: it.color }} />
                      </div>
                      <div className="cos-muted" style={{ fontSize: "0.72rem", marginTop: "0.15rem" }}>{it.note}</div>
                    </div>
                  ))}
                </div>
                <p className="cos-muted" style={{ marginTop: "0.85rem", borderTop: "1px solid var(--line)", paddingTop: "0.65rem" }}>
                  <strong>结论：</strong>{IDIOT_DATA[idiotMode].summary}
                </p>
              </div>

              <div className="cos-col-7 cos-subcard">
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  <h3 className="cos-h3" style={{ margin: 0 }}>马斯克五步工作法 · 落刀控制台</h3>
                  <span className="cos-muted">严格 1→5，严禁倒序自动化</span>
                </div>
                <div className="cos-grid-5" style={{ marginBottom: "0.85rem" }}>
                  {MUSK_STEPS.map((st, idx) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setMuskIdx(idx)}
                      className={`cos-btn cos-btn-sm ${muskIdx === idx ? "cos-btn-primary" : ""}`}
                      style={{ flexDirection: "column", gap: "0.15rem", padding: "0.45rem" }}
                    >
                      <span className="cos-mono">{st.id}</span>
                      <span>{st.short}</span>
                    </button>
                  ))}
                </div>
                {(() => {
                  const cur = MUSK_STEPS[muskIdx];
                  return (
                    <div className="cos-card" style={{ padding: "1rem" }}>
                      <div style={{ fontWeight: 700, marginBottom: "0.65rem" }}>{cur.title}</div>
                      <div className="cos-grid-3">
                        <div className="cos-subcard">
                          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#16387E", marginBottom: "0.25rem" }}>第一性法则</div>
                          <p className="cos-muted">{cur.rule}</p>
                        </div>
                        <div className="cos-subcard">
                          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#D71920", marginBottom: "0.25rem" }}>同行反面教材</div>
                          <p className="cos-muted">{cur.peerMistake}</p>
                        </div>
                        <div className="cos-subcard">
                          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--green)", marginBottom: "0.25rem" }}>HPF 落刀动作</div>
                          <p className="cos-muted">{cur.hpfAction}</p>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </section>
        )}

        {/* CHAPTER 2 */}
        {showSection(1) && (
          <section id="bp-2" className="cos-card cos-stack">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
              <div>
                <div className="cos-badge"><span className="cos-dot-blue" /> 02 / 07 · GLOBAL BENCHMARK</div>
                <h2 className="cos-h2" style={{ marginTop: "0.5rem" }}>全球 10 家同行深度解构</h2>
              </div>
              <div className="cos-tab-group">
                {([
                  ["all", "全部 (10)"],
                  ["us", "欧美巨头 (3)"],
                  ["fail", "破产警示 (2)"],
                  ["local", "中哈本土 (3)"],
                  ["ai", "AI/本体 (2)"],
                ] as const).map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setCamp(k)} className={`cos-btn cos-btn-sm ${camp === k ? "cos-btn-primary" : ""}`}>{label}</button>
                ))}
              </div>
            </div>

            <div className="cos-grid-12">
              <div className="cos-col-7 cos-grid-2">
                {filteredPeers.map((p) => {
                  const isSel = selectedPeer.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPeerId(p.id)}
                      className="cos-subcard"
                      style={{
                        textAlign: "left",
                        cursor: "pointer",
                        borderColor: isSel ? "#16387E" : "var(--line)",
                        boxShadow: isSel ? "0 0 0 2px rgba(22,56,126,0.2)" : "none",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem", marginBottom: "0.35rem" }}>
                        <span className={`cos-pill ${p.camp === "fail" ? "cos-pill-block" : p.camp === "ai" ? "cos-pill-pass" : ""}`}>{p.tag}</span>
                        <span className="cos-muted" style={{ fontSize: "0.72rem" }}>{p.campLabel}</span>
                      </div>
                      <div style={{ fontWeight: 700, marginBottom: "0.25rem" }}>{p.name}</div>
                      <div className="cos-muted">{p.metrics}</div>
                    </button>
                  );
                })}
              </div>
              <div className="cos-col-5 cos-subcard">
                <div className="cos-mono cos-muted">{selectedPeer.campLabel} · {selectedPeer.tag}</div>
                <h3 className="cos-h2" style={{ marginTop: "0.25rem" }}>{selectedPeer.name}</h3>
                <div className="cos-mono" style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: "0.5rem", padding: "0.55rem 0.7rem", fontSize: "0.76rem", marginBottom: "0.9rem" }}>
                  {selectedPeer.metrics}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", fontSize: "0.83rem" }}>
                  <div>
                    <div style={{ fontWeight: 700, color: "#16387E", marginBottom: "0.2rem" }}>◆ 设计精髓与强项</div>
                    <p className="cos-muted">{selectedPeer.essence}</p>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: "#D71920", marginBottom: "0.2rem" }}>▲ 踩坑历史与死穴</div>
                    <p className="cos-muted">{selectedPeer.pitfalls}</p>
                  </div>
                  <div style={{ borderTop: "1px solid var(--line)", paddingTop: "0.65rem" }}>
                    <div style={{ fontWeight: 700, color: "var(--green)", marginBottom: "0.2rem" }}>★ HPF KZ 借鉴与超越</div>
                    <p>{selectedPeer.takeaway}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* CHAPTER 3 */}
        {showSection(2) && (
          <section id="bp-3" className="cos-card cos-stack">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
              <div>
                <div className="cos-badge"><span className="cos-dot-red" /> 03 / 07 · RADAR &amp; MATRIX</div>
                <h2 className="cos-h2" style={{ marginTop: "0.5rem" }}>8 维战略能力雷达与竞品矩阵</h2>
              </div>
              <div className="cos-tab-group">
                <button type="button" onClick={() => setMatrixMode("score")} className={`cos-btn cos-btn-sm ${matrixMode === "score" ? "cos-btn-primary" : ""}`}>评分视图 (0–10)</button>
                <button type="button" onClick={() => setMatrixMode("text")} className={`cos-btn cos-btn-sm ${matrixMode === "text" ? "cos-btn-primary" : ""}`}>定性差异视图</button>
              </div>
            </div>

            <div className="cos-grid-12">
              <div className="cos-col-5 cos-subcard">
                <div className="cos-tab-group" style={{ marginBottom: "0.75rem" }}>
                  {RADAR_SERIES.map((s) => {
                    const on = radarIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleRadar(s.id)}
                        className="cos-btn cos-btn-sm"
                        style={{
                          opacity: on ? 1 : 0.45,
                          borderColor: on ? s.color : "var(--line)",
                        }}
                      >
                        <span style={{ width: 8, height: 8, borderRadius: 99, background: s.color, display: "inline-block" }} />
                        <span>{s.name}</span>
                      </button>
                    );
                  })}
                </div>
                <svg viewBox="0 0 400 360" style={{ width: "100%", maxWidth: 390, marginInline: "auto", overflow: "visible" }} role="img" aria-label="8-axis capability radar">
                  {[0.25, 0.5, 0.75, 1].map((rp, idx) => {
                    const r = maxR * rp;
                    const pts = RADAR_AXES.map((_, i) => {
                      const a = (Math.PI * 2 * i) / axisCount - Math.PI / 2;
                      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
                    }).join(" ");
                    return <polygon key={rp} points={pts} fill="none" stroke="#c8c2dc" strokeWidth="1" strokeDasharray={idx === 3 ? undefined : "3 3"} />;
                  })}
                  {RADAR_AXES.map((ax, i) => {
                    const a = (Math.PI * 2 * i) / axisCount - Math.PI / 2;
                    const x2 = cx + maxR * Math.cos(a);
                    const y2 = cy + maxR * Math.sin(a);
                    const lx = cx + (maxR + 22) * Math.cos(a);
                    const ly = cy + (maxR + 16) * Math.sin(a);
                    const anchor = Math.abs(Math.cos(a)) < 0.2 ? "middle" : Math.cos(a) > 0 ? "start" : "end";
                    return (
                      <g key={ax}>
                        <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#d5d0e6" strokeWidth="1" />
                        <text x={lx} y={ly + 4} textAnchor={anchor} fill="#18122f" fontSize="11" fontWeight="600">{ax}</text>
                      </g>
                    );
                  })}
                  {activeRadar.map((s) => {
                    const pts = s.scores
                      .map((val, i) => {
                        const r = (val / 10) * maxR;
                        const a = (Math.PI * 2 * i) / axisCount - Math.PI / 2;
                        return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
                      })
                      .join(" ");
                    const isHpf = s.id === "hpf";
                    return (
                      <polygon
                        key={s.id}
                        points={pts}
                        fill={s.color}
                        fillOpacity={isHpf ? 0.16 : 0.07}
                        stroke={s.color}
                        strokeWidth={isHpf ? 2.5 : 1.75}
                      />
                    );
                  })}
                </svg>
              </div>

              <div className="cos-col-7 cos-subcard cos-table-wrap">
                <table className="cos-table">
                  <thead>
                    <tr>
                      <th>能力维度</th>
                      {activeRadar.map((s) => (
                        <th key={s.id}>
                          <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 99, background: s.color, marginRight: 5 }} />
                          {s.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {RADAR_AXES.map((ax, rowIdx) => (
                      <tr key={ax}>
                        <td style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{ax}</td>
                        {activeRadar.map((s) => (
                          <td key={s.id}>
                            {matrixMode === "score" ? (
                              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                                <span className="cos-mono" style={{ fontWeight: 700, minWidth: 26 }}>{s.scores[rowIdx].toFixed(1)}</span>
                                <div className="cos-bar-track" style={{ width: 56 }}>
                                  <div className="cos-bar-fill" style={{ width: `${s.scores[rowIdx] * 10}%`, background: s.color }} />
                                </div>
                              </div>
                            ) : (
                              <span className="cos-muted">{s.notes[rowIdx]}</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* CHAPTER 4 */}
        {showSection(3) && (
          <section id="bp-4" className="cos-card cos-stack">
            <div>
              <div className="cos-badge"><span className="cos-dot-red" /> 04 / 07 · GUARDRAILS</div>
              <h2 className="cos-h2" style={{ marginTop: "0.5rem" }}>行业百亿美元踩坑红线库（点击翻转查看 HPF 铁律）</h2>
            </div>
            <div className="cos-grid-3">
              {GUARDRAILS_DATA.map((g) => {
                const flipped = !!flippedGuards[g.num];
                return (
                  <button
                    key={g.num}
                    type="button"
                    onClick={() => setFlippedGuards((prev) => ({ ...prev, [g.num]: !prev[g.num] }))}
                    className="cos-subcard"
                    style={{ textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.75rem" }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                        <span className={`cos-pill ${flipped ? "cos-pill-pass" : "cos-pill-block"}`}>
                          红线 {g.num} · {flipped ? "HPF 工程铁律" : "行业尸检"}
                        </span>
                        <span className="cos-muted">点击切换 ⇄</span>
                      </div>
                      <h3 className="cos-h3">{g.title}</h3>
                      <p className="cos-muted" style={{ marginTop: "0.35rem" }}>{flipped ? g.hpfRule : g.peerCase}</p>
                    </div>
                    <div style={{ fontSize: "0.76rem", fontWeight: 700, color: flipped ? "var(--green)" : "#16387E" }}>
                      {flipped ? "✓ 已内嵌至 Corridor OS 引擎" : "→ 点击查看 HPF 解决方案"}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* CHAPTER 5 */}
        {showSection(4) && (
          <section id="bp-5" className="cos-card cos-stack">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
              <div>
                <div className="cos-badge"><span className="cos-dot-blue" /> 05 / 07 · 5-LAYER ARCHITECTURE</div>
                <h2 className="cos-h2" style={{ marginTop: "0.5rem" }}>HPF KZ 五层 AI 原生架构与实时业务流模拟</h2>
              </div>
              <div className="cos-tab-group">
                {[
                  ["none", "全景静态"],
                  ["cargo", "模拟 A：零扣关合规流"],
                  ["org", "模拟 B：老板中文→三语阿米巴"],
                  ["exception", "模拟 C：口岸异常自愈流"],
                ].map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setFlowKey(k)} className={`cos-btn cos-btn-sm ${flowKey === k ? "cos-btn-primary" : ""}`}>{label}</button>
                ))}
              </div>
            </div>

            {currentFlow && (
              <div className="cos-subcard" style={{ borderColor: "#16387E", background: "#eef2ff", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
                <span style={{ fontSize: "0.84rem", fontWeight: 600 }}>{currentFlow.text}</span>
                <button type="button" onClick={() => setFlowKey("none")} className="cos-btn cos-btn-sm">重置</button>
              </div>
            )}

            <div className="cos-grid-12">
              <div className="cos-col-8 cos-stack" style={{ gap: "0.75rem" }}>
                {ARCH_LAYERS.map((layer) => (
                  <div key={layer.level} className="cos-subcard">
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.6rem" }}>
                      <span className="cos-mono" style={{ background: "#16387E", color: "#fff", fontSize: "0.72rem", fontWeight: 700, padding: "0.15rem 0.5rem", borderRadius: "0.35rem" }}>{layer.level}</span>
                      <strong style={{ fontSize: "0.84rem" }}>{layer.name}</strong>
                    </div>
                    <div className={layer.nodes.length === 1 ? "" : layer.nodes.length === 2 ? "cos-grid-2" : "cos-grid-3"}>
                      {layer.nodes.map((node) => {
                        const isRed = currentFlow?.redIds.includes(node.id);
                        const isActive = currentFlow?.activeIds.includes(node.id);
                        const isDim = currentFlow && !isRed && !isActive;
                        return (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => setArchNodeId(node.id)}
                            className={`cos-card ${isRed ? "cos-arch-red" : isActive ? "cos-arch-active" : ""} ${isDim ? "cos-arch-dim" : ""}`}
                            style={{
                              padding: "0.85rem",
                              textAlign: "left",
                              cursor: "pointer",
                              borderColor: archNodeId === node.id ? "#16387E" : "var(--line)",
                            }}
                          >
                            <div className="cos-pill" style={{ marginBottom: "0.35rem" }}>{node.badge}</div>
                            <div style={{ fontWeight: 700, fontSize: "0.85rem", marginBottom: "0.2rem" }}>{node.title}</div>
                            <div className="cos-muted" style={{ fontSize: "0.76rem" }}>{node.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="cos-col-4 cos-subcard">
                <div className="cos-mono cos-muted">{currentArch.layer.level} · {currentArch.node.badge}</div>
                <h3 className="cos-h2" style={{ fontSize: "1.1rem", marginTop: "0.25rem", marginBottom: "0.8rem" }}>{currentArch.node.title}</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", fontSize: "0.82rem" }}>
                  <div>
                    <div style={{ fontWeight: 700, color: "var(--green)" }}>● 既有真实资产</div>
                    <p className="cos-muted">{currentArch.node.realAsset}</p>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: "#16387E" }}>▲ 1000x 战略升级</div>
                    <p className="cos-muted">{currentArch.node.upgrade}</p>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700 }}>⚙ 技术栈与协议</div>
                    <div className="cos-mono" style={{ background: "#fff", border: "1px solid var(--line)", padding: "0.35rem 0.5rem", borderRadius: "0.4rem", marginTop: "0.2rem", fontSize: "0.74rem" }}>{currentArch.node.stack}</div>
                  </div>
                  <div style={{ borderTop: "1px solid var(--line)", paddingTop: "0.65rem" }}>
                    <div style={{ fontWeight: 700, color: "#D71920" }}>■ 架构硬边界</div>
                    <p className="cos-muted">{currentArch.node.boundary}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* CHAPTER 6 */}
        {showSection(5) && (
          <section id="bp-6" className="cos-card cos-stack">
            <div>
              <div className="cos-badge"><span className="cos-dot-red" /> 06 / 07 · CORRIDOR &amp; SANDBOX</div>
              <h2 className="cos-h2" style={{ marginTop: "0.5rem" }}>跨里海走廊任务轨迹与 1000x 杠杆推演</h2>
              <p className="cos-muted">路线天数与公里数为战略示意基准（以各票实际确认路由为准）；沙盒公式展示消除重复录入与语言衰减后的非线性人效杠杆。</p>
            </div>

            <div className="cos-grid-6">
              {CORRIDOR_WAYPOINTS.map((w, idx) => (
                <button
                  key={w.code}
                  type="button"
                  onClick={() => setWpIdx(idx)}
                  className="cos-subcard"
                  style={{
                    textAlign: "left",
                    cursor: "pointer",
                    borderColor: wpIdx === idx ? "#16387E" : "var(--line)",
                    background: wpIdx === idx ? "#ffffff" : "var(--paper)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="cos-mono" style={{ fontWeight: 700, fontSize: "0.74rem" }}>{w.code}</span>
                    <span className={idx === 1 || idx === 2 ? "cos-dot-red" : "cos-dot-blue"} />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "0.82rem", marginTop: "0.25rem" }}>{w.name}</div>
                  <div className="cos-mono cos-muted" style={{ fontSize: "0.72rem" }}>{w.day}</div>
                </button>
              ))}
            </div>

            {(() => {
              const cur = CORRIDOR_WAYPOINTS[wpIdx];
              return (
                <div className="cos-subcard">
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.7rem" }}>
                    <div>
                      <span className="cos-mono" style={{ color: "#D71920", fontWeight: 700 }}>{cur.day}</span>
                      <strong style={{ marginLeft: "0.6rem" }}>{cur.name}</strong>
                    </div>
                    <span className="cos-pill cos-pill-pass">{cur.gain}</span>
                  </div>
                  <div className="cos-grid-3">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.8rem" }}>物理与合规特征</div>
                      <p className="cos-muted">{cur.physics}</p>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.8rem", color: "#D71920" }}>同行痛点</div>
                      <p className="cos-muted">{cur.peerPain}</p>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.8rem", color: "#16387E" }}>HPF AI-Native 破局</div>
                      <p className="cos-muted">{cur.hpfBreakthrough}</p>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="cos-grid-12">
              <div className="cos-col-6 cos-subcard" style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                <h3 className="cos-h3">1000x 组织人效杠杆沙盒</h3>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }}>
                    <label htmlFor="bp-hc">本土核心团队人数</label>
                    <strong className="cos-mono">{headcount} 人</strong>
                  </div>
                  <input id="bp-hc" type="range" min={10} max={100} value={headcount} onChange={(e) => setHeadcount(Number(e.target.value))} style={{ width: "100%" }} />
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }}>
                    <label htmlFor="bp-da">单证/SNT/ESF AI 预审覆盖率</label>
                    <strong className="cos-mono">{docAuto}%</strong>
                  </div>
                  <input id="bp-da" type="range" min={20} max={98} value={docAuto} onChange={(e) => setDocAuto(Number(e.target.value))} style={{ width: "100%" }} />
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }}>
                    <label htmlFor="bp-la">三语智能体协同与异常自愈率</label>
                    <strong className="cos-mono">{langAuto}%</strong>
                  </div>
                  <input id="bp-la" type="range" min={20} max={95} value={langAuto} onChange={(e) => setLangAuto(Number(e.target.value))} style={{ width: "100%" }} />
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }}>
                    <label htmlFor="bp-am">阿米巴利润透明激励乘数</label>
                    <strong className="cos-mono">{amoebaMult.toFixed(1)}×</strong>
                  </div>
                  <input id="bp-am" type="range" min={10} max={30} value={Math.round(amoebaMult * 10)} onChange={(e) => setAmoebaMult(Number(e.target.value) / 10)} style={{ width: "100%" }} />
                </div>
              </div>

              <div className="cos-col-6 cos-subcard" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.9rem" }}>
                <div className="cos-grid-3">
                  <div className="cos-card" style={{ padding: "0.8rem" }}>
                    <div className="cos-muted">等效传统人力</div>
                    <div className="cos-mono" style={{ fontSize: "1.3rem", fontWeight: 800, color: "#16387E", marginTop: "0.2rem" }}>{equivStaff.toLocaleString()} 人</div>
                  </div>
                  <div className="cos-card" style={{ padding: "0.8rem" }}>
                    <div className="cos-muted">单人吞吐倍率</div>
                    <div className="cos-mono" style={{ fontSize: "1.3rem", fontWeight: 800, color: "#D71920", marginTop: "0.2rem" }}>{rawMult.toFixed(1)}×</div>
                  </div>
                  <div className="cos-card" style={{ padding: "0.8rem" }}>
                    <div className="cos-muted">口岸滞留缩减</div>
                    <div className="cos-mono" style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--green)", marginTop: "0.2rem" }}>-{delayCut}%</div>
                  </div>
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "0.3rem" }}>
                    <span style={{ fontWeight: 700 }}>HPF AI-Native 等效吞吐能力</span>
                    <span className="cos-mono" style={{ fontWeight: 700 }}>{rawMult.toFixed(1)}× 基线</span>
                  </div>
                  <div className="cos-bar-track" style={{ height: 10 }}>
                    <div className="cos-bar-fill" style={{ width: `${Math.min(100, Math.max(12, Math.round((rawMult / 120) * 100)))}%`, background: "linear-gradient(90deg, #16387E, #5b3ee4, #D71920)" }} />
                  </div>
                </div>
                <p className="cos-muted">当手工重录率与跨语言衰减趋近消除时，30 人团队可直接撬动传统千人货代规模的合规吞吐。</p>
              </div>
            </div>
          </section>
        )}

        {/* CHAPTER 7 */}
        {showSection(6) && (
          <section id="bp-7" className="cos-card cos-stack">
            <div>
              <div className="cos-badge"><span className="cos-dot-blue" /> 07 / 07 · ROADMAP &amp; EXIT GATES</div>
              <h2 className="cos-h2" style={{ marginTop: "0.5rem" }}>四阶段演进路线图：可证伪验收关门</h2>
            </div>
            <div className="cos-grid-4">
              {ROADMAP_PHASES.map((r, idx) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setPhaseIdx(idx)}
                  className={`cos-btn ${phaseIdx === idx ? "cos-btn-primary" : ""}`}
                  style={{ flexDirection: "column", alignItems: "flex-start", textAlign: "left", padding: "0.8rem" }}
                >
                  <span className="cos-mono" style={{ fontSize: "0.72rem", opacity: 0.85 }}>{r.window}</span>
                  <span>{r.label}</span>
                </button>
              ))}
            </div>
            {(() => {
              const cur = ROADMAP_PHASES[phaseIdx];
              return (
                <div className="cos-subcard">
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                    <div>
                      <div className="cos-mono cos-muted">{cur.window} · {cur.status}</div>
                      <h3 className="cos-h2" style={{ marginTop: "0.2rem" }}>{cur.label}</h3>
                    </div>
                  </div>
                  <p style={{ fontWeight: 600, marginBottom: "0.85rem" }}>{cur.goal}</p>
                  <div className="cos-grid-12">
                    <div className="cos-col-7 cos-card" style={{ padding: "1rem" }}>
                      <div style={{ fontWeight: 700, color: "#16387E", marginBottom: "0.5rem", fontSize: "0.82rem" }}>核心里程碑</div>
                      <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.82rem" }}>
                        {cur.milestones.map((m) => <li key={m}>{m}</li>)}
                      </ul>
                    </div>
                    <div className="cos-col-5 cos-stack" style={{ gap: "0.75rem" }}>
                      <div className="cos-card" style={{ padding: "0.9rem" }}>
                        <div style={{ fontWeight: 700, color: "var(--green)", fontSize: "0.8rem", marginBottom: "0.25rem" }}>可证伪验收关门</div>
                        <p className="cos-muted">{cur.gate}</p>
                      </div>
                      <div className="cos-card" style={{ padding: "0.9rem" }}>
                        <div style={{ fontWeight: 700, color: "#D71920", fontSize: "0.8rem", marginBottom: "0.25rem" }}>刻意不做的事 (Step 2)</div>
                        <p className="cos-muted">{cur.nonGoals}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>
        )}
      </div>

      {/* Pitch Mode Floating Dock */}
      {pitchMode && (
        <div className="cos-pitch-dock">
          <button type="button" className="cos-btn cos-btn-sm" onClick={() => setActiveChapter((p) => (p - 1 + CHAPTERS.length) % CHAPTERS.length)}>← 上一章</button>
          <span className="cos-mono" style={{ fontWeight: 700, fontSize: "0.8rem" }}>0{activeChapter + 1} / 07</span>
          <button type="button" className="cos-btn cos-btn-sm cos-btn-primary" onClick={() => setActiveChapter((p) => (p + 1) % CHAPTERS.length)}>下一章 →</button>
          <button type="button" className="cos-btn cos-btn-sm" onClick={onExitPitch}>退出宣讲</button>
        </div>
      )}
    </div>
  );
};
