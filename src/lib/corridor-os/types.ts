export type SupportedLang = "zh" | "en" | "ru";

export type AuditSeverity = "PASS" | "WARN" | "BLOCK";

export type CorridorCheckpoint =
  | "khorgos_nur_zholy"
  | "dostyk_alashankou"
  | "aktau_kuryk_port"
  | "baku_alat"
  | "eu_destination";

export type TaxRegime = "intl_transit" | "kz_domestic" | "eu_import";
export type CargoMode = "general" | "reefer" | "dg" | "oversized";

export interface SntAuditRequest {
  shipmentRef: string;
  checkpoint: CorridorCheckpoint;
  hsCode: string;
  grossWeightKg: number;
  netWeightKg: number;
  invoiceValueUsd: number;
  sntFiled: boolean;
  esfSynced: boolean;
  taxRegime: TaxRegime;
  cargoMode: CargoMode;
  tempSetpointC?: number | null;
  unNumber?: string;
  commodityZh: string;
  commodityRu: string;
  commodityKk: string;
  nativeReviewed: boolean;
}

export interface SntAuditFinding {
  code: string;
  severity: AuditSeverity;
  field: string;
  titleZh: string;
  titleEn: string;
  titleRu: string;
  detailZh: string;
  detailEn: string;
  detailRu: string;
  actionZh: string;
}

export interface SntAuditResult {
  shipmentRef: string;
  status: AuditSeverity;
  riskScore: number;
  gateRequired: boolean;
  findings: SntAuditFinding[];
  summaryZh: string;
  summaryEn: string;
  summaryRu: string;
  checkedAt: string;
  engineVersion: string;
}

export type AmoebaUnitId =
  | "khorgos_road"
  | "caspian_multimodal"
  | "eu_customs_delivery";

export type CorridorExceptionType =
  | "none"
  | "khorgos_snt_hold"
  | "aktau_ferry_weather"
  | "baku_rail_congestion";

export interface AmoebaSimRequest {
  unitId: AmoebaUnitId;
  freightRevenueUsd: number;
  directTransportCostUsd: number;
  customsAndPortFeeUsd: number;
  demurrageDays: number;
  demurrageRatePerDayUsd: number;
  sharingRatioPct: number;
  exceptionType: CorridorExceptionType;
}

export interface TrilingualText {
  zh: string;
  ru: string;
  kk: string;
}

export interface CeoHypothesisCard {
  id: string;
  version: string;
  confidencePct: number;
  domain: string;
  statementZh: string;
  statementEn: string;
  statementRu: string;
  evidenceZh: string;
  evidenceEn: string;
  evidenceRu: string;
  falsifiableMetricZh: string;
  falsifiableMetricEn: string;
  falsifiableMetricRu: string;
  recommendedActionZh: string;
}

export interface AmoebaSimResult {
  unitId: AmoebaUnitId;
  unitNameZh: string;
  unitNameEn: string;
  unitNameRu: string;
  revenueCents: number;
  directCostCents: number;
  customsPortCents: number;
  demurrageLossCents: number;
  projectedExtraLossCents: number;
  netUnitProfitCents: number;
  marginPct: number;
  sharingRatioPct: number;
  amoebaSharedPoolCents: number;
  salaryPrivacyEnforced: true;
  exceptionSummaryZh: string;
  exceptionSummaryEn: string;
  exceptionSummaryRu: string;
  mitigationZh: string;
  dispatchDraft: TrilingualText & { nativeReviewRequired: boolean };
  generatedHypothesis: CeoHypothesisCard;
  engineVersion: string;
}

export interface GlossaryTerm {
  id: string;
  category: "customs" | "corridor" | "finance" | "org";
  zh: string;
  en: string;
  ru: string;
  kk: string;
  nativeReviewed: boolean;
  pitfallNoteZh: string;
  pitfallNoteEn: string;
  pitfallNoteRu: string;
}

export type ValueTag = "reliability" | "compliance" | "depth" | "winwin";

export interface ValuesStory {
  id: string;
  valueTag: ValueTag;
  authorLocation: string;
  date: string;
  zh: { title: string; body: string; recognition: string };
  ru: { title: string; body: string; recognition: string };
  kk: { title: string; body: string; recognition: string };
  nativeReviewed: boolean;
}

export interface AmoebaUnitBaseline {
  unitId: AmoebaUnitId;
  nameZh: string;
  nameEn: string;
  nameRu: string;
  corridorLeg: string;
  defaultRevenueUsd: number;
  defaultDirectCostUsd: number;
  defaultCustomsPortUsd: number;
  defaultDemurrageRateUsd: number;
  defaultSharingPct: number;
  noteZh: string;
}
