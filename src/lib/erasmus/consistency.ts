import {
  ActionCode,
  CallYear,
  evaluateCountryEligibility,
  getActionRuleSpec,
} from "./rules";

export interface DraftPartnerEntry {
  id: string;
  orgName: string;
  oid: string;
  countryIso2: string;
  city: string;
  role: "applicant_coordinator" | "full_partner" | "hosting_partner";
  assignedResponsibility: string;
}

export interface DraftWorkPackageEntry {
  id: string;
  code: string; // WP1, WP2... veya KA122 için Faaliyet Paketi 1...
  title: string;
  leadCountryIso2: string;
  startMonth: number;
  endMonth: number;
  indicators: string;
  allocatedSharePercent: number;
}

export interface ProjectPreparationDraft {
  id: string;
  title: string;
  titleEn: string;
  acronym: string;
  actionCode: ActionCode;
  callYear: CallYear;
  callRound: "R1" | "R2";
  applicationLanguage: string;
  nationalAgencyCode: string;
  startDate: string;
  accreditationCode: string;
  priorityTheme: string;
  secondaryPriority: string;
  targetAgeGroup: string;
  durationMonths: number;
  summary: string;
  summaryEn: string;
  needsAnalysis: string;
  evidenceBaseline: string;
  participantProfile: string;
  barriersAndInclusion: string;
  consultedStakeholders: string;
  priorityAlignment: string;
  europeanAddedValue: string;
  objectives: string;
  smartIndicators: string;
  cooperationGovernance: string;
  activitiesAndMethodology: string;
  disseminationPlan: string;
  evaluationRecognition: string;
  sustainabilityPlan: string;
  riskMitigation: string;
  safeguardingAndDataProtection: string;
  greenAndDigitalPractices: string;
  budgetJustification: string;
  applicantProfileAndExperience: string;
  specialCostsAndInclusionSupport: string;
  qualityStandardsChecklist: Record<string, boolean>;
  preSubmissionChecklist: Record<string, boolean>;
  annexChecklist: Record<string, boolean>;
  // KA210 / KA220 için seçilen götürü hibe
  selectedLumpSumEur: number;
  // KA122 / KA121 için birim maliyet çalışma parametreleri
  ka122UnitParams: {
    travelDistanceBandId: string;
    isGreenTravel: boolean;
    learnerParticipants: number;
    staffParticipants: number;
    jobShadowingSameMentorConcurrent: number;
    avgDurationDays: number;
    estimatedDailySupportEur: number;
    linguisticSupportCount: number;
    preparatoryVisitParticipants: number;
    inclusionParticipants: number;
  };
  partners: DraftPartnerEntry[];
  workPackages: DraftWorkPackageEntry[];
  updatedAt: string;
}

export const DEFAULT_ANNEX_CHECKLIST: Record<string, boolean> = {
  declaration_on_honour: false,
  partner_mandates: false,
  timetable_annex: false,
  oid_registration_verified: false,
  erasmus_plan_or_quality_standards: false,
};

export const DEFAULT_QUALITY_STANDARDS_CHECKLIST: Record<string, boolean> = {
  basic_principles_inclusion_green_digital: true,
  good_management_and_transparency: true,
  quality_and_participant_support: true,
  sharing_results_and_knowledge: true,
};

export const DEFAULT_PRE_SUBMISSION_CHECKLIST: Record<string, boolean> = {
  eligibility_criteria_met: false,
  all_mandatory_fields_completed: false,
  no_double_eu_funding: false,
  data_protection_notice_accepted: false,
};

export function createEmptyDraftDefaults(
  base?: Partial<ProjectPreparationDraft>
): Omit<
  ProjectPreparationDraft,
  | "id"
  | "title"
  | "actionCode"
  | "callYear"
  | "priorityTheme"
  | "targetAgeGroup"
  | "durationMonths"
  | "summary"
  | "needsAnalysis"
  | "objectives"
  | "activitiesAndMethodology"
  | "disseminationPlan"
  | "sustainabilityPlan"
  | "riskMitigation"
  | "budgetJustification"
  | "selectedLumpSumEur"
  | "ka122UnitParams"
  | "partners"
  | "workPackages"
  | "updatedAt"
> {
  return {
    titleEn: base?.titleEn ?? "",
    acronym: base?.acronym ?? "",
    callRound: base?.callRound === "R2" ? "R2" : "R1",
    applicationLanguage: base?.applicationLanguage ?? "TR",
    nationalAgencyCode: base?.nationalAgencyCode ?? "TR01",
    startDate: base?.startDate ?? "2026-09-01",
    accreditationCode: base?.accreditationCode ?? "",
    secondaryPriority: base?.secondaryPriority ?? "",
    evidenceBaseline: base?.evidenceBaseline ?? "",
    participantProfile: base?.participantProfile ?? "",
    barriersAndInclusion: base?.barriersAndInclusion ?? "",
    consultedStakeholders: base?.consultedStakeholders ?? "",
    priorityAlignment: base?.priorityAlignment ?? "",
    europeanAddedValue: base?.europeanAddedValue ?? "",
    summaryEn: base?.summaryEn ?? "",
    smartIndicators: base?.smartIndicators ?? "",
    cooperationGovernance: base?.cooperationGovernance ?? "",
    evaluationRecognition: base?.evaluationRecognition ?? "",
    safeguardingAndDataProtection: base?.safeguardingAndDataProtection ?? "",
    greenAndDigitalPractices: base?.greenAndDigitalPractices ?? "",
    applicantProfileAndExperience: base?.applicantProfileAndExperience ?? "",
    specialCostsAndInclusionSupport: base?.specialCostsAndInclusionSupport ?? "",
    qualityStandardsChecklist: {
      ...DEFAULT_QUALITY_STANDARDS_CHECKLIST,
      ...(base?.qualityStandardsChecklist || {}),
    },
    preSubmissionChecklist: {
      ...DEFAULT_PRE_SUBMISSION_CHECKLIST,
      ...(base?.preSubmissionChecklist || {}),
    },
    annexChecklist: {
      ...DEFAULT_ANNEX_CHECKLIST,
      ...(base?.annexChecklist || {}),
    },
  };
}

export function normalizeProjectDraft(
  partial: Partial<ProjectPreparationDraft>,
  fallback: ProjectPreparationDraft
): ProjectPreparationDraft {
  const merged = { ...fallback, ...partial };
  return {
    ...merged,
    ...createEmptyDraftDefaults(merged),
    ka122UnitParams: {
      ...fallback.ka122UnitParams,
      ...(partial.ka122UnitParams || {}),
    },
    partners: Array.isArray(partial.partners)
      ? partial.partners
      : fallback.partners,
    workPackages: Array.isArray(partial.workPackages)
      ? partial.workPackages
      : fallback.workPackages,
  };
}

export function extractVerificationPlaceholders(
  draft: ProjectPreparationDraft
): { fieldKey: string; placeholder: string }[] {
  const textKeys: (keyof ProjectPreparationDraft)[] = [
    "title",
    "titleEn",
    "accreditationCode",
    "summary",
    "summaryEn",
    "needsAnalysis",
    "evidenceBaseline",
    "participantProfile",
    "barriersAndInclusion",
    "consultedStakeholders",
    "priorityAlignment",
    "europeanAddedValue",
    "objectives",
    "smartIndicators",
    "cooperationGovernance",
    "activitiesAndMethodology",
    "disseminationPlan",
    "evaluationRecognition",
    "sustainabilityPlan",
    "riskMitigation",
    "safeguardingAndDataProtection",
    "greenAndDigitalPractices",
    "budgetJustification",
    "applicantProfileAndExperience",
    "specialCostsAndInclusionSupport",
  ];
  const found: { fieldKey: string; placeholder: string }[] = [];
  const regex = /\[Kullanıcı Doğrulaması Gerekli:[^\]]+\]/g;

  for (const key of textKeys) {
    const val = draft[key];
    if (typeof val !== "string" || !val) continue;
    const matches = val.match(regex);
    if (matches) {
      for (const m of matches) {
        found.push({ fieldKey: String(key), placeholder: m });
      }
    }
  }
  return found;
}

export type ConsistencySeverity = "error" | "warning" | "ok";

export interface ConsistencyCheckItem {
  id: string;
  categoryTr:
    | "Ülke & Ortaklık Uygunluğu"
    | "Süre & Zaman Çizelgesi"
    | "Bütçe & Hibe Yöntemi"
    | "Hedef, Faaliyet & Gösterge Uyumu"
    | "Yaygınlaştırma, Sürdürülebilirlik & Risk"
    | "Kaynak & Çağrı Sürüm Doğrulaması";
  severity: ConsistencySeverity;
  titleTr: string;
  detailTr: string;
}

export function calculateKa122EstimatedTotalEur(
  draft: ProjectPreparationDraft
): {
  travelEur: number;
  individualSupportEur: number;
  orgSupportEur: number;
  linguisticEur: number;
  inclusionEur: number;
  totalEur: number;
} {
  const targetCode =
    draft.actionCode === "KA121-VET" ? "KA121-VET" : "KA122-SCH";
  const spec = getActionRuleSpec(targetCode, draft.callYear);
  const p = draft.ka122UnitParams;
  const totalPax = Math.max(0, p.learnerParticipants + p.staffParticipants);

  const band =
    spec.unitCostReference?.travelBands.find(
      (b) => b.bandId === p.travelDistanceBandId
    ) || spec.unitCostReference?.travelBands[2];

  const perTravel = band
    ? p.isGreenTravel
      ? band.greenEur
      : band.standardEur
    : 309;

  const travelEur = totalPax * perTravel;
  const extraTravelDays = p.isGreenTravel ? 2 : 0;
  const effectiveDays = Math.max(2, p.avgDurationDays + extraTravelDays);
  const individualSupportEur =
    totalPax * effectiveDays * Math.max(40, p.estimatedDailySupportEur);

  const orgPerPax =
    spec.unitCostReference?.organizationalSupportPerParticipantEur ?? 100;
  const prepPerPax =
    spec.unitCostReference?.preparatoryVisitPerParticipantEur ?? 680;
  const orgSupportEur =
    totalPax * orgPerPax + p.preparatoryVisitParticipants * prepPerPax;

  const langRate = spec.unitCostReference?.linguisticSupportEur ?? 150;
  const linguisticEur = p.linguisticSupportCount * langRate;

  const incRate = spec.unitCostReference?.inclusionOrgSupportEur ?? 125;
  const inclusionEur = p.inclusionParticipants * incRate;

  return {
    travelEur,
    individualSupportEur,
    orgSupportEur,
    linguisticEur,
    inclusionEur,
    totalEur:
      travelEur +
      individualSupportEur +
      orgSupportEur +
      linguisticEur +
      inclusionEur,
  };
}

/**
 * Proje taslağındaki hedefler, faaliyetler, iş paketleri, göstergeler,
 * zaman çizelgesi, ortak rolleri, yaygınlaştırma, sürdürülebilirlik, risk ve bütçe
 * arasındaki teknik tutarlılığı denetler.
 */
export function runConsistencyChecks(
  draft: ProjectPreparationDraft
): ConsistencyCheckItem[] {
  const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
  const results: ConsistencyCheckItem[] = [];

  // 1. Çağrı yılı doğrulama durumu
  if (spec.sourceMeta.verificationState === "needs_official_verification") {
    results.push({
      id: "call-year-verification",
      categoryTr: "Kaynak & Çağrı Sürüm Doğrulaması",
      severity: "warning",
      titleTr: `${draft.callYear} çağrı kuralları resmî rehberle doğrulanmalı`,
      detailTr:
        spec.sourceMeta.missingOrPendingNote ||
        "Seçilen çağrı yılı için kesin bütçe tabloları ve başvuru tarihleri henüz nihai resmî rehberle doğrulanmadı.",
    });
  } else {
    results.push({
      id: "call-year-verified",
      categoryTr: "Kaynak & Çağrı Sürüm Doğrulaması",
      severity: "ok",
      titleTr: `${spec.sourceMeta.versionLabel} kuralları aktif`,
      detailTr:
        "Eylem türü, ortaklık asgarileri ve bütçe yöntemi doğrulanmış 2026 Program Rehberi çerçevesine göre denetleniyor.",
    });
  }

  // 2. Proje süresi kontrolü
  if (
    draft.durationMonths < spec.durationMonths.min ||
    draft.durationMonths > spec.durationMonths.max
  ) {
    results.push({
      id: "duration-bounds",
      categoryTr: "Süre & Zaman Çizelgesi",
      severity: "error",
      titleTr: `Proje süresi (${draft.durationMonths} ay) ${draft.actionCode} sınırları dışında`,
      detailTr: `${draft.actionCode} projeleri ${spec.durationMonths.min} ile ${spec.durationMonths.max} ay arasında olmalıdır.`,
    });
  } else {
    results.push({
      id: "duration-bounds-ok",
      categoryTr: "Süre & Zaman Çizelgesi",
      severity: "ok",
      titleTr: `Proje süresi (${draft.durationMonths} ay) uygun aralıkta`,
      detailTr: `${draft.actionCode} için izin verilen süre: ${spec.durationMonths.min}–${spec.durationMonths.max} ay.`,
    });
  }

  // 3. Ortaklık, OID ve Ülke uygunluğu kontrolü
  const applicants = draft.partners.filter(
    (p) => p.role === "applicant_coordinator"
  );
  if (applicants.length !== 1) {
    results.push({
      id: "applicant-count",
      categoryTr: "Ülke & Ortaklık Uygunluğu",
      severity: "error",
      titleTr: "Tam olarak 1 Başvuru Sahibi / Koordinatör kurum bulunmalıdır",
      detailTr: `Şu anda ${applicants.length} koordinatör kurum işaretlenmiş.`,
    });
  }

  const invalidApplicantCountries: string[] = [];
  const invalidPartnerCountries: string[] = [];
  const programmeCountrySet = new Set<string>();
  const missingOids: string[] = [];
  const missingRoles: string[] = [];

  for (const partner of draft.partners) {
    if (!/^E\d{8}$/i.test(partner.oid.trim())) {
      missingOids.push(partner.orgName || "İsimsiz Kurum");
    }
    if (!partner.assignedResponsibility || partner.assignedResponsibility.trim().length < 12) {
      missingRoles.push(partner.orgName || "İsimsiz Kurum");
    }

    const elig = evaluateCountryEligibility(
      partner.countryIso2,
      draft.actionCode,
      draft.callYear
    );
    if (!elig) continue;

    if (
      elig.category === "eu_member_state" ||
      elig.category === "third_country_associated"
    ) {
      programmeCountrySet.add(partner.countryIso2);
    }

    if (partner.role === "applicant_coordinator" && !elig.canBeApplicant) {
      invalidApplicantCountries.push(`${partner.orgName} (${partner.countryIso2})`);
    }
    if (
      partner.role !== "applicant_coordinator" &&
      !elig.canBeFullPartner &&
      !elig.canBeConditionalHostOrPartner
    ) {
      invalidPartnerCountries.push(`${partner.orgName} (${partner.countryIso2})`);
    }
  }

  if (invalidApplicantCountries.length > 0) {
    results.push({
      id: "invalid-applicant-country",
      categoryTr: "Ülke & Ortaklık Uygunluğu",
      severity: "error",
      titleTr: "Başvuru sahibi kurumun ülkesi uygun değil",
      detailTr: `${invalidApplicantCountries.join(", ")} ilgili eylemde koordinatör/başvuru sahibi olamaz.`,
    });
  }

  if (invalidPartnerCountries.length > 0) {
    results.push({
      id: "invalid-partner-country",
      categoryTr: "Ülke & Ortaklık Uygunluğu",
      severity: "error",
      titleTr: "Eylem kurallarına uygun olmayan ortak ülke tespit edildi",
      detailTr: `${invalidPartnerCountries.join(", ")} ${draft.actionCode} kapsamında ortak olamaz.`,
    });
  }

  if (draft.actionCode === "KA122-SCH" || draft.actionCode === "KA121-VET") {
    const hostingPartners = draft.partners.filter(
      (p) => p.role === "hosting_partner" || p.role === "full_partner"
    );
    if (draft.actionCode === "KA121-VET" && !draft.accreditationCode?.trim()) {
      results.push({
        id: "ka121-accreditation-missing",
        categoryTr: "Ülke & Ortaklık Uygunluğu",
        severity: "error",
        titleTr: "KA121-VET için geçerli KA120-VET akreditasyon kodu girilmedi",
        detailTr:
          "Akredite KA121-VET yıllık hibe talebinde onaylı KA120-VET akreditasyon numarası ve Erasmus Planı bağlantısı zorunludur.",
      });
    }
    if (hostingPartners.length === 0) {
      results.push({
        id: "ka1-hosting-missing",
        categoryTr: "Ülke & Ortaklık Uygunluğu",
        severity: "warning",
        titleTr: "Yurt dışı ev sahibi (hosting) kurum henüz tanımlanmadı",
        detailTr: `${draft.actionCode} başvurusunu tek kurum yapar; ancak öğrenme/staj hareketliliklerinin kalitesi için en az 1 yurt dışı ev sahibi kurum planlanması önerilir.`,
      });
    } else {
      results.push({
        id: "ka1-hosting-ok",
        categoryTr: "Ülke & Ortaklık Uygunluğu",
        severity: "ok",
        titleTr: `Tek başvuru sahibi + ${hostingPartners.length} ev sahibi kurum yapısı doğru`,
        detailTr: `${draft.actionCode} tekil başvuru mantığına uyumlu.`,
      });
    }
  } else {
    // KA210 veya KA220
    if (
      draft.partners.length < spec.partnershipRule.minOrganizations ||
      programmeCountrySet.size < spec.partnershipRule.minProgrammeCountries
    ) {
      results.push({
        id: "ka2-min-consortium",
        categoryTr: "Ülke & Ortaklık Uygunluğu",
        severity: "error",
        titleTr: `${draft.actionCode} asgari ortaklık koşulu sağlanmıyor`,
        detailTr: `En az ${spec.partnershipRule.minProgrammeCountries} farklı Program Ülkesinden ${spec.partnershipRule.minOrganizations} kurum gereklidir. Mevcut: ${programmeCountrySet.size} uygun ülke, ${draft.partners.length} kurum.`,
      });
    } else {
      results.push({
        id: "ka2-min-consortium-ok",
        categoryTr: "Ülke & Ortaklık Uygunluğu",
        severity: "ok",
        titleTr: `Konsorsiyum asgarisi sağlandı (${programmeCountrySet.size} Program Ülkesi, ${draft.partners.length} Kurum)`,
        detailTr: spec.partnershipRule.ruleSummaryTr,
      });
    }
  }

  if (missingOids.length > 0) {
    results.push({
      id: "oid-format",
      categoryTr: "Ülke & Ortaklık Uygunluğu",
      severity: "warning",
      titleTr: "Geçerli OID (E + 8 rakam) kodu eksik kurumlar var",
      detailTr: `Kontrol edilmesi gereken kurumlar: ${missingOids.join(", ")}.`,
    });
  }

  if (missingRoles.length > 0) {
    results.push({
      id: "partner-roles-missing",
      categoryTr: "Ülke & Ortaklık Uygunluğu",
      severity: "warning",
      titleTr: "Bazı kurumların görev ve katkı tanımı çok kısa",
      detailTr: `Görev tanımı detaylandırılmalı: ${missingRoles.join(", ")}.`,
    });
  }

  // 4. Zaman çizelgesi ve İş Paketi / Faaliyet tutarlılığı
  const outOfRangeWps = draft.workPackages.filter(
    (wp) =>
      wp.startMonth < 1 ||
      wp.endMonth > draft.durationMonths ||
      wp.startMonth > wp.endMonth
  );
  if (outOfRangeWps.length > 0) {
    results.push({
      id: "wp-timeline-mismatch",
      categoryTr: "Süre & Zaman Çizelgesi",
      severity: "error",
      titleTr: "İş paketi takvimi proje süresiyle çelişiyor",
      detailTr: `${outOfRangeWps.map((w) => w.code).join(", ")} başlangıç/bitiş ayları 1–${draft.durationMonths}. ay aralığı dışına taşıyor.`,
    });
  }

  const missingIndicators = draft.workPackages.filter(
    (wp) => !wp.indicators || wp.indicators.trim().length < 15
  );
  if (missingIndicators.length > 0) {
    results.push({
      id: "wp-indicators-missing",
      categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
      severity: "warning",
      titleTr: "Nicel/nitel başarı göstergesi eksik iş paketleri var",
      detailTr: `${missingIndicators.map((w) => w.code).join(", ")} için ölçülebilir çıktı ve hedef göstergesi ekleyin.`,
    });
  } else if (draft.workPackages.length > 0) {
    results.push({
      id: "wp-indicators-ok",
      categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
      severity: "ok",
      titleTr: "İş paketleri zaman çizelgesi ve göstergeler tanımlı",
      detailTr: `${draft.workPackages.length} iş paketi/faaliyet bloğu proje süresine uyumlu.`,
    });
  }

  // 5. Bütçe ve Eylem kuralları tutarlılığı
  if (spec.budgetModel === "lump_sum") {
    const validTiers = spec.lumpSumTiersEur || [];
    if (!validTiers.includes(draft.selectedLumpSumEur)) {
      results.push({
        id: "lumpsum-tier-invalid",
        categoryTr: "Bütçe & Hibe Yöntemi",
        severity: "error",
        titleTr: `${draft.actionCode} için geçersiz götürü hibe tutarı`,
        detailTr: `Yalnızca ${validTiers.map((t) => t.toLocaleString("tr-TR") + " EUR").join(" veya ")} paketlerinden biri seçilebilir.`,
      });
    } else {
      const totalShare = draft.workPackages.reduce(
        (acc, w) => acc + (Number(w.allocatedSharePercent) || 0),
        0
      );
      if (Math.abs(totalShare - 100) > 1) {
        results.push({
          id: "lumpsum-wp-share",
          categoryTr: "Bütçe & Hibe Yöntemi",
          severity: "error",
          titleTr: `İş paketleri bütçe dağılımı %100 değil (%${totalShare})`,
          detailTr:
            "Götürü hibeli (lump sum) projelerde iş paketlerinin bütçe payları toplamı seçilen paketin %100'üne eşit olmalıdır.",
        });
      } else {
        const wp1 = draft.workPackages[0];
        if (
          draft.actionCode === "KA220-SCH" &&
          wp1 &&
          wp1.allocatedSharePercent > 20
        ) {
          results.push({
            id: "ka220-management-cap",
            categoryTr: "Bütçe & Hibe Yöntemi",
            severity: "warning",
            titleTr: `Proje Yönetimi (${wp1.code}) bütçe payı yüksek (%${wp1.allocatedSharePercent})`,
            detailTr:
              "KA220-SCH değerlendirmesinde yönetim iş paketi payının toplam bütçenin %20'sini aşmaması beklenir.",
          });
        } else {
          results.push({
            id: "lumpsum-ok",
            categoryTr: "Bütçe & Hibe Yöntemi",
            severity: "ok",
            titleTr: `Sabit hibe (${draft.selectedLumpSumEur.toLocaleString("tr-TR")} EUR) ve iş paketi dağılımı tutarlı`,
            detailTr: "İş paketleri toplamı %100 ile dengelendi.",
          });
        }
      }
    }
  } else {
    // KA122-SCH / KA121-VET Unit Cost kontrolleri
    const p = draft.ka122UnitParams;
    const totalPax = p.learnerParticipants + p.staffParticipants;
    if (draft.actionCode === "KA122-SCH" && totalPax > 30) {
      results.push({
        id: "ka122-max-30-pax",
        categoryTr: "Bütçe & Hibe Yöntemi",
        severity: "warning",
        titleTr: `KA122-SCH katılımcı üst sınırı (30 kişi) aşılıyor (${totalPax} kişi)`,
        detailTr:
          "Kısa dönemli KA122-SCH projelerinde en fazla 30 hareketlilik katılımcısı hibelendirilir (refakatçiler ve hazırlık ziyaretleri hariç kuralları rehberden kontrol edin).",
      });
    }
    if (p.jobShadowingSameMentorConcurrent > 2) {
      results.push({
        id: "ka1-job-shadowing-2026",
        categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
        severity: "error",
        titleTr: "2026 İşbaşı Gözlem (Job Shadowing) eşzamanlı katılımcı kuralı ihlali",
        detailTr:
          "2026 Program Rehberi kuralına göre aynı mentoru aynı anda en fazla 2 personel gözlemleyebilir.",
      });
    } else {
      results.push({
        id: "ka1-unitcost-ok",
        categoryTr: "Bütçe & Hibe Yöntemi",
        severity: "ok",
        titleTr: `${draft.actionCode} birim maliyet parametreleri rehber sınırlarıyla uyumlu`,
        detailTr: `${totalPax} toplam katılımcı ve ${p.isGreenTravel ? "Yeşil Seyahat" : "Standart Seyahat"} katsayısı uygulandı.`,
      });
    }
  }

  // 6. Anlatı alanları, yaygınlaştırma, sürdürülebilirlik, risk ve bütçe gerekçesi
  const narrativeChecks: {
    value: string;
    minLen: number;
    label: string;
    cat: ConsistencyCheckItem["categoryTr"];
  }[] = [
    {
      value: draft.needsAnalysis,
      minLen: 80,
      label: "İhtiyaç analizi",
      cat: "Hedef, Faaliyet & Gösterge Uyumu",
    },
    {
      value: draft.objectives,
      minLen: 80,
      label: "Proje hedefleri",
      cat: "Hedef, Faaliyet & Gösterge Uyumu",
    },
    {
      value: draft.disseminationPlan,
      minLen: 70,
      label: "Yaygınlaştırma planı",
      cat: "Yaygınlaştırma, Sürdürülebilirlik & Risk",
    },
    {
      value: draft.sustainabilityPlan,
      minLen: 70,
      label: "Sürdürülebilirlik planı",
      cat: "Yaygınlaştırma, Sürdürülebilirlik & Risk",
    },
    {
      value: draft.riskMitigation,
      minLen: 60,
      label: "Risk ve kalite önlemleri",
      cat: "Yaygınlaştırma, Sürdürülebilirlik & Risk",
    },
    {
      value: draft.budgetJustification,
      minLen: 60,
      label: "Bütçe ve maliyet-etkinlik gerekçesi",
      cat: "Bütçe & Hibe Yöntemi",
    },
  ];

  const weakFields = narrativeChecks.filter(
    (n) => !n.value || n.value.trim().length < n.minLen
  );
  if (weakFields.length > 0) {
    results.push({
      id: "narrative-completeness",
      categoryTr: "Yaygınlaştırma, Sürdürülebilirlik & Risk",
      severity: "warning",
      titleTr: `${weakFields.length} teknik bölümde açıklama derinliği artırılmalı`,
      detailTr: `Geliştirilmesi önerilen alanlar: ${weakFields.map((w) => w.label).join(", ")}.`,
    });
  } else {
    results.push({
      id: "narrative-completeness-ok",
      categoryTr: "Yaygınlaştırma, Sürdürülebilirlik & Risk",
      severity: "ok",
      titleTr: "İhtiyaç, hedef, yaygınlaştırma, sürdürülebilirlik ve risk bölümleri dolu",
      detailTr: "Tüm temel anlatı blokları asgari uzunluk eşiğini karşılıyor.",
    });
  }

  const unresolvedPlaceholders = extractVerificationPlaceholders(draft);
  if (unresolvedPlaceholders.length > 0) {
    results.push({
      id: "unresolved-verification-placeholders",
      categoryTr: "Kaynak & Çağrı Sürüm Doğrulaması",
      severity: "warning",
      titleTr: `${unresolvedPlaceholders.length} adet doğrulanmamış YZ yer tutucusu bulunuyor`,
      detailTr: `AB portalına aktarmadan önce kurumunuza özgü verilerle doldurulmalı: ${unresolvedPlaceholders
        .slice(0, 3)
        .map((u) => u.placeholder)
        .join(", ")}`,
    });
  }

  return results;
}
