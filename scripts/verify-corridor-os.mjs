import assert from "node:assert/strict";
import { build } from "esbuild";

const bundle = await build({
  stdin: {
    contents: `
      export { runAmoebaSimulation } from "./src/lib/corridor-os/amoeba-engine";
      export { runSntComplianceAudit } from "./src/lib/corridor-os/snt-compliance";
      export { handleCorridorOsApi } from "./src/lib/corridor-os/worker-api";
    `,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  format: "esm",
  platform: "neutral",
  write: false,
});

const { runAmoebaSimulation, runSntComplianceAudit, handleCorridorOsApi } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`
);

// 1. SNT/ESF Compliance Gate Tests
{
  const pass = runSntComplianceAudit({
    shipmentRef: "T-PASS",
    checkpoint: "khorgos_nur_zholy",
    hsCode: "8471300000",
    grossWeightKg: 18000,
    netWeightKg: 17000,
    invoiceValueUsd: 35000,
    sntFiled: true,
    esfSynced: true,
    taxRegime: "intl_transit",
    cargoMode: "general",
    commodityZh: "工业设备装车",
    commodityRu: "Промышленное оборудование (погрузка)",
    commodityKk: "Өнеркәсіптік жабдық (тиеу)",
    nativeReviewed: true,
  });
  assert.equal(pass.status, "PASS", "Clean shipment should PASS");
  assert.equal(pass.gateRequired, false, "Sub-50k clean shipment needs no extra gate");
}

{
  const weightErr = runSntComplianceAudit({
    shipmentRef: "T-WT",
    checkpoint: "khorgos_nur_zholy",
    hsCode: "847130",
    grossWeightKg: 15000,
    netWeightKg: 16000,
    invoiceValueUsd: 20000,
    sntFiled: false,
    esfSynced: true,
    taxRegime: "intl_transit",
    cargoMode: "general",
    commodityZh: "设备",
    commodityRu: "Оборудование",
    commodityKk: "Жабдық",
    nativeReviewed: false,
  });
  assert.equal(weightErr.status, "BLOCK");
  assert.ok(weightErr.findings.some((f) => f.code === "WEIGHT_PHYSICS_VIOLATION"));
  assert.ok(weightErr.findings.some((f) => f.code === "SNT_MANDATORY_MISSING"));
  assert.ok(weightErr.findings.some((f) => f.code === "NATIVE_REVIEW_REQUIRED"));
  assert.equal(weightErr.gateRequired, true);
}

{
  const kkTrap = runSntComplianceAudit({
    shipmentRef: "T-KK",
    checkpoint: "dostyk_alashankou",
    hsCode: "0808100000",
    grossWeightKg: 25000,
    netWeightKg: 23000,
    invoiceValueUsd: 25000,
    sntFiled: true,
    esfSynced: true,
    taxRegime: "kz_domestic",
    cargoMode: "reefer",
    tempSetpointC: null,
    commodityZh: "苹果装车",
    commodityRu: "Яблоки погрузка",
    commodityKk: "Алма сауат ашу",
    nativeReviewed: false,
  });
  assert.equal(kkTrap.status, "BLOCK");
  assert.ok(kkTrap.findings.some((f) => f.code === "KK_MISTRANSLATION_TRAP"));
  assert.ok(kkTrap.findings.some((f) => f.code === "REEFER_SETPOINT_MISSING"));
  assert.ok(kkTrap.findings.some((f) => f.code === "KHORGOS_AXLE_WEIGHT_ALERT"));
  assert.ok(kkTrap.findings.some((f) => f.code === "KZ_2026_VAT_16"));
}

{
  const arabicTrap = runSntComplianceAudit({
    shipmentRef: "T-ARAB",
    checkpoint: "khorgos_nur_zholy",
    hsCode: "850760",
    grossWeightKg: 10000,
    netWeightKg: 9500,
    invoiceValueUsd: 55000,
    sntFiled: true,
    esfSynced: true,
    taxRegime: "intl_transit",
    cargoMode: "dg",
    unNumber: "BAD",
    commodityZh: "锂电池",
    commodityRu: "Литиевые батареи",
    commodityKk: "باتارەيا",
    nativeReviewed: true,
  });
  assert.equal(arabicTrap.status, "BLOCK");
  assert.ok(arabicTrap.findings.some((f) => f.code === "KK_MISTRANSLATION_TRAP"));
  assert.ok(arabicTrap.findings.some((f) => f.code === "DG_UN_NUMBER_MISSING"));
}

// 2. Amoeba BigInt Engine Tests
{
  const res = runAmoebaSimulation({
    unitId: "khorgos_road",
    freightRevenueUsd: 7000,
    directTransportCostUsd: 4500,
    customsAndPortFeeUsd: 500,
    demurrageDays: 1,
    demurrageRatePerDayUsd: 200,
    sharingRatioPct: 20,
    exceptionType: "khorgos_snt_hold",
  });
  // 7000 - 4500 - 500 - 200 (1d) - 400 (2d exc) = 1400 USD = 140000 cents
  assert.equal(res.netUnitProfitCents, 140000);
  assert.equal(res.amoebaSharedPoolCents, 28000);
  assert.equal(res.salaryPrivacyEnforced, true);
  assert.equal("salary" in res, false, "No personal salary field allowed");
  assert.equal(res.dispatchDraft.nativeReviewRequired, true);
  assert.ok(res.dispatchDraft.kk.length > 10);
}

// 3. Worker API Protocol Tests
{
  const snapRes = await handleCorridorOsApi(new Request("https://hpf.kz/_hpf/corridor-os/snapshot"));
  assert.ok(snapRes);
  assert.equal(snapRes.status, 200);
  const snapJson = await snapRes.json();
  assert.equal(snapJson.readOnlyBoundary, true);
  assert.equal(snapJson.salaryPrivacyEnforced, true);

  const sntPost = await handleCorridorOsApi(
    new Request("https://hpf.kz/_hpf/corridor-os/snt-audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shipmentRef: "API-1",
        checkpoint: "khorgos_nur_zholy",
        hsCode: "8471300000",
        grossWeightKg: 12000,
        netWeightKg: 11000,
        invoiceValueUsd: 20000,
        sntFiled: true,
        esfSynced: true,
        commodityZh: "设备",
        commodityRu: "Оборудование",
        commodityKk: "Жабдық",
        nativeReviewed: true,
      }),
    })
  );
  assert.ok(sntPost);
  assert.equal(sntPost.status, 200);
  const sntJson = await sntPost.json();
  assert.equal(sntJson.status, "PASS");

  const badMethod = await handleCorridorOsApi(
    new Request("https://hpf.kz/_hpf/corridor-os/snt-audit", { method: "GET" })
  );
  assert.ok(badMethod);
  assert.equal(badMethod.status, 405);

  const badJson = await handleCorridorOsApi(
    new Request("https://hpf.kz/_hpf/corridor-os/amoeba-sim", {
      method: "POST",
      body: "{bad",
    })
  );
  assert.ok(badJson);
  assert.equal(badJson.status, 400);

  const passthrough = await handleCorridorOsApi(new Request("https://hpf.kz/zh/"));
  assert.equal(passthrough, null);
}

console.log("[verify-corridor-os] All SNT compliance, Amoeba BigInt, and Worker API checks passed.");
