import test from "node:test";
import assert from "node:assert/strict";
import {
  ActionCode,
  ERASMUS_COUNTRIES,
  evaluateCountryEligibility,
  getActionRuleSpec,
  isKa1MobilityAction,
} from "../src/lib/erasmus/rules";
import {
  calculateKa122EstimatedTotalEur,
  calculateKa1OfficialBudgetBreakdown,
  createEmptyDraftDefaults,
  ProjectPreparationDraft,
  runConsistencyChecks,
} from "../src/lib/erasmus/consistency";
import { NATIONAL_AGENCIES_DIRECTORY } from "../src/lib/erasmus/national-agencies";

const SUPPORTED_ACTIONS: ActionCode[] = [
  "KA122-ADU",
  "KA122-SCH",
  "KA121-VET",
  "KA210-ADU",
  "KA210-SCH",
  "KA220-SCH",
  "KA210-YOU",
];

function makeBaseDraft(actionCode: ActionCode, callYear: 2026 | 2027): ProjectPreparationDraft {
  const spec = getActionRuleSpec(actionCode, callYear);
  const isKa1 = isKa1MobilityAction(actionCode);
  return {
    ...createEmptyDraftDefaults({
      accreditationCode: actionCode === "KA121-VET" ? "2024-1-TR01-KA120-VET-000123" : "",
      selectedTopics: ["Environment and climate change"],
      objectiveItems: [
        {
          id: "obj-1",
          title: "Sentetik Test Hedefi 1",
          explanation: "Tespit edilen kurumsal ihtiyacı Avrupa iyi uygulaması ile karşılar.",
          measuringSuccess: "Ön-son testte %35 gelişim.",
        },
      ],
      mobilityFlows: isKa1
        ? [
            {
              id: "flow-1",
              flowCode: "JOBSH-01",
              activityType: "job_shadowing",
              destinationCountryIso2: "DE",
              participantsCount: 4,
              durationDays: 5,
              travelDays: 2,
              accompanyingPersonsCount: 0,
              accompanyingDurationDays: 0,
              fewerOpportunitiesCount: 1,
              blendedMobility: false,
              greenTravel: true,
              nonTeachingStaffCount: 0,
              travelDistanceBandId: "500-1999",
              dailyIndividualRateEur: 144,
              language: "English",
              olsAvailableCount: 0,
              preparatoryVisitParticipants: 2,
              courseDaysPerParticipant: 0,
              inclusionSupportParticipantsEur: 0,
              inclusionSupportParticipantsNote: "",
              exceptionalExpensiveTravel: false,
              plannedContentAndProfiles: "Sentetik içerik ve katılımcı profili.",
              expectedLearningOutcomes: "Sentetik öğrenme çıktıları.",
              learningOutcomesEvaluation: "Europass ve ön-son anket.",
              linkedObjectiveIds: ["obj-1"],
              hostingOrgSearchAndProfile: "EPALE / ESEP üzerinden seçilecektir.",
            },
          ]
        : [],
    }),
    id: `syn-${actionCode}-${callYear}`,
    title: `Sentetik Test Projesi (${actionCode} ${callYear})`,
    actionCode,
    callYear,
    priorityTheme: "Yeşil Dönüşüm",
    targetAgeGroup: "14-18",
    durationMonths: spec.durationMonths.min + 6 <= spec.durationMonths.max
      ? spec.durationMonths.min + 6
      : spec.durationMonths.min,
    summary: "Sentetik test proje özeti yeterince uzun ve açık yazılmıştır.",
    needsAnalysis: "Sentetik kurumsal ihtiyaç analizi kanıt ve anket verileriyle desteklenmiştir.",
    objectives: "1) Ölçülebilir beceri; 2) Açık kaynak; 3) Kurumsal kalıcılık.",
    activitiesAndMethodology: "Uluslararası atölyeler ve yapılandırılmış ölçme-değerlendirme.",
    disseminationPlan: "ESEP ve CC BY-SA 4.0 açık lisanslı paylaşım.",
    sustainabilityPlan: "Yıllık okul çalışma planına entegrasyon.",
    riskMitigation: "Yedek koordinatör ve çevrimiçi yedek takvim.",
    budgetJustification: "İş paketleriyle orantılı sentetik bütçe gerekçesi.",
    selectedLumpSumEur: spec.lumpSumTiersEur?.[0] ?? 60000,
    ka122UnitParams: {
      travelDistanceBandId: "500-1999",
      isGreenTravel: true,
      learnerParticipants: isKa1 ? 10 : 0,
      staffParticipants: isKa1 ? 4 : 0,
      avgDurationDays: 7,
      jobShadowingSameMentorConcurrent: 2,
      estimatedDailySupportEur: 95,
      linguisticSupportCount: isKa1 ? 4 : 0,
      preparatoryVisitParticipants: 0,
      inclusionParticipants: isKa1 ? 2 : 0,
    },
    partners: isKa1
      ? [
          { id: "p1", orgName: "Sentetik TR", oid: "E10000001", countryIso2: "TR", city: "Ankara", role: "applicant_coordinator", assignedResponsibility: "Yönetim" },
        ]
      : actionCode === "KA220-SCH"
        ? [
            { id: "p1", orgName: "Sentetik TR", oid: "E10000001", countryIso2: "TR", city: "Ankara", role: "applicant_coordinator", assignedResponsibility: "Yönetim ve kalite güvencesi" },
            { id: "p2", orgName: "Sentetik DE", oid: "E10000002", countryIso2: "DE", city: "Berlin", role: "full_partner", assignedResponsibility: "WP2 teknik içerik üretimi" },
            { id: "p3", orgName: "Sentetik ES", oid: "E10000003", countryIso2: "ES", city: "Madrid", role: "full_partner", assignedResponsibility: "WP3 pilot uygulama lideri" },
          ]
        : [
            { id: "p1", orgName: "Sentetik TR", oid: "E10000001", countryIso2: "TR", city: "Ankara", role: "applicant_coordinator", assignedResponsibility: "Yönetim ve koordinasyon" },
            { id: "p2", orgName: "Sentetik IT", oid: "E10000002", countryIso2: "IT", city: "Roma", role: "full_partner", assignedResponsibility: "Uygulama ve yaygınlaştırma" },
          ],
    workPackages: [
      { id: "w1", code: "WP1", title: "Yönetim", leadCountryIso2: "TR", startMonth: 1, endMonth: 6, indicators: "2 ara kalite raporu tamamlandı", allocatedSharePercent: 20 },
      { id: "w2", code: "WP2", title: "Uygulama", leadCountryIso2: "DE", startMonth: 2, endMonth: 12, indicators: "4 açık lisanslı modül çıktısı", allocatedSharePercent: 80 },
    ],
    updatedAt: new Date().toISOString(),
  };
}

test("Desteklenen 4 eylem türü için 2026 doğrulanmış, 2027 doğrulama bekliyor olarak işaretli", () => {
  for (const code of SUPPORTED_ACTIONS) {
    const spec2026 = getActionRuleSpec(code, 2026);
    assert.equal(spec2026.sourceMeta.verificationState, "verified");
    assert.ok(spec2026.awardCriteria.reduce((s, c) => s + c.maxPoints, 0) === 100);

    const spec2027 = getActionRuleSpec(code, 2027);
    assert.equal(spec2027.sourceMeta.verificationState, "needs_official_verification");
    assert.ok(spec2027.sourceMeta.missingOrPendingNote);
  }
});

test("Ülke kategorizasyonu: 27 AB üyesi + 6 ilişkili üçüncü ülke = 33 Program Ülkesi", () => {
  const eu = ERASMUS_COUNTRIES.filter((c) => c.baseCategory2026 === "eu_member_state");
  const assoc = ERASMUS_COUNTRIES.filter((c) => c.baseCategory2026 === "third_country_associated");
  assert.equal(eu.length, 27);
  assert.equal(assoc.length, 6);
  assert.equal(NATIONAL_AGENCIES_DIRECTORY.length, 33);

  const tr = evaluateCountryEligibility("TR", "KA220-SCH", 2026);
  assert.ok(tr);
  assert.equal(tr.canBeApplicant, true);
  assert.equal(tr.category, "third_country_associated");

  const nonAssoc = evaluateCountryEligibility("US", "KA122-SCH", 2026);
  assert.equal(nonAssoc, null);
});

test("Her geçerli 2026 kategorisinde sıfır kural hatası (error=0)", () => {
  for (const code of SUPPORTED_ACTIONS) {
    const draft = makeBaseDraft(code, 2026);
    const items = runConsistencyChecks(draft);
    const errors = items.filter((i) => i.severity === "error");
    assert.equal(
      errors.length,
      0,
      `${code} geçerli taslakta hata vermemeliydi: ${errors.map((e) => e.titleTr).join("; ")}`
    );
  }
});

test("Negatif testler: geçersiz süre, bütçe != %100, yetersiz ortak, KA122 hazırlık ziyareti sınırı, 2027 uyarısı", () => {
  // 1. KA122 süre aşımı (24 ay > max 18) & hazırlık ziyareti > 3
  const badKa122 = makeBaseDraft("KA122-SCH", 2026);
  badKa122.durationMonths = 24;
  badKa122.mobilityFlows[0].preparatoryVisitParticipants = 5;
  const ka122Errors = runConsistencyChecks(badKa122).filter((i) => i.severity === "error");
  assert.ok(ka122Errors.length >= 2, "KA122 süre ve hazırlık ziyareti hataları yakalanmalı");

  // 2. KA220 yetersiz ortak (2 < 3) ve WP toplamı != %100
  const badKa220 = makeBaseDraft("KA220-SCH", 2026);
  badKa220.partners = badKa220.partners.slice(0, 2);
  badKa220.workPackages[1].allocatedSharePercent = 50; // toplam 70
  const ka220Errors = runConsistencyChecks(badKa220).filter((i) => i.severity === "error");
  assert.ok(ka220Errors.length >= 2, "KA220 ortak sayısı ve bütçe toplam hatası yakalanmalı");

  // 3. 2027 çağrı yılı uyarısı
  const draft2027 = makeBaseDraft("KA210-SCH", 2027);
  const items2027 = runConsistencyChecks(draft2027);
  assert.ok(
    items2027.some((i) => i.id === "call-year-verification" && i.severity === "warning"),
    "2027 doğrulama uyarısı üretilmeli"
  );

  // 4. KA122 birim maliyet hesaplayıcı pozitif değer üretir
  const ka1Totals = calculateKa122EstimatedTotalEur(makeBaseDraft("KA122-SCH", 2026));
  assert.ok(ka1Totals.totalEur > 0);
});

test("Resmî PDF KA122-ADU-204D7314 bütçe eşitliği (5.165,00 EUR)", () => {
  const pdfDraft = makeBaseDraft("KA122-ADU", 2026);
  pdfDraft.mobilityFlows = [
    {
      ...pdfDraft.mobilityFlows[0],
      flowCode: "JOBSH-01",
      activityType: "job_shadowing",
      destinationCountryIso2: "BE",
      participantsCount: 6,
      durationDays: 5,
      travelDays: 0,
      fewerOpportunitiesCount: 1,
      olsAvailableCount: 0,
      preparatoryVisitParticipants: 3,
      travelDistanceBandId: "none",
      dailyIndividualRateEur: 0,
    },
  ];
  const bd = calculateKa1OfficialBudgetBreakdown(pdfDraft);
  assert.equal(bd.organisationalSupportEur, 2100);
  assert.equal(bd.linguisticSupportEur, 900);
  assert.equal(bd.preparatoryVisitsEur, 2040);
  assert.equal(bd.inclusionSupportOrgsEur, 125);
  assert.equal(bd.totalEur, 5165);
});
