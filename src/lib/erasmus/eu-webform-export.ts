import {
  ProjectPreparationDraft,
  calculateKa1OfficialBudgetBreakdown,
  runConsistencyChecks,
} from "./consistency";
import { getActionRuleSpec, isKa1MobilityAction } from "./rules";

export interface EuWebformExportEnvelope {
  exportedAt: string;
  schemaVersion: "euWebformSchemaV1";
  sourceReference: string;
  notice: string;
  euWebformPayload: {
    context: {
      actionCode: string;
      callYear: number;
      callRound: "R1" | "R2";
      field: string;
      projectTitle: string;
      projectTitleEn: string;
      acronym?: string;
      startDate: string; // YYYY-MM-DD
      startDateEu: string; // dd/mm/yyyy
      durationMonths: number;
      endDate: string; // YYYY-MM-DD
      endDateEu: string; // dd/mm/yyyy
      nationalAgencyCode: string;
      applicationLanguage: string;
      accreditationCode?: string;
      ka1ProjectType?: "individual_organisation" | "mobility_consortium_coordinator";
      selectedLumpSumEur?: number;
      priorityTheme: string;
      secondaryPriority: string;
      targetAgeGroup: string;
    };
    participatingOrganisations: {
      organisations: ProjectPreparationDraft["partners"];
      applicantWebsite: string;
      hasSupportingOrganisations?: boolean;
      supportingOrganisationsNote?: string;
    };
    background: ProjectPreparationDraft["backgroundProfile"];
    projectObjectives: {
      needsAndChallenges: string;
      objectivesList: ProjectPreparationDraft["objectiveItems"];
      topics: string[];
    };
    relevance?: {
      priorityTheme: string;
      secondaryPriority: string;
      priorityAlignment: string;
      europeanAddedValue: string;
      evidenceBaseline: string;
      participantProfile: string;
      barriersAndInclusion: string;
      consultedStakeholders: string;
      applicantProfileAndExperience: string;
    };
    cooperation?: {
      cooperationGovernance: string;
      riskMitigation: string;
      safeguardingAndDataProtection: string;
      greenAndDigitalPractices: string;
    };
    activities:
      | ProjectPreparationDraft["mobilityFlows"]
      | ProjectPreparationDraft["workPackages"];
    activitiesAndMethodology: string;
    budget:
      | ReturnType<typeof calculateKa1OfficialBudgetBreakdown>
      | {
          model: "lump_sum";
          selectedLumpSumEur: number;
          totalWpSharePct: number;
          budgetJustification: string;
        };
    budgetJustification: string;
    exceptionalCosts: ProjectPreparationDraft["exceptionalCosts"];
    naRequestedFinancialGuarantee: boolean;
    qualityStandards: {
      readConfirmed: boolean;
      evaluationAgreed: boolean;
    };
    followUp: ProjectPreparationDraft["followUp"];
    impact?: {
      evaluationRecognition: string;
      disseminationPlan: string;
      sustainabilityPlan: string;
      objectives: string;
      smartIndicators: string;
    };
    projectSummary: ProjectPreparationDraft["summaryParts"];
    applicationConditions: ProjectPreparationDraft["applicationConditions"];
    preSubmissionChecklist: ProjectPreparationDraft["preSubmissionChecklist"];
  };
  draft: ProjectPreparationDraft;
  consistencyChecks: ReturnType<typeof runConsistencyChecks>;
}

function isoToEuDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || "").trim());
  if (!m) return iso || "";
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function computeProjectEndDateIso(
  startDateIso: string,
  durationMonths: number
): string {
  if (!startDateIso) return "";
  const d = new Date(`${startDateIso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  d.setMonth(d.getMonth() + Math.max(1, Number(durationMonths) || 12));
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function buildEuWebformExportEnvelope(
  draft: ProjectPreparationDraft
): EuWebformExportEnvelope {
  const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
  const isKa1 = isKa1MobilityAction(draft.actionCode);
  const endDateIso = computeProjectEndDateIso(
    draft.startDate,
    draft.durationMonths
  );
  const totalWpShare = (draft.workPackages || []).reduce(
    (acc, w) => acc + (Number(w.allocatedSharePercent) || 0),
    0
  );

  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: "euWebformSchemaV1",
    sourceReference: "webgate.ec.europa.eu/app-forms (af-ui-forms v4.4.1-10)",
    notice:
      "ErasMoveL Başvuru Hazırlık Taslağı — AB portalına otomatik gönderilmez; Chrome/Edge eklentisi yalnızca taslak alanlarını doldurur, 'Submit Application' butonuna asla tıklamaz.",
    euWebformPayload: {
      context: {
        actionCode: draft.actionCode,
        callYear: draft.callYear,
        callRound: draft.callRound,
        field: spec.sectorTr,
        projectTitle: (draft.title || "").slice(0, 250),
        projectTitleEn: (draft.titleEn || "").slice(0, 250),
        acronym: isKa1 ? undefined : draft.acronym,
        startDate: draft.startDate,
        startDateEu: isoToEuDate(draft.startDate),
        durationMonths: draft.durationMonths,
        endDate: endDateIso,
        endDateEu: isoToEuDate(endDateIso),
        nationalAgencyCode: draft.nationalAgencyCode,
        applicationLanguage: draft.applicationLanguage,
        accreditationCode: draft.accreditationCode || undefined,
        ka1ProjectType: isKa1 ? draft.ka1ProjectType : undefined,
        selectedLumpSumEur: isKa1 ? undefined : draft.selectedLumpSumEur,
        priorityTheme: draft.priorityTheme,
        secondaryPriority: draft.secondaryPriority,
        targetAgeGroup: draft.targetAgeGroup,
      },
      participatingOrganisations: {
        organisations: isKa1
          ? draft.partners.filter((p) => p.role === "applicant_coordinator")
          : draft.partners,
        applicantWebsite: draft.applicantWebsite || "",
        hasSupportingOrganisations: isKa1
          ? draft.hasSupportingOrganisations
          : undefined,
        supportingOrganisationsNote: isKa1
          ? draft.supportingOrganisationsNote
          : undefined,
      },
      background: draft.backgroundProfile,
      projectObjectives: {
        needsAndChallenges: draft.needsAnalysis,
        objectivesList: draft.objectiveItems,
        topics: draft.selectedTopics.slice(0, 3),
      },
      relevance: isKa1
        ? undefined
        : {
            priorityTheme: draft.priorityTheme,
            secondaryPriority: draft.secondaryPriority,
            priorityAlignment: draft.priorityAlignment,
            europeanAddedValue: draft.europeanAddedValue,
            evidenceBaseline: draft.evidenceBaseline,
            participantProfile: draft.participantProfile,
            barriersAndInclusion: draft.barriersAndInclusion,
            consultedStakeholders: draft.consultedStakeholders,
            applicantProfileAndExperience: draft.applicantProfileAndExperience,
          },
      cooperation: isKa1
        ? undefined
        : {
            cooperationGovernance: draft.cooperationGovernance,
            riskMitigation: draft.riskMitigation,
            safeguardingAndDataProtection: draft.safeguardingAndDataProtection,
            greenAndDigitalPractices: draft.greenAndDigitalPractices,
          },
      activities: isKa1 ? draft.mobilityFlows : draft.workPackages,
      activitiesAndMethodology: draft.activitiesAndMethodology,
      budget: isKa1
        ? calculateKa1OfficialBudgetBreakdown(draft)
        : {
            model: "lump_sum",
            selectedLumpSumEur: draft.selectedLumpSumEur,
            totalWpSharePct: totalWpShare,
            budgetJustification: draft.budgetJustification,
          },
      budgetJustification: draft.budgetJustification,
      exceptionalCosts: draft.exceptionalCosts,
      naRequestedFinancialGuarantee: draft.naRequestedFinancialGuarantee,
      qualityStandards: {
        readConfirmed: draft.qualityStandardsReadConfirmed,
        evaluationAgreed: draft.qualityStandardsEvaluationAgreed,
      },
      followUp: draft.followUp,
      impact: isKa1
        ? undefined
        : {
            evaluationRecognition: draft.evaluationRecognition,
            disseminationPlan: draft.disseminationPlan,
            sustainabilityPlan: draft.sustainabilityPlan,
            objectives: draft.objectives,
            smartIndicators: draft.smartIndicators,
          },
      projectSummary: draft.summaryParts,
      applicationConditions: draft.applicationConditions,
      preSubmissionChecklist: draft.preSubmissionChecklist,
    },
    draft,
    consistencyChecks: runConsistencyChecks(draft),
  };
}

/**
 * ErasMoveL Chrome/Edge eklentisine (erasmovel-bridge.js) aktif proje verisini gönderir.
 * Eklenti yüklü değilse 1500 ms içinde zarifçe { delivered: false } döner.
 */
export function sendEnvelopeToEuExtension(
  envelope: EuWebformExportEnvelope,
  timeoutMs = 1500
): Promise<{ delivered: boolean; reason?: string }> {
  if (typeof window === "undefined") {
    return Promise.resolve({ delivered: false, reason: "ssr" });
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: { delivered: boolean; reason?: string }) => {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
      resolve(result);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== window) return;
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | { source?: string; type?: string; ok?: boolean; error?: string }
        | undefined;
      if (
        data?.source === "erasmovel-extension" &&
        data?.type === "ERASMOVEL_SYNC_EU_PAYLOAD_ACK"
      ) {
        if (data.ok) {
          finish({ delivered: true });
        } else {
          finish({
            delivered: false,
            reason: data.error || "extension_rejected",
          });
        }
      }
    };

    const timer = window.setTimeout(() => {
      finish({ delivered: false, reason: "extension_not_detected" });
    }, timeoutMs);

    window.addEventListener("message", onMessage);
    window.postMessage(
      {
        source: "erasmovel-web",
        type: "ERASMOVEL_SYNC_EU_PAYLOAD",
        payload: envelope,
      },
      window.location.origin
    );
  });
}

export function triggerEnvelopeJsonDownload(
  envelope: EuWebformExportEnvelope
): void {
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ErasMoveL_${envelope.euWebformPayload.context.actionCode}_${envelope.euWebformPayload.context.callYear}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
