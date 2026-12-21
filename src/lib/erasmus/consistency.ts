import {
  ActionCode,
  CallYear,
  KA1_COURSE_FEE_DAILY_EUR,
  KA1_COURSE_FEE_MAX_PER_PAX_EUR,
  KA1_INCLUSION_SUPPORT_ORG_UNIT_EUR,
  KA1_LINGUISTIC_SUPPORT_UNIT_EUR,
  KA1_PREPARATORY_VISIT_UNIT_EUR,
  Ka1ActivityTypeId,
  evaluateCountryEligibility,
  getActionRuleSpec,
  getKa1ActivityTypeSpec,
  isKa1MobilityAction,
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

/**
 * Resmî AB Webform (af-ui-forms v4.4.1-10) — Background bölümü
 * "Who are you as an organisation?" + Organisation size + Past participation
 */
export interface OfficialBackgroundProfile {
  isPublicBody: boolean;
  isNonProfit: boolean;
  organisationType: string;
  mainActivitiesAndProgrammes: string;
  learnerProfilesAndFewerOpportunities: string;
  yearsOfExperience: number;
  numberOfLearners: number;
  numberOfTeachingStaff: number;
  numberOfNonTeachingStaff: number;
  isNewcomer: boolean;
  isLessExperienced: boolean;
  isFirstTimeApplicant: boolean;
  pastParticipationComments: string;
}

/**
 * Resmî AB Webform — Project Objectives: List of objectives (Objective 1..N)
 */
export interface OfficialObjectiveItem {
  id: string;
  title: string; // max 250 chars
  explanation: string; // max 3000 chars
  measuringSuccess: string; // max 3000 chars
}

/**
 * Resmî AB Webform — Activities: Mobility Flow + 5 Description sorusu
 */
export interface OfficialMobilityFlow {
  id: string;
  flowCode: string; // Örn: JOBSH-01, COURS-01, GRP-01
  activityType: Ka1ActivityTypeId;
  destinationCountryIso2: string;
  participantsCount: number;
  durationDays: number;
  travelDays: number; // 0..6 (0 -> hesaplanmamış taslak, standart 2, yeşil seyahat azami 6)
  accompanyingPersonsCount: number;
  accompanyingDurationDays: number;
  fewerOpportunitiesCount: number;
  blendedMobility: boolean;
  greenTravel: boolean;
  nonTeachingStaffCount: number;
  travelDistanceBandId: string; // "none" | "10-99" | "100-499" | ... | "8000+"
  dailyIndividualRateEur: number;
  language: string;
  olsAvailableCount: number;
  preparatoryVisitParticipants: number;
  courseDaysPerParticipant: number;
  inclusionSupportParticipantsEur: number;
  inclusionSupportParticipantsNote: string;
  exceptionalExpensiveTravel: boolean;
  plannedContentAndProfiles: string;
  expectedLearningOutcomes: string;
  learningOutcomesEvaluation: string;
  linkedObjectiveIds: string[];
  hostingOrgSearchAndProfile: string;
}

/**
 * Resmî AB Webform — Budget > Exceptional costs
 */
export interface OfficialExceptionalCostItem {
  id: string;
  costType: "visa_residence_medical" | "expensive_travel" | "financial_guarantee";
  flowCode: string;
  destinationCountryIso2: string;
  supportedPersonsCount: number;
  descriptionAndJustification: string;
  eligibleCostsEur: number;
  supportRatePct: 80 | 100;
}

/**
 * Resmî AB Webform — Follow-up (6 tam soru)
 */
export interface OfficialFollowUpAnswers {
  basicPrinciplesContribution: string;
  projectTeamAndDivisionOfTasks: string;
  integrationIntoRegularWork: string;
  shareWithinOrganisation: string;
  shareWithOtherOrgsAndPublic: string;
  publiclyAcknowledgeEuFunding: string;
}

/**
 * Resmî AB Webform — Project summary (i. Background, ii. Objectives, iii. Results × TR/EN)
 */
export interface OfficialSummaryParts {
  backgroundTr: string;
  backgroundEn: string;
  objectivesTr: string;
  objectivesEn: string;
  resultsTr: string;
  resultsEn: string;
}

/**
 * Resmî AB Webform — Application conditions (7 yasal onay kutusu)
 */
export interface OfficialApplicationConditions {
  euValuesAdherence: boolean;
  euValuesEvaluationAgreed: boolean;
  noEuSanctions: boolean;
  noRussianOwnership: boolean;
  originalContentAuthored: boolean;
  noExternalPaidDrafting: boolean;
  dataProtectionAcknowledged: boolean;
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
  // --- Resmî AB Webform (af-ui-forms v4.4.1-10) Yapısal Alanları ---
  ka1ProjectType: "individual_organisation" | "mobility_consortium_coordinator";
  applicantWebsite: string;
  hasSupportingOrganisations: boolean;
  supportingOrganisationsNote: string;
  backgroundProfile: OfficialBackgroundProfile;
  objectiveItems: OfficialObjectiveItem[];
  selectedTopics: string[];
  mobilityFlows: OfficialMobilityFlow[];
  exceptionalCosts: OfficialExceptionalCostItem[];
  naRequestedFinancialGuarantee: boolean;
  qualityStandardsReadConfirmed: boolean;
  qualityStandardsEvaluationAgreed: boolean;
  followUp: OfficialFollowUpAnswers;
  summaryParts: OfficialSummaryParts;
  applicationConditions: OfficialApplicationConditions;
  // --- Özet / Geriye Dönük Senkron Metin Alanları ---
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
  fulfills_eligibility_criteria: false,
  all_relevant_fields_completed: false,
  correct_national_agency_chosen: false,
  correct_field_chosen: false,
  ors_documents_up_to_date: false,
};

export const DEFAULT_BACKGROUND_PROFILE: OfficialBackgroundProfile = {
  isPublicBody: true,
  isNonProfit: true,
  organisationType: "School/Institute/Educational centre – General education (secondary level)",
  mainActivitiesAndProgrammes: "",
  learnerProfilesAndFewerOpportunities: "",
  yearsOfExperience: 10,
  numberOfLearners: 0,
  numberOfTeachingStaff: 0,
  numberOfNonTeachingStaff: 0,
  isNewcomer: false,
  isLessExperienced: true,
  isFirstTimeApplicant: false,
  pastParticipationComments: "",
};

export const DEFAULT_FOLLOW_UP: OfficialFollowUpAnswers = {
  basicPrinciplesContribution: "",
  projectTeamAndDivisionOfTasks: "",
  integrationIntoRegularWork: "",
  shareWithinOrganisation: "",
  shareWithOtherOrgsAndPublic: "",
  publiclyAcknowledgeEuFunding: "",
};

export const DEFAULT_SUMMARY_PARTS: OfficialSummaryParts = {
  backgroundTr: "",
  backgroundEn: "",
  objectivesTr: "",
  objectivesEn: "",
  resultsTr: "",
  resultsEn: "",
};

export const DEFAULT_APPLICATION_CONDITIONS: OfficialApplicationConditions = {
  euValuesAdherence: false,
  euValuesEvaluationAgreed: false,
  noEuSanctions: false,
  noRussianOwnership: false,
  originalContentAuthored: false,
  noExternalPaidDrafting: false,
  dataProtectionAcknowledged: false,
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
  const legacyChecklist = base?.preSubmissionChecklist || {};
  return {
    titleEn: base?.titleEn ?? "",
    acronym: base?.acronym ?? "",
    callRound: base?.callRound === "R2" ? "R2" : "R1",
    applicationLanguage: base?.applicationLanguage ?? "TR",
    nationalAgencyCode: base?.nationalAgencyCode ?? "TR01",
    startDate: base?.startDate ?? "2026-09-01",
    accreditationCode: base?.accreditationCode ?? "",
    secondaryPriority: base?.secondaryPriority ?? "",
    ka1ProjectType:
      base?.ka1ProjectType === "mobility_consortium_coordinator"
        ? "mobility_consortium_coordinator"
        : "individual_organisation",
    applicantWebsite: base?.applicantWebsite ?? "",
    hasSupportingOrganisations: Boolean(base?.hasSupportingOrganisations),
    supportingOrganisationsNote: base?.supportingOrganisationsNote ?? "",
    backgroundProfile: {
      ...DEFAULT_BACKGROUND_PROFILE,
      ...(base?.backgroundProfile || {}),
    },
    objectiveItems: Array.isArray(base?.objectiveItems) ? base.objectiveItems : [],
    selectedTopics: Array.isArray(base?.selectedTopics)
      ? base.selectedTopics.slice(0, 3)
      : [],
    mobilityFlows: Array.isArray(base?.mobilityFlows) ? base.mobilityFlows : [],
    exceptionalCosts: Array.isArray(base?.exceptionalCosts)
      ? base.exceptionalCosts
      : [],
    naRequestedFinancialGuarantee: Boolean(base?.naRequestedFinancialGuarantee),
    qualityStandardsReadConfirmed: Boolean(base?.qualityStandardsReadConfirmed),
    qualityStandardsEvaluationAgreed: Boolean(
      base?.qualityStandardsEvaluationAgreed
    ),
    followUp: {
      ...DEFAULT_FOLLOW_UP,
      ...(base?.followUp || {}),
    },
    summaryParts: {
      ...DEFAULT_SUMMARY_PARTS,
      ...(base?.summaryParts || {}),
    },
    applicationConditions: {
      ...DEFAULT_APPLICATION_CONDITIONS,
      ...(base?.applicationConditions || {}),
    },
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
      fulfills_eligibility_criteria: Boolean(
        legacyChecklist.fulfills_eligibility_criteria ??
          legacyChecklist.eligibility_criteria_met
      ),
      all_relevant_fields_completed: Boolean(
        legacyChecklist.all_relevant_fields_completed ??
          legacyChecklist.all_mandatory_fields_completed
      ),
      correct_national_agency_chosen: Boolean(
        legacyChecklist.correct_national_agency_chosen ??
          legacyChecklist.no_double_eu_funding
      ),
      correct_field_chosen: Boolean(
        legacyChecklist.correct_field_chosen ??
          legacyChecklist.eligibility_criteria_met
      ),
      ors_documents_up_to_date: Boolean(
        legacyChecklist.ors_documents_up_to_date ??
          legacyChecklist.data_protection_notice_accepted
      ),
    },
    annexChecklist: {
      ...DEFAULT_ANNEX_CHECKLIST,
      ...(base?.annexChecklist || {}),
    },
  };
}

/**
 * Yapısal resmî alanlar doluysa, geriye dönük uyumlu özet/anlatı alanlarını otomatik doldurur veya senkronize eder.
 */
export function syncLegacyNarrativeFieldsFromOfficial(
  draft: ProjectPreparationDraft
): ProjectPreparationDraft {
  const next = { ...draft };

  // summaryParts -> summary & summaryEn
  const sp = next.summaryParts;
  if (
    sp &&
    (sp.backgroundTr.trim() || sp.objectivesTr.trim() || sp.resultsTr.trim())
  ) {
    next.summary = [
      sp.backgroundTr.trim() ? `Arka Plan: ${sp.backgroundTr.trim()}` : "",
      sp.objectivesTr.trim() ? `Hedefler: ${sp.objectivesTr.trim()}` : "",
      sp.resultsTr.trim() ? `Sonuçlar: ${sp.resultsTr.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }
  if (
    sp &&
    (sp.backgroundEn.trim() || sp.objectivesEn.trim() || sp.resultsEn.trim())
  ) {
    next.summaryEn = [
      sp.backgroundEn.trim() ? `Background: ${sp.backgroundEn.trim()}` : "",
      sp.objectivesEn.trim() ? `Objectives: ${sp.objectivesEn.trim()}` : "",
      sp.resultsEn.trim() ? `Results: ${sp.resultsEn.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // objectiveItems -> objectives & smartIndicators
  if (next.objectiveItems.length > 0 && isKa1MobilityAction(next.actionCode)) {
    next.objectives = next.objectiveItems
      .map(
        (obj, idx) =>
          `Objective ${idx + 1}: ${obj.title}\nAçıklama: ${obj.explanation}\nBaşarı Ölçümü: ${obj.measuringSuccess}`
      )
      .join("\n\n");
    next.smartIndicators = next.objectiveItems
      .map((obj, idx) => `Hedef ${idx + 1} Ölçümü: ${obj.measuringSuccess}`)
      .filter((s) => s.trim().length > 18)
      .join(" | ");
  }

  // backgroundProfile -> applicantProfileAndExperience
  if (
    next.backgroundProfile &&
    (next.backgroundProfile.mainActivitiesAndProgrammes.trim() ||
      next.backgroundProfile.learnerProfilesAndFewerOpportunities.trim())
  ) {
    const bp = next.backgroundProfile;
    next.applicantProfileAndExperience = [
      bp.mainActivitiesAndProgrammes.trim(),
      bp.learnerProfilesAndFewerOpportunities.trim(),
      `Deneyim: ${bp.yearsOfExperience} yıl | Öğrenici: ${bp.numberOfLearners} | Eğitici/Öğretmen: ${bp.numberOfTeachingStaff} | Diğer Personel: ${bp.numberOfNonTeachingStaff}`,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // mobilityFlows -> activitiesAndMethodology & evaluationRecognition
  if (next.mobilityFlows.length > 0 && isKa1MobilityAction(next.actionCode)) {
    next.activitiesAndMethodology = next.mobilityFlows
      .map((f) => {
        const spec = getKa1ActivityTypeSpec(f.activityType);
        return `${f.flowCode} (${spec.labelEnByAction[next.actionCode] || spec.labelEnDefault} -> ${f.destinationCountryIso2}, ${f.participantsCount} katılımcı, ${f.durationDays} gün): ${f.plannedContentAndProfiles}`;
      })
      .join("\n\n");
    if (!next.evaluationRecognition.trim()) {
      next.evaluationRecognition = next.mobilityFlows
        .map((f) => `${f.flowCode}: ${f.learningOutcomesEvaluation}`)
        .filter((s) => s.length > 10)
        .join("\n\n");
    }
  }

  // followUp -> disseminationPlan, sustainabilityPlan, greenAndDigitalPractices, cooperationGovernance
  if (isKa1MobilityAction(next.actionCode) && next.followUp) {
    const fu = next.followUp;
    const dissem = [
      fu.shareWithinOrganisation.trim()
        ? `Kurum İçi: ${fu.shareWithinOrganisation.trim()}`
        : "",
      fu.shareWithOtherOrgsAndPublic.trim()
        ? `Diğer Kurumlar ve Kamuoyu: ${fu.shareWithOtherOrgsAndPublic.trim()}`
        : "",
      fu.publiclyAcknowledgeEuFunding.trim()
        ? `AB Görünürlüğü: ${fu.publiclyAcknowledgeEuFunding.trim()}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    if (dissem) next.disseminationPlan = dissem;
    if (fu.integrationIntoRegularWork.trim()) {
      next.sustainabilityPlan = fu.integrationIntoRegularWork.trim();
    }
    if (fu.basicPrinciplesContribution.trim()) {
      next.greenAndDigitalPractices = fu.basicPrinciplesContribution.trim();
    }
    if (fu.projectTeamAndDivisionOfTasks.trim()) {
      next.cooperationGovernance = fu.projectTeamAndDivisionOfTasks.trim();
    }
  }

  // selectedTopics -> priorityTheme
  if (next.selectedTopics.length > 0 && !next.priorityTheme.trim()) {
    next.priorityTheme = next.selectedTopics.join(" · ");
  }

  return next;
}

export function normalizeProjectDraft(
  partial: Partial<ProjectPreparationDraft>,
  fallback: ProjectPreparationDraft
): ProjectPreparationDraft {
  const merged = { ...fallback, ...partial };
  const normalized: ProjectPreparationDraft = {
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
  return syncLegacyNarrativeFieldsFromOfficial(normalized);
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

export interface Ka1FlowBudgetRow {
  flowId: string;
  flowCode: string;
  activityType: Ka1ActivityTypeId;
  activityLabelEn: string;
  activityLabelTr: string;
  destinationCountryIso2: string;
  participantsCount: number;
  organisationalSupportEur: number;
  travelEur: number;
  individualSupportEur: number;
  courseFeesEur: number;
  linguisticSupportEur: number;
  preparatoryVisitsEur: number;
  inclusionSupportOrgsEur: number;
  inclusionSupportParticipantsEur: number;
  exceptionalCostsEur: number;
  totalEur: number;
}

export interface Ka1OfficialBudgetBreakdown {
  rows: Ka1FlowBudgetRow[];
  organisationalSupportEur: number;
  travelEur: number;
  individualSupportEur: number;
  courseFeesEur: number;
  linguisticSupportEur: number;
  preparatoryVisitsEur: number;
  inclusionSupportOrgsEur: number;
  inclusionSupportParticipantsEur: number;
  exceptionalCostsEur: number;
  totalParticipantsCount: number;
  totalEur: number;
}

/**
 * Resmî AB Webform (af-ui-forms v4.4.1-10) 7+1 Bütçe Özeti Hesaplayıcısı
 * KA122-ADU-204D7314 PDF s. 14–21 ile kuruşu kuruşuna eşleşir:
 *  - Job-shadowing / Teaching / Individual learner: Organisational support = 350 €/kişi
 *  - Courses / Group learners / Invited experts / Hosting teachers: Organisational support = 100 €/kişi
 *  - Course fees (Courses only): 80 €/gün, katılımcı başı azami 800 €
 *  - Linguistic support: max(0, participants - olsAvailableCount) * 150 €
 *  - Preparatory visits: preparatoryVisitParticipants * 680 €
 *  - Inclusion support for organisations: fewerOpportunitiesCount * 125 €
 */
export function calculateKa1OfficialBudgetBreakdown(
  draft: ProjectPreparationDraft
): Ka1OfficialBudgetBreakdown {
  const spec = getActionRuleSpec(
    isKa1MobilityAction(draft.actionCode) ? draft.actionCode : "KA122-ADU",
    draft.callYear
  );
  const travelBands = spec.unitCostReference?.travelBands || [];

  const rows: Ka1FlowBudgetRow[] = (draft.mobilityFlows || []).map((flow) => {
    const actSpec = getKa1ActivityTypeSpec(flow.activityType);
    const pax = Math.max(0, Math.round(Number(flow.participantsCount) || 0));
    const days = Math.max(0, Math.round(Number(flow.durationDays) || 0));
    const travelDays = Math.max(0, Math.min(6, Math.round(Number(flow.travelDays) || 0)));
    const accPax = Math.max(0, Math.round(Number(flow.accompanyingPersonsCount) || 0));
    const accDays = Math.max(0, Math.round(Number(flow.accompanyingDurationDays) || 0));
    const fewerOpp = Math.max(0, Math.min(pax, Math.round(Number(flow.fewerOpportunitiesCount) || 0)));
    const olsAvail = Math.max(0, Math.min(pax, Math.round(Number(flow.olsAvailableCount) || 0)));
    const prepPax = Math.max(0, Math.round(Number(flow.preparatoryVisitParticipants) || 0));
    const dailyRate = Math.max(0, Number(flow.dailyIndividualRateEur) || 0);
    const courseDays = Math.max(0, Math.round(Number(flow.courseDaysPerParticipant) || 0));

    const organisationalSupportEur = pax * actSpec.orgSupportEurPerPax;

    let travelEur = 0;
    if (
      flow.travelDistanceBandId &&
      flow.travelDistanceBandId !== "none" &&
      !flow.exceptionalExpensiveTravel
    ) {
      const band = travelBands.find((b) => b.bandId === flow.travelDistanceBandId);
      if (band) {
        const unit = flow.greenTravel ? band.greenEur : band.standardEur;
        travelEur = (pax + accPax) * unit;
      }
    }

    const individualSupportEur =
      dailyRate <= 0
        ? 0
        : Math.round(
            (pax * (days + travelDays) + accPax * (accDays + travelDays)) *
              dailyRate
          );

    const courseFeesEur =
      flow.activityType === "courses_training"
        ? pax *
          Math.min(
            KA1_COURSE_FEE_MAX_PER_PAX_EUR,
            courseDays * KA1_COURSE_FEE_DAILY_EUR
          )
        : 0;

    const linguisticSupportEur =
      Math.max(0, pax - olsAvail) * KA1_LINGUISTIC_SUPPORT_UNIT_EUR;

    const preparatoryVisitsEur = prepPax * KA1_PREPARATORY_VISIT_UNIT_EUR;

    const inclusionSupportOrgsEur =
      fewerOpp * KA1_INCLUSION_SUPPORT_ORG_UNIT_EUR;

    const inclusionSupportParticipantsEur = Math.max(
      0,
      Math.round(Number(flow.inclusionSupportParticipantsEur) || 0)
    );

    const flowExceptionalEur = (draft.exceptionalCosts || [])
      .filter((c) => c.flowCode === flow.flowCode)
      .reduce(
        (sum, c) =>
          sum +
          Math.round(
            Math.max(0, Number(c.eligibleCostsEur) || 0) *
              ((c.supportRatePct || 80) / 100)
          ),
        0
      );

    const totalEur =
      organisationalSupportEur +
      travelEur +
      individualSupportEur +
      courseFeesEur +
      linguisticSupportEur +
      preparatoryVisitsEur +
      inclusionSupportOrgsEur +
      inclusionSupportParticipantsEur +
      flowExceptionalEur;

    return {
      flowId: flow.id,
      flowCode: flow.flowCode,
      activityType: flow.activityType,
      activityLabelEn:
        actSpec.labelEnByAction[draft.actionCode] || actSpec.labelEnDefault,
      activityLabelTr:
        actSpec.labelTrByAction[draft.actionCode] || actSpec.labelTrDefault,
      destinationCountryIso2: flow.destinationCountryIso2,
      participantsCount: pax,
      organisationalSupportEur,
      travelEur,
      individualSupportEur,
      courseFeesEur,
      linguisticSupportEur,
      preparatoryVisitsEur,
      inclusionSupportOrgsEur,
      inclusionSupportParticipantsEur,
      exceptionalCostsEur: flowExceptionalEur,
      totalEur,
    };
  });

  // Herhangi bir akışa bağlanmamış istisnai giderler (örn. mali teminat)
  const unmatchedExceptionalEur = (draft.exceptionalCosts || [])
    .filter((c) => !rows.some((r) => r.flowCode === c.flowCode))
    .reduce(
      (sum, c) =>
        sum +
        Math.round(
          Math.max(0, Number(c.eligibleCostsEur) || 0) *
            ((c.supportRatePct || 80) / 100)
        ),
      0
    );

  const organisationalSupportEur = rows.reduce((s, r) => s + r.organisationalSupportEur, 0);
  const travelEur = rows.reduce((s, r) => s + r.travelEur, 0);
  const individualSupportEur = rows.reduce((s, r) => s + r.individualSupportEur, 0);
  const courseFeesEur = rows.reduce((s, r) => s + r.courseFeesEur, 0);
  const linguisticSupportEur = rows.reduce((s, r) => s + r.linguisticSupportEur, 0);
  const preparatoryVisitsEur = rows.reduce((s, r) => s + r.preparatoryVisitsEur, 0);
  const inclusionSupportOrgsEur = rows.reduce((s, r) => s + r.inclusionSupportOrgsEur, 0);
  const inclusionSupportParticipantsEur = rows.reduce(
    (s, r) => s + r.inclusionSupportParticipantsEur,
    0
  );
  const exceptionalCostsEur =
    rows.reduce((s, r) => s + r.exceptionalCostsEur, 0) + unmatchedExceptionalEur;
  const totalParticipantsCount = rows.reduce((s, r) => s + r.participantsCount, 0);
  const totalEur =
    organisationalSupportEur +
    travelEur +
    individualSupportEur +
    courseFeesEur +
    linguisticSupportEur +
    preparatoryVisitsEur +
    inclusionSupportOrgsEur +
    inclusionSupportParticipantsEur +
    exceptionalCostsEur;

  return {
    rows,
    organisationalSupportEur,
    travelEur,
    individualSupportEur,
    courseFeesEur,
    linguisticSupportEur,
    preparatoryVisitsEur,
    inclusionSupportOrgsEur,
    inclusionSupportParticipantsEur,
    exceptionalCostsEur,
    totalParticipantsCount,
    totalEur,
  };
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
  if (Array.isArray(draft.mobilityFlows) && draft.mobilityFlows.length > 0) {
    const official = calculateKa1OfficialBudgetBreakdown(draft);
    return {
      travelEur: official.travelEur,
      individualSupportEur: official.individualSupportEur,
      orgSupportEur:
        official.organisationalSupportEur +
        official.preparatoryVisitsEur +
        official.courseFeesEur,
      linguisticEur: official.linguisticSupportEur,
      inclusionEur:
        official.inclusionSupportOrgsEur +
        official.inclusionSupportParticipantsEur +
        official.exceptionalCostsEur,
      totalEur: official.totalEur,
    };
  }

  const targetCode = isKa1MobilityAction(draft.actionCode)
    ? draft.actionCode
    : "KA122-SCH";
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
    spec.unitCostReference?.organizationalSupportPerParticipantEur ?? 350;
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

  // 2b. Resmî Context başlık karakter sınırı (250 karakter — webgate.ec.europa.eu)
  if ((draft.title || "").length > 250 || (draft.titleEn || "").length > 250) {
    results.push({
      id: "context-title-length",
      categoryTr: "Kaynak & Çağrı Sürüm Doğrulaması",
      severity: "error",
      titleTr: "Proje başlığı AB portal 250 karakter sınırını aşıyor",
      detailTr: `TR Başlık: ${(draft.title || "").length}/250, EN Başlık: ${(draft.titleEn || "").length}/250. Resmi Webform en fazla 250 karakter kabul eder.`,
    });
  }

  // 2c. Resmî Topic seçimi (en fazla 3 konu)
  if (draft.selectedTopics.length === 0) {
    results.push({
      id: "topics-missing",
      categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
      severity: "warning",
      titleTr: "Resmî proje konusu (Topics) seçilmedi",
      detailTr: "AB Webformunda 'What topics are you going to work on in your project?' alanı için 1–3 konu seçilmesi zorunludur.",
    });
  } else if (draft.selectedTopics.length > 3) {
    results.push({
      id: "topics-overflow",
      categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
      severity: "error",
      titleTr: "En fazla 3 resmî konu (Topic) seçilebilir",
      detailTr: `Şu anda ${draft.selectedTopics.length} konu seçili. AB portalı en fazla 3 konuya izin verir.`,
    });
  }

  // 3. Ortaklık, OID ve Ülke uygunluğu kontrolü
  const isKa1 = isKa1MobilityAction(draft.actionCode);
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
    // KA1 bireysel başvuruda sadece başvuru sahibi OID zorunludur
    if (isKa1 && partner.role !== "applicant_coordinator") continue;
    if (!/^E\d{8}$/i.test(partner.oid.trim())) {
      missingOids.push(partner.orgName || "İsimsiz Kurum");
    }
    if (!isKa1 && (!partner.assignedResponsibility || partner.assignedResponsibility.trim().length < 12)) {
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
      !isKa1 &&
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

  if (isKa1) {
    const extraNonApplicantRows = draft.partners.filter(
      (p) => p.role !== "applicant_coordinator"
    );
    if (extraNonApplicantRows.length > 0 && draft.ka1ProjectType === "individual_organisation") {
      results.push({
        id: "ka1-extra-partners-warning",
        categoryTr: "Ülke & Ortaklık Uygunluğu",
        severity: "warning",
        titleTr: "KA1 Participating organisations alanında ek kurum satırı bulunuyor",
        detailTr:
          "Resmî AB Webformunda KA122 bireysel başvurularında yalnızca başvuru sahibi kurum OID'si yer alır; ev sahibi kurumlar bu bölüme eklenmez, hedef ülkeler Activities akışlarında belirtilir.",
      });
    }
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
    if (draft.mobilityFlows.length === 0) {
      results.push({
        id: "ka1-flows-missing",
        categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
        severity: "warning",
        titleTr: "Henüz hareketlilik akışı (Mobility Flow) eklenmedi",
        detailTr: `${draft.actionCode} 'Activities' bölümünde en az 1 akış (örn. JOBSH-01, COURS-01 veya GRP-01) ve hedef ülke tanımlanmalıdır.`,
      });
    } else {
      const invalidDest = draft.mobilityFlows.filter((f) => {
        const elig = evaluateCountryEligibility(
          f.destinationCountryIso2,
          draft.actionCode,
          draft.callYear
        );
        return !elig || (!elig.canBeFullPartner && !elig.canBeConditionalHostOrPartner);
      });
      if (invalidDest.length > 0) {
        results.push({
          id: "ka1-invalid-dest",
          categoryTr: "Ülke & Ortaklık Uygunluğu",
          severity: "warning",
          titleTr: "Bazı hareketlilik akışlarının hedef ülkesi doğrulama gerektiriyor",
          detailTr: `${invalidDest.map((f) => `${f.flowCode} (${f.destinationCountryIso2})`).join(", ")} için Program Ülkesi uygunluğunu kontrol edin.`,
        });
      }
      const prepExceeded = draft.mobilityFlows.filter(
        (f) => f.preparatoryVisitParticipants > 3
      );
      if (prepExceeded.length > 0) {
        results.push({
          id: "ka1-prep-visit-limit",
          categoryTr: "Bütçe & Hibe Yöntemi",
          severity: "error",
          titleTr: "Hazırlık ziyareti katılımcı sınırı (3 kişi) aşıldı",
          detailTr: `${prepExceeded.map((f) => f.flowCode).join(", ")} akışında hazırlık ziyareti için en fazla 3 kişi girilebilir (680 €/kişi).`,
        });
      }
      results.push({
        id: "ka1-hosting-ok",
        categoryTr: "Ülke & Ortaklık Uygunluğu",
        severity: "ok",
        titleTr: `Tek başvuru sahibi + ${draft.mobilityFlows.length} hareketlilik akışı yapısı resmî şemaya uygun`,
        detailTr: `${draft.actionCode} Participating organisations alanında yalnızca başvuru sahibi OID tutulur; hedef ülkeler akış bazlı izlenir.`,
      });
    }

    // Objective items kontrolü
    if (draft.objectiveItems.length === 0) {
      results.push({
        id: "ka1-objectives-missing",
        categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
        severity: "warning",
        titleTr: "Project objectives — List of objectives henüz boş",
        detailTr: "Resmî Webformda en az 1 Objective (Title, Explanation, Measuring success) kartı doldurulmalıdır.",
      });
    } else {
      const incompleteObjs = draft.objectiveItems.filter(
        (o) => !o.title.trim() || !o.explanation.trim() || !o.measuringSuccess.trim()
      );
      if (incompleteObjs.length > 0) {
        results.push({
          id: "ka1-objectives-incomplete",
          categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
          severity: "warning",
          titleTr: `${incompleteObjs.length} hedef kartında eksik alan var`,
          detailTr: "Her Objective için Title, Explanation ve Measuring success alanları eksiksiz doldurulmalıdır.",
        });
      } else {
        results.push({
          id: "ka1-objectives-ok",
          categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
          severity: "ok",
          titleTr: `${draft.objectiveItems.length} yapılandırılmış proje hedefi (Objective) eksiksiz`,
          detailTr: "Title, Explanation ve Measuring success alanları tamamlandı.",
        });
      }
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
    // KA122-SCH / KA122-ADU / KA121-VET Unit Cost kontrolleri
    const hasFlows = Array.isArray(draft.mobilityFlows) && draft.mobilityFlows.length > 0;
    const totalPax = hasFlows
      ? draft.mobilityFlows.reduce((sum, f) => sum + (Number(f.participantsCount) || 0), 0)
      : draft.ka122UnitParams.learnerParticipants +
        draft.ka122UnitParams.staffParticipants;
    const isShortTermKa122 =
      draft.actionCode === "KA122-SCH" || draft.actionCode === "KA122-ADU";

    if (isShortTermKa122 && totalPax > 30) {
      results.push({
        id: "ka122-max-30-pax",
        categoryTr: "Bütçe & Hibe Yöntemi",
        severity: "warning",
        titleTr: `${draft.actionCode} katılımcı üst sınırı (30 kişi) aşılıyor (${totalPax} kişi)`,
        detailTr:
          "Kısa dönemli KA122 projelerinde en fazla 30 hareketlilik katılımcısı hibelendirilir (refakatçiler ve hazırlık ziyaretleri hariç).",
      });
    }
    if (!hasFlows && draft.ka122UnitParams.jobShadowingSameMentorConcurrent > 2) {
      results.push({
        id: "ka1-job-shadowing-2026",
        categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
        severity: "error",
        titleTr: "2026 İşbaşı Gözlem (Job Shadowing) eşzamanlı katılımcı kuralı ihlali",
        detailTr:
          "2026 Program Rehberi kuralına göre aynı mentoru aynı anda en fazla 2 personel gözlemleyebilir.",
      });
    } else {
      const breakdown = calculateKa1OfficialBudgetBreakdown(draft);
      results.push({
        id: "ka1-unitcost-ok",
        categoryTr: "Bütçe & Hibe Yöntemi",
        severity: "ok",
        titleTr: `${draft.actionCode} birim maliyet parametreleri rehber sınırlarıyla uyumlu`,
        detailTr: hasFlows
          ? `${totalPax} toplam katılımcı, ${draft.mobilityFlows.length} hareketlilik akışı, hesaplanan tahmini toplam: ${breakdown.totalEur.toLocaleString("tr-TR")} EUR.`
          : `${totalPax} toplam katılımcı ve ${draft.ka122UnitParams.isGreenTravel ? "Yeşil Seyahat" : "Standart Seyahat"} katsayısı uygulandı.`,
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
