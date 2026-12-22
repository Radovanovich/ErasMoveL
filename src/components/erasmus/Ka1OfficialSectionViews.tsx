"use client";

import React, { useMemo } from "react";
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import {
  OfficialExceptionalCostItem,
  OfficialMobilityFlow,
  OfficialObjectiveItem,
  ProjectPreparationDraft,
  calculateKa1OfficialBudgetBreakdown,
} from "@/lib/erasmus/consistency";
import {
  ERASMUS_COUNTRIES,
  ERASMUS_PROJECT_TOPICS,
  KA1_ACTIVITY_TYPES,
  KA1_COURSE_FEE_DAILY_EUR,
  KA1_COURSE_FEE_MAX_PER_PAX_EUR,
  KA1_INCLUSION_SUPPORT_ORG_UNIT_EUR,
  KA1_LINGUISTIC_SUPPORT_UNIT_EUR,
  KA1_PREPARATORY_VISIT_UNIT_EUR,
  Ka1ActivityTypeId,
  getActionRuleSpec,
  getKa1ActivityTypeSpec,
} from "@/lib/erasmus/rules";

const INPUT_CLASS =
  "w-full px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none";

const TEXTAREA_CLASS =
  "w-full px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none resize-y";

interface SectionProps {
  draft: ProjectPreparationDraft;
  onUpdateDraft: (patch: Partial<ProjectPreparationDraft>) => void;
}

function PortalLabel({
  tr,
  en,
  count,
  max,
}: {
  tr: string;
  en: string;
  count?: number;
  max?: number;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <span className="font-label text-label-md text-light-on-surface">
        {tr}{" "}
        <span className="font-mono text-[11px] font-normal text-light-on-surface-variant">
          ({en})
        </span>
      </span>
      {typeof count === "number" && typeof max === "number" && (
        <span
          className={`font-mono text-[11px] ${
            count > max
              ? "text-light-error font-bold"
              : "text-light-on-surface-variant"
          }`}
        >
          {Math.max(0, max - count)} kalan · {count}/{max}
        </span>
      )}
    </div>
  );
}

/**
 * KA1 Step 2 — Participating organisations (PDF s. 5–6 & screenshot 2)
 */
export function Ka1ParticipatingOrgsView({ draft, onUpdateDraft }: SectionProps) {
  const applicant =
    draft.partners.find((p) => p.role === "applicant_coordinator") ||
    draft.partners[0] || {
      id: "p-applicant",
      orgName: "",
      oid: "",
      countryIso2: "TR",
      city: "",
      role: "applicant_coordinator" as const,
      assignedResponsibility: "",
    };

  const updateApplicant = (patch: Partial<typeof applicant>) => {
    const updated = { ...applicant, ...patch, role: "applicant_coordinator" as const };
    onUpdateDraft({ partners: [updated] });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="p-3.5 rounded-sm bg-blue-50/70 border border-blue-200 text-body-sm text-blue-950">
        <strong>Resmî AB Webform Kuralı ({draft.actionCode}):</strong>{" "}
        <code>Participating organisations</code> bölümünde yalnızca{" "}
        <strong>başvuru sahibi kurumun OID numarası</strong> bulunur. Yurt dışı ev
        sahibi (hosting) kurumlar bu bölüme eklenmez; hedef ülkeler{" "}
        <strong>Activities</strong> bölümündeki hareketlilik akışlarına girilir.
      </div>

      <div className="p-4 rounded-sm border-2 border-light-primary-container bg-light-surface-container-low/40 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-2">
          <h3 className="font-headline text-title-md text-light-on-surface">
            Applicant organisation (Başvuru Sahibi Kurum)
          </h3>
          <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary">
            OID: {applicant.oid || "Eksik"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <PortalLabel tr="Organisation ID (OID) *" en="E + 8 digits" />
            <input
              type="text"
              value={applicant.oid}
              onChange={(e) => updateApplicant({ oid: e.target.value.toUpperCase() })}
              placeholder="Örn: E10055932"
              className={`${INPUT_CLASS} font-mono`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <PortalLabel tr="Legal name *" en="Resmî Kurum Adı" />
            <input
              type="text"
              value={applicant.orgName}
              onChange={(e) => updateApplicant({ orgName: e.target.value })}
              className={INPUT_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1">
            <PortalLabel tr="Country *" en="Ülke" />
            <select
              value={applicant.countryIso2}
              onChange={(e) => updateApplicant({ countryIso2: e.target.value })}
              className={INPUT_CLASS}
            >
              {ERASMUS_COUNTRIES.filter(
                (c) =>
                  c.baseCategory2026 === "eu_member_state" ||
                  c.baseCategory2026 === "third_country_associated"
              ).map((c) => (
                <option key={c.iso2} value={c.iso2}>
                  {c.nameTr} ({c.iso2})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <PortalLabel tr="City / Town" en="Şehir / İlçe" />
            <input
              type="text"
              value={applicant.city}
              onChange={(e) => updateApplicant({ city: e.target.value })}
              className={INPUT_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1 md:col-span-2">
            <PortalLabel tr="Website" en="Kurum Web Sitesi" />
            <input
              type="url"
              value={draft.applicantWebsite}
              onChange={(e) => onUpdateDraft({ applicantWebsite: e.target.value })}
              placeholder="https://..."
              className={INPUT_CLASS}
            />
          </label>
        </div>
      </div>

      <div className="p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-light-on-surface">
            My organisation plans to work with other supporting organisations that
            are not going to host our participants, but are going to help with the
            implementation of activities. *
          </span>
          <span className="text-[12px] text-light-on-surface-variant">
            Katılımcılarımıza ev sahipliği yapmayacak ancak projenin uygulanmasına
            idari/pratik destek verecek başka bir destekleyici kuruluşla çalışmayı
            planlıyor musunuz?
          </span>
          <select
            value={draft.hasSupportingOrganisations ? "yes" : "no"}
            onChange={(e) =>
              onUpdateDraft({ hasSupportingOrganisations: e.target.value === "yes" })
            }
            className={`${INPUT_CLASS} max-w-xs`}
          >
            <option value="no">No (Hayır)</option>
            <option value="yes">Yes (Evet)</option>
          </select>
        </label>

        {draft.hasSupportingOrganisations && (
          <label className="flex flex-col gap-1">
            <PortalLabel
              tr="Destekleyici Kuruluş Bilgisi ve Rolü"
              en="Supporting organisations OID & tasks"
            />
            <textarea
              rows={3}
              value={draft.supportingOrganisationsNote}
              onChange={(e) =>
                onUpdateDraft({ supportingOrganisationsNote: e.target.value })
              }
              placeholder="Kuruluş adı, OID numarası (E + 8 rakam) ve üstleneceği destek görevini yazın..."
              className={TEXTAREA_CLASS}
            />
          </label>
        )}
      </div>

      <div className="p-3.5 rounded-sm bg-amber-50/70 border border-amber-400/50 text-[12px] text-amber-950 flex flex-col gap-1">
        <strong>
          Resmî Alt Sayfa Hatırlatması (<code>/participating-organisations/applicant</code>):
        </strong>
        <span>
          Canlı AB Webform&apos;da <strong>Associated persons</strong> bölümü altında hem{" "}
          <strong>Legal representative (Yasal Temsilci)</strong> hem de{" "}
          <strong>Primary contact person (Birincil İrtibat Kişisi)</strong> kartlarının telefon ve
          e-posta bilgileriyle tanımlı olması zorunludur. Kişisel veriler güvenlik gereği bu
          taslakta saklanmaz; başvuru öncesi doğrudan AB portalında güncelleyin.
        </span>
      </div>
    </div>
  );
}

/**
 * KA1 Step 3 — Background (PDF s. 7–8)
 */
export function Ka1BackgroundView({ draft, onUpdateDraft }: SectionProps) {
  const bp = draft.backgroundProfile;
  const updateBp = (patch: Partial<typeof bp>) =>
    onUpdateDraft({ backgroundProfile: { ...bp, ...patch } });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-low/40">
        <label className="flex flex-col gap-1">
          <PortalLabel tr="Kamu kurumu mu?" en="Public body" />
          <select
            value={bp.isPublicBody ? "yes" : "no"}
            onChange={(e) => updateBp({ isPublicBody: e.target.value === "yes" })}
            className={INPUT_CLASS}
          >
            <option value="yes">Yes (Evet)</option>
            <option value="no">No (Hayır)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <PortalLabel tr="Kâr amacı gütmüyor mu?" en="Non-profit" />
          <select
            value={bp.isNonProfit ? "yes" : "no"}
            onChange={(e) => updateBp({ isNonProfit: e.target.value === "yes" })}
            className={INPUT_CLASS}
          >
            <option value="yes">Yes (Evet)</option>
            <option value="no">No (Hayır)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <PortalLabel tr="Deneyim yılı *" en="iii. Years of experience" />
          <input
            type="number"
            min={0}
            max={300}
            value={bp.yearsOfExperience}
            onChange={(e) =>
              updateBp({ yearsOfExperience: Math.max(0, Number(e.target.value) || 0) })
            }
            className={INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1 md:col-span-3">
          <PortalLabel tr="Kurum Türü *" en="Type of organisation" />
          <select
            value={bp.organisationType}
            onChange={(e) => updateBp({ organisationType: e.target.value })}
            className={INPUT_CLASS}
          >
            <option value="School/Institute/Educational centre – Adult education">
              School/Institute/Educational centre – Adult education (Halk Eğitimi / Yetişkin)
            </option>
            <option value="School/Institute/Educational centre – General education (secondary level)">
              School/Institute/Educational centre – General education (secondary level)
            </option>
            <option value="School/Institute/Educational centre – General education (primary level)">
              School/Institute/Educational centre – General education (primary level)
            </option>
            <option value="School/Institute/Educational centre – Vocational Training (secondary level)">
              School/Institute/Educational centre – Vocational Training (secondary level)
            </option>
            <option value="Non-governmental organisation/association">
              Non-governmental organisation/association
            </option>
            <option value="Local Public body">Local Public body</option>
          </select>
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <PortalLabel
          tr="i. Ana faaliyetler ve sunulan öğrenme programları *"
          en="What are your organisation's main activities? What kind of learning programmes is your organisation offering?"
          count={bp.mainActivitiesAndProgrammes.length}
          max={1000}
        />
        <textarea
          rows={4}
          maxLength={1000}
          value={bp.mainActivitiesAndProgrammes}
          onChange={(e) =>
            updateBp({ mainActivitiesAndProgrammes: e.target.value })
          }
          className={TEXTAREA_CLASS}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <PortalLabel
          tr="ii. Öğrenici profilleri, yaş grupları ve daha az imkânlı katılımcılar *"
          en="Please describe the people attending learning activities... participants with fewer opportunities, and how?"
          count={bp.learnerProfilesAndFewerOpportunities.length}
          max={1500}
        />
        <textarea
          rows={4}
          maxLength={1500}
          value={bp.learnerProfilesAndFewerOpportunities}
          onChange={(e) =>
            updateBp({ learnerProfilesAndFewerOpportunities: e.target.value })
          }
          className={TEXTAREA_CLASS}
        />
      </label>

      <div className="p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-low/40 flex flex-col gap-3">
        <h3 className="font-headline text-title-sm text-light-on-surface">
          Organisation size (Kurum Büyüklüğü)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex flex-col gap-1">
            <PortalLabel tr="Öğrenici Sayısı *" en="Number of learners" />
            <input
              type="number"
              min={0}
              value={bp.numberOfLearners}
              onChange={(e) =>
                updateBp({ numberOfLearners: Math.max(0, Number(e.target.value) || 0) })
              }
              className={INPUT_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1">
            <PortalLabel tr="Öğretmen / Eğitici *" en="Number of teaching staff" />
            <input
              type="number"
              min={0}
              value={bp.numberOfTeachingStaff}
              onChange={(e) =>
                updateBp({
                  numberOfTeachingStaff: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={INPUT_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1">
            <PortalLabel tr="Diğer Personel *" en="Number of non-teaching staff" />
            <input
              type="number"
              min={0}
              value={bp.numberOfNonTeachingStaff}
              onChange={(e) =>
                updateBp({
                  numberOfNonTeachingStaff: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={INPUT_CLASS}
            />
          </label>
        </div>
      </div>

      <div className="p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3">
        <h3 className="font-headline text-title-sm text-light-on-surface">
          Past participation (Geçmiş Katılım)
        </h3>
        <div className="flex flex-wrap gap-4">
          <label className="inline-flex items-center gap-2 text-body-sm">
            <input
              type="checkbox"
              checked={bp.isNewcomer}
              onChange={(e) => updateBp({ isNewcomer: e.target.checked })}
            />
            <span>Newcomer organisation (Programa yeni kurum)</span>
          </label>
          <label className="inline-flex items-center gap-2 text-body-sm">
            <input
              type="checkbox"
              checked={bp.isLessExperienced}
              onChange={(e) => updateBp({ isLessExperienced: e.target.checked })}
            />
            <span>Less experienced organisation (Daha az deneyimli)</span>
          </label>
          <label className="inline-flex items-center gap-2 text-body-sm">
            <input
              type="checkbox"
              checked={bp.isFirstTimeApplicant}
              onChange={(e) => updateBp({ isFirstTimeApplicant: e.target.checked })}
            />
            <span>First time applicant (İlk kez başvuran)</span>
          </label>
        </div>
        <label className="flex flex-col gap-1">
          <PortalLabel
            tr="Geçmiş katılım özetine eklenecek yorum"
            en="Would you like to make any comments or add any information to the summary of your organisation’s past participation?"
            count={bp.pastParticipationComments.length}
            max={3000}
          />
          <textarea
            rows={3}
            maxLength={3000}
            value={bp.pastParticipationComments}
            onChange={(e) =>
              updateBp({ pastParticipationComments: e.target.value })
            }
            className={TEXTAREA_CLASS}
          />
        </label>
      </div>
    </div>
  );
}

/**
 * KA1 Step 4 — Project objectives (PDF s. 9–10 & screenshot 0)
 */
export function Ka1ProjectObjectivesView({ draft, onUpdateDraft }: SectionProps) {
  const objectives = draft.objectiveItems;

  const updateObjective = (
    id: string,
    patch: Partial<OfficialObjectiveItem>
  ) => {
    onUpdateDraft({
      objectiveItems: objectives.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    });
  };

  const addObjective = () => {
    const nextIdx = objectives.length + 1;
    onUpdateDraft({
      objectiveItems: [
        ...objectives,
        {
          id: `obj-${Date.now()}-${nextIdx}`,
          title: "",
          explanation: "",
          measuringSuccess: "",
        },
      ],
    });
  };

  const removeObjective = (id: string) => {
    if (objectives.length <= 1) return;
    onUpdateDraft({
      objectiveItems: objectives.filter((o) => o.id !== id),
    });
  };

  const toggleTopic = (labelEn: string) => {
    const exists = draft.selectedTopics.includes(labelEn);
    if (exists) {
      onUpdateDraft({
        selectedTopics: draft.selectedTopics.filter((t) => t !== labelEn),
      });
    } else if (draft.selectedTopics.length < 3) {
      onUpdateDraft({
        selectedTopics: [...draft.selectedTopics, labelEn],
      });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5">
        <PortalLabel
          tr="En önemli ihtiyaç ve zorluklar nelerdir? *"
          en="What are the most important needs and challenges your organisation is currently facing? How can an Erasmus+ mobility project help improve your organisation for the benefit of all of its learners? Please illustrate your answers with concrete examples."
          count={draft.needsAnalysis.length}
          max={4000}
        />
        <textarea
          rows={6}
          maxLength={4000}
          value={draft.needsAnalysis}
          onChange={(e) => onUpdateDraft({ needsAnalysis: e.target.value })}
          className={TEXTAREA_CLASS}
        />
      </label>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-headline text-title-md text-light-on-surface">
              List of objectives (Hedef Listesi)
            </h3>
            <p className="font-mono text-[11px] text-light-error">
              Number of objectives : {objectives.length}
            </p>
          </div>
          <button
            type="button"
            disabled={objectives.length >= 10}
            onClick={addObjective}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Yeni Hedef Ekle (Objective)
          </button>
        </div>

        {objectives.map((obj, idx) => (
          <div
            key={obj.id}
            className="p-4 rounded-sm border-2 border-light-primary-container bg-light-surface-container-lowest flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-2">
              <strong className="font-headline text-title-sm text-light-primary">
                Objective {idx + 1}
              </strong>
              {objectives.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeObjective(obj.id)}
                  className="inline-flex items-center gap-1 text-[12px] text-light-error hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Kaldır
                </button>
              )}
            </div>

            <label className="flex flex-col gap-1">
              <PortalLabel
                tr="Title — What do you want to achieve? *"
                en="Neyi başarmak istiyorsunuz?"
                count={obj.title.length}
                max={200}
              />
              <input
                type="text"
                maxLength={200}
                value={obj.title}
                onChange={(e) => updateObjective(obj.id, { title: e.target.value })}
                className={INPUT_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1">
              <PortalLabel
                tr="Explanation — Which needs and challenges described in the previous question are addressed by this objective, and how? *"
                en="Bu hedef hangi ihtiyacı nasıl karşılıyor?"
                count={obj.explanation.length}
                max={1000}
              />
              <textarea
                rows={3}
                maxLength={1000}
                value={obj.explanation}
                onChange={(e) =>
                  updateObjective(obj.id, { explanation: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1">
              <PortalLabel
                tr="Measuring success — How are you going to evaluate if the objective has been reached? *"
                en="Başarıyı nasıl ölçeceksiniz?"
                count={obj.measuringSuccess.length}
                max={1000}
              />
              <textarea
                rows={3}
                maxLength={1000}
                value={obj.measuringSuccess}
                onChange={(e) =>
                  updateObjective(obj.id, { measuringSuccess: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </label>
          </div>
        ))}
      </div>

      <div className="p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-low/40 flex flex-col gap-3">
        <PortalLabel
          tr="What topics are you going to work on in your project? * (En fazla 3 konu)"
          en={`${draft.selectedTopics.length}/3 seçili`}
        />
        <div className="flex flex-wrap gap-1.5">
          {ERASMUS_PROJECT_TOPICS.map((topic) => {
            const active = draft.selectedTopics.includes(topic.labelEn);
            const disabled = !active && draft.selectedTopics.length >= 3;
            return (
              <button
                key={topic.id}
                type="button"
                disabled={disabled}
                onClick={() => toggleTopic(topic.labelEn)}
                className={`px-2.5 py-1.5 rounded-sm border text-[12px] font-label transition-colors ${
                  active
                    ? "bg-light-primary text-light-on-primary border-light-primary"
                    : disabled
                      ? "opacity-45 border-light-outline-variant bg-light-surface-container-low cursor-not-allowed"
                      : "border-light-outline-variant bg-white text-light-on-surface hover:border-light-primary"
                }`}
              >
                {topic.labelEn}
                <span className="opacity-75 font-normal"> · {topic.labelTr}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * KA1 Step 5 — Activities (Mobility Flows + 5 Description Questions, PDF s. 11–13)
 */
export function Ka1ActivitiesView({ draft, onUpdateDraft }: SectionProps) {
  const allowedActivityTypes = KA1_ACTIVITY_TYPES.filter((t) =>
    t.eligibleActions.includes(draft.actionCode)
  );
  const flows = draft.mobilityFlows;

  const updateFlow = (id: string, patch: Partial<OfficialMobilityFlow>) => {
    onUpdateDraft({
      mobilityFlows: flows.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const addFlow = () => {
    const actType: Ka1ActivityTypeId = allowedActivityTypes[0]?.id || "job_shadowing";
    const actSpec = getKa1ActivityTypeSpec(actType);
    const sameTypeCount = flows.filter((f) => f.activityType === actType).length + 1;
    const flowCode = `${actSpec.codePrefix}-${String(sameTypeCount).padStart(2, "0")}`;
    onUpdateDraft({
      mobilityFlows: [
        ...flows,
        {
          id: `flow-${Date.now()}`,
          flowCode,
          activityType: actType,
          destinationCountryIso2: "BE",
          participantsCount: 4,
          durationDays: 5,
          travelDays: 2,
          accompanyingPersonsCount: 0,
          accompanyingDurationDays: 0,
          fewerOpportunitiesCount: 0,
          blendedMobility: false,
          greenTravel: true,
          nonTeachingStaffCount: 0,
          travelDistanceBandId: "2000-2999",
          dailyIndividualRateEur: 144,
          language: "English",
          olsAvailableCount: 0,
          preparatoryVisitParticipants: 0,
          courseDaysPerParticipant: 0,
          inclusionSupportParticipantsEur: 0,
          inclusionSupportParticipantsNote: "",
          exceptionalExpensiveTravel: false,
          plannedContentAndProfiles: "",
          expectedLearningOutcomes: "",
          learningOutcomesEvaluation: "",
          linkedObjectiveIds: draft.objectiveItems.slice(0, 1).map((o) => o.id),
          hostingOrgSearchAndProfile: "",
        },
      ],
    });
  };

  const removeFlow = (id: string) => {
    onUpdateDraft({
      mobilityFlows: flows.filter((f) => f.id !== id),
    });
  };

  const toggleLinkedObjective = (flow: OfficialMobilityFlow, objId: string) => {
    const exists = flow.linkedObjectiveIds.includes(objId);
    updateFlow(flow.id, {
      linkedObjectiveIds: exists
        ? flow.linkedObjectiveIds.filter((x) => x !== objId)
        : [...flow.linkedObjectiveIds, objId],
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body-sm text-light-on-surface-variant">
          Her hareketlilik akışı (örn. <code>JOBSH-01</code>, <code>COURS-01</code>)
          doğrudan <strong>Budget</strong> sekmesindeki 7 resmî bütçe kalemini besler.
        </p>
        <button
          type="button"
          onClick={addFlow}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
        >
          <Plus className="w-4 h-4" />
          Hareketlilik Akışı Ekle
        </button>
      </div>

      {flows.length === 0 && (
        <div className="p-4 rounded-sm border border-dashed border-light-outline-variant text-body-sm text-light-on-surface-variant">
          Henüz hareketlilik akışı eklenmedi. Yukarıdaki düğmeden ilk akışı (örn.{" "}
          <code>JOBSH-01</code>) oluşturun.
        </div>
      )}

      {flows.map((flow) => {
        const actSpec = getKa1ActivityTypeSpec(flow.activityType);
        return (
          <div
            key={flow.id}
            className="p-4 rounded-sm border-2 border-light-primary-container bg-light-surface-container-lowest flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-label-sm font-bold px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary">
                  {flow.flowCode}
                </span>
                <strong className="font-headline text-title-sm text-light-on-surface">
                  {actSpec.labelEnByAction[draft.actionCode] || actSpec.labelEnDefault}
                </strong>
              </div>
              <button
                type="button"
                onClick={() => removeFlow(flow.id)}
                className="inline-flex items-center gap-1 text-[12px] text-light-error hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Akışı Sil
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="flex flex-col gap-1 sm:col-span-2">
                <PortalLabel tr="Activity type" en="Faaliyet Türü" />
                <select
                  value={flow.activityType}
                  onChange={(e) => {
                    const nextType = e.target.value as Ka1ActivityTypeId;
                    const ns = getKa1ActivityTypeSpec(nextType);
                    updateFlow(flow.id, {
                      activityType: nextType,
                      flowCode: `${ns.codePrefix}-${flow.flowCode.split("-")[1] || "01"}`,
                    });
                  }}
                  className={INPUT_CLASS}
                >
                  {allowedActivityTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.labelEnByAction[draft.actionCode] || t.labelEnDefault} ({t.orgSupportEurPerPax} € org)
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <PortalLabel tr="Destination country" en="Hedef Ülke" />
                <select
                  value={flow.destinationCountryIso2}
                  onChange={(e) =>
                    updateFlow(flow.id, { destinationCountryIso2: e.target.value })
                  }
                  className={INPUT_CLASS}
                >
                  {ERASMUS_COUNTRIES.filter(
                    (c) =>
                      c.baseCategory2026 === "eu_member_state" ||
                      c.baseCategory2026 === "third_country_associated"
                  ).map((c) => (
                    <option key={c.iso2} value={c.iso2}>
                      {c.nameEn} ({c.iso2})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <PortalLabel tr="Mobility flow ID" en="Akış Kodu" />
                <input
                  type="text"
                  value={flow.flowCode}
                  onChange={(e) =>
                    updateFlow(flow.id, { flowCode: e.target.value.toUpperCase() })
                  }
                  className={`${INPUT_CLASS} font-mono`}
                />
              </label>

              <label className="flex flex-col gap-1">
                <PortalLabel tr="Participants" en="Katılımcı Sayısı" />
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={flow.participantsCount}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      participantsCount: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>
              <label className="flex flex-col gap-1">
                <PortalLabel tr="Duration (days)" en="Süre (gün)" />
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={flow.durationDays}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      durationDays: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>
              <label className="flex flex-col gap-1">
                <PortalLabel tr="Fewer opportunities" en="Daha az imkânlı" />
                <input
                  type="number"
                  min={0}
                  max={flow.participantsCount}
                  value={flow.fewerOpportunitiesCount}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      fewerOpportunitiesCount: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>
              <label className="flex flex-col gap-1">
                <PortalLabel tr="Accompanying persons" en="Refakatçi" />
                <input
                  type="number"
                  min={0}
                  value={flow.accompanyingPersonsCount}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      accompanyingPersonsCount: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-4 text-body-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={flow.greenTravel}
                  onChange={(e) =>
                    updateFlow(flow.id, { greenTravel: e.target.checked })
                  }
                />
                <span>Sustainable means of transport (Green travel)</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={flow.blendedMobility}
                  onChange={(e) =>
                    updateFlow(flow.id, { blendedMobility: e.target.checked })
                  }
                />
                <span>Blended mobility</span>
              </label>
            </div>

            <div className="border-t border-light-outline-variant pt-3 flex flex-col gap-3">
              <strong className="font-label text-label-sm text-light-primary uppercase">
                Description — 5 Resmî Faaliyet Açıklama Sorusu
              </strong>

              <label className="flex flex-col gap-1">
                <PortalLabel
                  tr="i. Planlanan içerik ve katılımcı profilleri *"
                  en="Planned content and profiles of participants"
                />
                <textarea
                  rows={3}
                  value={flow.plannedContentAndProfiles}
                  onChange={(e) =>
                    updateFlow(flow.id, { plannedContentAndProfiles: e.target.value })
                  }
                  className={TEXTAREA_CLASS}
                />
              </label>

              <label className="flex flex-col gap-1">
                <PortalLabel
                  tr="ii. Beklenen öğrenme çıktıları *"
                  en="Expected learning outcomes"
                />
                <textarea
                  rows={2}
                  value={flow.expectedLearningOutcomes}
                  onChange={(e) =>
                    updateFlow(flow.id, { expectedLearningOutcomes: e.target.value })
                  }
                  className={TEXTAREA_CLASS}
                />
              </label>

              <label className="flex flex-col gap-1">
                <PortalLabel
                  tr="iii. Öğrenme çıktılarının değerlendirilmesi *"
                  en="How are you going to evaluate the learning outcomes?"
                />
                <textarea
                  rows={2}
                  value={flow.learningOutcomesEvaluation}
                  onChange={(e) =>
                    updateFlow(flow.id, { learningOutcomesEvaluation: e.target.value })
                  }
                  className={TEXTAREA_CLASS}
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <PortalLabel
                  tr="iv. Bu faaliyet hangi proje hedeflerine katkı sağlar? *"
                  en="To which project objectives will this activity contribute?"
                />
                <div className="flex flex-wrap gap-2">
                  {draft.objectiveItems.map((obj, oIdx) => {
                    const checked = flow.linkedObjectiveIds.includes(obj.id);
                    return (
                      <label
                        key={obj.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border text-[12px] cursor-pointer ${
                          checked
                            ? "bg-light-primary-container/30 border-light-primary font-semibold"
                            : "border-light-outline-variant bg-white"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleLinkedObjective(flow, obj.id)}
                        />
                        <span>
                          Objective {oIdx + 1}: {obj.title.slice(0, 48) || "(başlıksız)"}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <PortalLabel
                  tr="v. Ev sahibi kurumları nasıl buldunuz / bulacaksınız? *"
                  en="How did you find or how are you going to find hosting organisations? (EPALE / ESEP / SALTO)"
                />
                <textarea
                  rows={2}
                  value={flow.hostingOrgSearchAndProfile}
                  onChange={(e) =>
                    updateFlow(flow.id, { hostingOrgSearchAndProfile: e.target.value })
                  }
                  className={TEXTAREA_CLASS}
                />
              </label>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * KA1 Step 6 — Budget (7 Official Sub-Sections, PDF s. 14–21)
 */
export function Ka1BudgetView({ draft, onUpdateDraft }: SectionProps) {
  const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
  const travelBands = spec.unitCostReference?.travelBands || [];
  const breakdown = useMemo(
    () => calculateKa1OfficialBudgetBreakdown(draft),
    [draft]
  );

  const updateFlow = (id: string, patch: Partial<OfficialMobilityFlow>) => {
    onUpdateDraft({
      mobilityFlows: draft.mobilityFlows.map((f) =>
        f.id === id ? { ...f, ...patch } : f
      ),
    });
  };

  const addExceptionalCost = () => {
    const firstFlow = draft.mobilityFlows[0];
    const item: OfficialExceptionalCostItem = {
      id: `exc-${Date.now()}`,
      costType: "visa_residence_medical",
      flowCode: firstFlow?.flowCode || "",
      destinationCountryIso2: firstFlow?.destinationCountryIso2 || "BE",
      supportedPersonsCount: 1,
      descriptionAndJustification: "",
      eligibleCostsEur: 0,
      supportRatePct: 100,
    };
    onUpdateDraft({ exceptionalCosts: [...draft.exceptionalCosts, item] });
  };

  const updateExceptional = (
    id: string,
    patch: Partial<OfficialExceptionalCostItem>
  ) => {
    onUpdateDraft({
      exceptionalCosts: draft.exceptionalCosts.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    });
  };

  const removeExceptional = (id: string) => {
    onUpdateDraft({
      exceptionalCosts: draft.exceptionalCosts.filter((c) => c.id !== id),
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Official Budget Summary Table */}
      <div className="overflow-x-auto border-2 border-light-primary-container rounded-sm">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead className="bg-light-primary text-light-on-primary">
            <tr>
              <th className="p-2">Activity / Flow</th>
              <th className="p-2 text-right">Org. support</th>
              <th className="p-2 text-right">Travel</th>
              <th className="p-2 text-right">Individual</th>
              <th className="p-2 text-right">Course fees</th>
              <th className="p-2 text-right">Linguistic</th>
              <th className="p-2 text-right">Prep. visits</th>
              <th className="p-2 text-right">Inclusion</th>
              <th className="p-2 text-right">Exceptional</th>
              <th className="p-2 text-right">Total (EUR)</th>
            </tr>
          </thead>
          <tbody>
            {breakdown.rows.map((row) => (
              <tr
                key={row.flowId}
                className="border-t border-light-outline-variant bg-light-surface-container-lowest"
              >
                <td className="p-2 font-mono font-semibold">
                  {row.flowCode} ({row.destinationCountryIso2}) · {row.participantsCount} pax
                </td>
                <td className="p-2 text-right font-mono">{row.organisationalSupportEur.toLocaleString("tr-TR")}</td>
                <td className="p-2 text-right font-mono">{row.travelEur.toLocaleString("tr-TR")}</td>
                <td className="p-2 text-right font-mono">{row.individualSupportEur.toLocaleString("tr-TR")}</td>
                <td className="p-2 text-right font-mono">{row.courseFeesEur.toLocaleString("tr-TR")}</td>
                <td className="p-2 text-right font-mono">{row.linguisticSupportEur.toLocaleString("tr-TR")}</td>
                <td className="p-2 text-right font-mono">{row.preparatoryVisitsEur.toLocaleString("tr-TR")}</td>
                <td className="p-2 text-right font-mono">
                  {(row.inclusionSupportOrgsEur + row.inclusionSupportParticipantsEur).toLocaleString("tr-TR")}
                </td>
                <td className="p-2 text-right font-mono">{row.exceptionalCostsEur.toLocaleString("tr-TR")}</td>
                <td className="p-2 text-right font-mono font-bold text-light-primary">
                  {row.totalEur.toLocaleString("tr-TR")} €
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-light-surface-container-low font-bold border-t-2 border-light-primary">
            <tr>
              <td className="p-2">TOPLAM ({breakdown.totalParticipantsCount} pax)</td>
              <td className="p-2 text-right font-mono">{breakdown.organisationalSupportEur.toLocaleString("tr-TR")}</td>
              <td className="p-2 text-right font-mono">{breakdown.travelEur.toLocaleString("tr-TR")}</td>
              <td className="p-2 text-right font-mono">{breakdown.individualSupportEur.toLocaleString("tr-TR")}</td>
              <td className="p-2 text-right font-mono">{breakdown.courseFeesEur.toLocaleString("tr-TR")}</td>
              <td className="p-2 text-right font-mono">{breakdown.linguisticSupportEur.toLocaleString("tr-TR")}</td>
              <td className="p-2 text-right font-mono">{breakdown.preparatoryVisitsEur.toLocaleString("tr-TR")}</td>
              <td className="p-2 text-right font-mono">
                {(breakdown.inclusionSupportOrgsEur + breakdown.inclusionSupportParticipantsEur).toLocaleString("tr-TR")}
              </td>
              <td className="p-2 text-right font-mono">{breakdown.exceptionalCostsEur.toLocaleString("tr-TR")}</td>
              <td className="p-2 text-right font-mono text-light-primary text-[13px]">
                {breakdown.totalEur.toLocaleString("tr-TR")} EUR
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Per-flow 6 unit-cost controls */}
      {draft.mobilityFlows.map((flow) => {
        const actSpec = getKa1ActivityTypeSpec(flow.activityType);
        return (
          <div
            key={flow.id}
            className="p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-2">
              <strong className="font-mono text-label-md text-light-primary">
                {flow.flowCode} · {actSpec.labelEnDefault} ({flow.destinationCountryIso2})
              </strong>
              <span className="text-[11px] font-mono text-light-on-surface-variant">
                Org support: {actSpec.orgSupportEurPerPax} €/kişi · Dil: {KA1_LINGUISTIC_SUPPORT_UNIT_EUR} € · Prep: {KA1_PREPARATORY_VISIT_UNIT_EUR} € · Inclusion org: {KA1_INCLUSION_SUPPORT_ORG_UNIT_EUR} €
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="flex flex-col gap-1">
                <PortalLabel tr="2. Travel band" en="Mesafe bandı" />
                <select
                  value={flow.travelDistanceBandId}
                  onChange={(e) =>
                    updateFlow(flow.id, { travelDistanceBandId: e.target.value })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="none">Hesaplanmadı (0 €)</option>
                  {travelBands.map((b) => (
                    <option key={b.bandId} value={b.bandId}>
                      {b.label} (Std {b.standardEur}€ / Yeşil {b.greenEur}€)
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <PortalLabel tr="3. Günlük Bireysel (EUR)" en="Individual rate" />
                <input
                  type="number"
                  min={0}
                  value={flow.dailyIndividualRateEur}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      dailyIndividualRateEur: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="flex flex-col gap-1">
                <PortalLabel tr="Seyahat günü (0–6)" en="Travel days" />
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={flow.travelDays}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      travelDays: Math.max(0, Math.min(6, Number(e.target.value) || 0)),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="flex flex-col gap-1">
                <PortalLabel tr="4. OLS mevcut kişi" en="Linguistic OLS" />
                <input
                  type="number"
                  min={0}
                  max={flow.participantsCount}
                  value={flow.olsAvailableCount}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      olsAvailableCount: Math.max(
                        0,
                        Math.min(flow.participantsCount, Number(e.target.value) || 0)
                      ),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="flex flex-col gap-1">
                <PortalLabel tr="5. Hazırlık ziyareti (0–3)" en="Prep visits" />
                <input
                  type="number"
                  min={0}
                  max={3}
                  value={flow.preparatoryVisitParticipants}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      preparatoryVisitParticipants: Math.max(
                        0,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>

              {flow.activityType === "courses_training" && (
                <label className="flex flex-col gap-1">
                  <PortalLabel
                    tr={`Kurs günü (${KA1_COURSE_FEE_DAILY_EUR}€/gün, maks ${KA1_COURSE_FEE_MAX_PER_PAX_EUR}€)`}
                    en="Course days"
                  />
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={flow.courseDaysPerParticipant}
                    onChange={(e) =>
                      updateFlow(flow.id, {
                        courseDaysPerParticipant: Math.max(
                          0,
                          Math.min(10, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </label>
              )}

              <label className="flex flex-col gap-1">
                <PortalLabel tr="6. Inclusion participants (€)" en="%100 gerçek maliyet" />
                <input
                  type="number"
                  min={0}
                  value={flow.inclusionSupportParticipantsEur}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      inclusionSupportParticipantsEur: Math.max(
                        0,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="inline-flex items-center gap-2 text-[12px] pt-6">
                <input
                  type="checkbox"
                  checked={flow.exceptionalExpensiveTravel}
                  onChange={(e) =>
                    updateFlow(flow.id, {
                      exceptionalExpensiveTravel: e.target.checked,
                    })
                  }
                />
                <span>Expensive travel (%80 istisnai)</span>
              </label>
            </div>
          </div>
        );
      })}

      {/* 7. Exceptional costs */}
      <div className="p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-low/40 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-headline text-title-sm text-light-on-surface">
            7. Exceptional costs (İstisnai Maliyetler — %80 / %100)
          </h3>
          <button
            type="button"
            onClick={addExceptionalCost}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm border border-light-primary text-light-primary bg-white text-[12px] font-label"
          >
            <Plus className="w-3.5 h-3.5" />
            İstisnai Kalem Ekle
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-body-sm">
          <input
            type="checkbox"
            checked={draft.naRequestedFinancialGuarantee}
            onChange={(e) =>
              onUpdateDraft({ naRequestedFinancialGuarantee: e.target.checked })
            }
          />
          <span>The National Agency has requested a financial guarantee.</span>
        </label>

        {draft.exceptionalCosts.map((c) => (
          <div
            key={c.id}
            className="p-3 rounded-sm bg-white border border-light-outline-variant grid grid-cols-1 sm:grid-cols-4 gap-2 items-end"
          >
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-label">Cost type</span>
              <select
                value={c.costType}
                onChange={(e) => {
                  const next = e.target.value as OfficialExceptionalCostItem["costType"];
                  updateExceptional(c.id, {
                    costType: next,
                    supportRatePct: next === "visa_residence_medical" ? 100 : 80,
                  });
                }}
                className={INPUT_CLASS}
              >
                <option value="visa_residence_medical">Visa / Residence / Medical (%100)</option>
                <option value="expensive_travel">Expensive travel (%80)</option>
                <option value="financial_guarantee">Financial guarantee (%80)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-label">Flow</span>
              <input
                type="text"
                value={c.flowCode}
                onChange={(e) => updateExceptional(c.id, { flowCode: e.target.value })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-label">Eligible EUR (%{c.supportRatePct})</span>
              <input
                type="number"
                min={0}
                value={c.eligibleCostsEur}
                onChange={(e) =>
                  updateExceptional(c.id, {
                    eligibleCostsEur: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={INPUT_CLASS}
              />
            </label>
            <button
              type="button"
              onClick={() => removeExceptional(c.id)}
              className="px-3 py-2 text-[12px] text-light-error border border-light-error/40 rounded-sm hover:bg-red-50"
            >
              Sil
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * KA1 Step 7 — Quality standards (PDF s. 22–24)
 */
export function Ka1QualityStandardsView({ draft, onUpdateDraft }: SectionProps) {
  const chapters = [
    {
      title: "I. Basic principles",
      desc: "Inclusion and diversity, Environmental sustainability and responsibility, Digital education, Active participation in the network of Erasmus organisations.",
    },
    {
      title: "II. Good management of mobility activities",
      desc: "Retention of core tasks, Supporting organisations transparency, Contributions paid by participants, Integrating results, Regular updates and reporting.",
    },
    {
      title: "III. Providing quality and support to the participants",
      desc: "Practical arrangements, Health/safety/regulations, Selection of participants, Preparation, Monitoring and mentoring, Support during activity, Linguistic support, Definition & Recognition of learning outcomes (Europass).",
    },
    {
      title: "IV. Sharing results and knowledge about the programme",
      desc: "Sharing results within the organisation, Sharing results with other organisations and the public, Publicly acknowledging European Union funding.",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {chapters.map((ch) => (
          <div
            key={ch.title}
            className="p-3.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low/40"
          >
            <strong className="font-headline text-title-sm text-light-primary block mb-1">
              {ch.title}
            </strong>
            <p className="text-[12px] text-light-on-surface-variant">{ch.desc}</p>
          </div>
        ))}
      </div>

      <div className="p-4 rounded-sm border-2 border-light-primary-container bg-light-surface-container-lowest flex flex-col gap-3">
        <strong className="font-label text-label-md text-light-on-surface">
          Subscribing to Erasmus quality standards (Zorunlu Onay Kutuları)
        </strong>
        <label className="inline-flex items-start gap-2.5 text-body-sm cursor-pointer">
          <input
            type="checkbox"
            checked={draft.qualityStandardsReadConfirmed}
            onChange={(e) =>
              onUpdateDraft({ qualityStandardsReadConfirmed: e.target.checked })
            }
            className="mt-1"
          />
          <span>I have read and understood the above quality standards *</span>
        </label>
        <label className="inline-flex items-start gap-2.5 text-body-sm cursor-pointer">
          <input
            type="checkbox"
            checked={draft.qualityStandardsEvaluationAgreed}
            onChange={(e) =>
              onUpdateDraft({ qualityStandardsEvaluationAgreed: e.target.checked })
            }
            className="mt-1"
          />
          <span>
            I understand and agree that these quality standards will be used as
            part of the criteria for evaluation of my project at final report
            stage *
          </span>
        </label>
      </div>
    </div>
  );
}

/**
 * KA1 Step 8 — Follow-up (6 exact questions, PDF s. 25)
 */
export function Ka1FollowUpView({ draft, onUpdateDraft }: SectionProps) {
  const fu = draft.followUp;
  const updateFu = (patch: Partial<typeof fu>) =>
    onUpdateDraft({ followUp: { ...fu, ...patch } });

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <PortalLabel
          tr="1. Temel ilkelere katkı (kapsayıcılık, yeşil, dijital, Erasmus+ ağı) *"
          en="Contribution to the basic principles defined by the quality standards"
          count={fu.basicPrinciplesContribution.length}
          max={1000}
        />
        <textarea
          rows={3}
          maxLength={1000}
          value={fu.basicPrinciplesContribution}
          onChange={(e) =>
            updateFu({ basicPrinciplesContribution: e.target.value })
          }
          className={TEXTAREA_CLASS}
        />
      </label>

      <div className="p-3 rounded-sm bg-amber-50 border border-amber-400/60 text-[12px] text-amber-950 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Resmî Webform Uyarısı (Soru 2):</strong> Proje ekibini anlatırken{" "}
          <strong>kişilerin adlarını YAZMAYIN</strong>; yalnızca görev, pozisyon ve
          uzmanlıklarını belirtin (<em>roles, positions and expertise, not their names</em>).
        </span>
      </div>

      <label className="flex flex-col gap-1">
        <PortalLabel
          tr="2. Proje ekibi ve görev dağılımı *"
          en="Please describe your project team and the division of tasks in it"
          count={fu.projectTeamAndDivisionOfTasks.length}
          max={2000}
        />
        <textarea
          rows={4}
          maxLength={2000}
          value={fu.projectTeamAndDivisionOfTasks}
          onChange={(e) =>
            updateFu({ projectTeamAndDivisionOfTasks: e.target.value })
          }
          className={TEXTAREA_CLASS}
        />
      </label>

      <label className="flex flex-col gap-1">
        <PortalLabel
          tr="3. Hareketlilik sonuçlarının olağan çalışmalara entegrasyonu *"
          en="Integrate the results of implemented mobility activities in your organisation’s regular work"
          count={fu.integrationIntoRegularWork.length}
          max={2000}
        />
        <textarea
          rows={3}
          maxLength={2000}
          value={fu.integrationIntoRegularWork}
          onChange={(e) =>
            updateFu({ integrationIntoRegularWork: e.target.value })
          }
          className={TEXTAREA_CLASS}
        />
      </label>

      <label className="flex flex-col gap-1">
        <PortalLabel
          tr="4.i Kurum içinde sonuçları paylaşma *"
          en="To share results within your organisation"
          count={fu.shareWithinOrganisation.length}
          max={600}
        />
        <textarea
          rows={2}
          maxLength={600}
          value={fu.shareWithinOrganisation}
          onChange={(e) => updateFu({ shareWithinOrganisation: e.target.value })}
          className={TEXTAREA_CLASS}
        />
      </label>

      <label className="flex flex-col gap-1">
        <PortalLabel
          tr="4.ii Diğer kurumlar ve kamuoyu ile paylaşma *"
          en="To share results with other organisations and the public"
          count={fu.shareWithOtherOrgsAndPublic.length}
          max={600}
        />
        <textarea
          rows={2}
          maxLength={600}
          value={fu.shareWithOtherOrgsAndPublic}
          onChange={(e) =>
            updateFu({ shareWithOtherOrgsAndPublic: e.target.value })
          }
          className={TEXTAREA_CLASS}
        />
      </label>

      <label className="flex flex-col gap-1">
        <PortalLabel
          tr="4.iii Avrupa Birliği fonunu kamuya açık biçimde belirtme *"
          en="To publicly acknowledge European Union funding"
          count={fu.publiclyAcknowledgeEuFunding.length}
          max={600}
        />
        <textarea
          rows={2}
          maxLength={600}
          value={fu.publiclyAcknowledgeEuFunding}
          onChange={(e) =>
            updateFu({ publiclyAcknowledgeEuFunding: e.target.value })
          }
          className={TEXTAREA_CLASS}
        />
      </label>
    </div>
  );
}

/**
 * Shared Step 9 — Official 3×2 Project Summary (TR & English translation, PDF s. 4)
 */
export function OfficialProjectSummary3x2View({
  draft,
  onUpdateDraft,
}: SectionProps) {
  const sp = draft.summaryParts;
  const updateSp = (patch: Partial<typeof sp>) =>
    onUpdateDraft({ summaryParts: { ...sp, ...patch } });

  const pairs: {
    title: string;
    trKey: keyof typeof sp;
    enKey: keyof typeof sp;
    hint: string;
  }[] = [
    {
      title: "i. Background: Why did you apply for this project? *",
      trKey: "backgroundTr",
      enKey: "backgroundEn",
      hint: "Neden bu projeye başvurdunuz?",
    },
    {
      title: "ii. Objectives: What do you want to achieve by implementing the project? *",
      trKey: "objectivesTr",
      enKey: "objectivesEn",
      hint: "Projeyi uygulayarak neyi başarmak istiyorsunuz?",
    },
    {
      title: "iii. Results: What results do you expect your project to have? *",
      trKey: "resultsTr",
      enKey: "resultsEn",
      hint: "Hangi sonuçları bekliyorsunuz?",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="p-3 rounded-sm bg-blue-50/70 border border-blue-200 text-[12px] text-blue-950">
        Projeniz kabul edilirse bu 3×2 alan doğrudan{" "}
        <strong>Erasmus+ Project Results Platform</strong> üzerinde kamuya açık
        yayımlanır. Her soru için hem başvuru dili (TR) hem İngilizce çeviri kutusu
        doldurulmalıdır.
      </div>
      {pairs.map((pair) => (
        <div
          key={pair.trKey}
          className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-low/30"
        >
          <label className="flex flex-col gap-1">
            <PortalLabel
              tr={pair.title}
              en={pair.hint}
              count={sp[pair.trKey].length}
              max={500}
            />
            <textarea
              rows={4}
              maxLength={500}
              value={sp[pair.trKey]}
              onChange={(e) => updateSp({ [pair.trKey]: e.target.value })}
              className={TEXTAREA_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1">
            <PortalLabel
              tr="Please provide a translation in English. *"
              en="İngilizce Çeviri"
              count={sp[pair.enKey].length}
              max={500}
            />
            <textarea
              rows={4}
              maxLength={500}
              value={sp[pair.enKey]}
              onChange={(e) => updateSp({ [pair.enKey]: e.target.value })}
              className={TEXTAREA_CLASS}
            />
          </label>
        </div>
      ))}
    </div>
  );
}

/**
 * Shared Step 10 — Official Application Conditions (7 items, PDF p. 27) & Pre-submission Checklist (5 items, PDF p. 28)
 */
export function OfficialApplicationConditionsView({
  draft,
  onUpdateDraft,
}: SectionProps) {
  const ac = draft.applicationConditions;
  const updateAc = (patch: Partial<typeof ac>) =>
    onUpdateDraft({ applicationConditions: { ...ac, ...patch } });

  const conditionItems: { key: keyof typeof ac; label: string }[] = [
    {
      key: "euValuesAdherence",
      label:
        "EU values: I confirm adherence to EU values in Article 2 TEU and Article 21 of the EU Charter of Fundamental Rights.",
    },
    {
      key: "euValuesEvaluationAgreed",
      label:
        "EU values evaluation: I agree that EU values will be part of the evaluation criteria.",
    },
    {
      key: "noEuSanctions",
      label:
        "EU sanctions: Applicant/partners are NOT subject to EU sanctions or restrictive measures (Art. 215 TFEU).",
    },
    {
      key: "noRussianOwnership",
      label:
        "Russia Regulation (EU 833/2014 Art. 5l): Not established in Russia and not >50% owned by Russian entities.",
    },
    {
      key: "originalContentAuthored",
      label:
        "Original content: This application contains original content authored by the applicant/partnership.",
    },
    {
      key: "noExternalPaidDrafting",
      label:
        "No external paid drafting: No external individuals/entities were paid for drafting this application.",
    },
    {
      key: "dataProtectionAcknowledged",
      label:
        "Data protection: I acknowledge data accessibility by the European Commission, EACEA and National Agencies.",
    },
  ];

  const checklistItems: { key: string; label: string }[] = [
    {
      key: "fulfills_eligibility_criteria",
      label: "It fulfills the eligibility criteria listed in the Programme Guide.",
    },
    {
      key: "all_relevant_fields_completed",
      label: "All relevant fields in the application form have been completed.",
    },
    {
      key: "correct_national_agency_chosen",
      label:
        "You have chosen the correct National Agency of the country in which your organisation is established.",
    },
    {
      key: "correct_field_chosen",
      label: "You have chosen the correct field for your organisation.",
    },
    {
      key: "ors_documents_up_to_date",
      label:
        "All the relevant data and documents in the Organisation Registration System (ORS) are up-to-date.",
    },
  ];

  const acDone = conditionItems.filter((i) => ac[i.key]).length;
  const chkDone = checklistItems.filter(
    (i) => draft.preSubmissionChecklist[i.key]
  ).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
          <strong className="font-headline text-title-sm text-light-on-surface">
            Application conditions (7 Resmî Yasal Onay · PDF s. 27)
          </strong>
          <span className="font-mono text-[11px] text-light-primary inline-flex items-center gap-1">
            {acDone === conditionItems.length && (
              <CheckCircle2 className="w-3.5 h-3.5 text-green-700" />
            )}
            {acDone}/{conditionItems.length}
          </span>
        </div>
        {conditionItems.map((item) => (
          <label
            key={item.key}
            className="inline-flex items-start gap-2 text-[12.5px] cursor-pointer"
          >
            <input
              type="checkbox"
              checked={ac[item.key]}
              onChange={(e) => updateAc({ [item.key]: e.target.checked })}
              className="mt-0.5"
            />
            <span>{item.label}</span>
          </label>
        ))}
        <div className="mt-1 p-2.5 rounded-sm bg-amber-50/80 border border-amber-400/50 text-[11.5px] text-amber-950">
          <strong>AB Webform Uyarısı (Rusya Yaptırım Çifti · Reg. EU 833/2014):</strong>{" "}
          Canlı portalda bu madde için birbirini dışlayan 2 ayrı kutucuk bulunur. Uygun başvuru
          sahipleri yalnızca <em>&ldquo;NOT established in Russia / NOT subject to EU restrictive measures&rdquo;</em>{" "}
          kutucuğunu işaretlemelidir; karşıt kutucuk kesinlikle boş bırakılmalıdır.
        </div>
      </div>

      <div className="p-4 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
          <strong className="font-headline text-title-sm text-light-on-surface">
            Pre-submission checklist (5 Resmî Kontrol Maddesi · PDF s. 28)
          </strong>
          <span className="font-mono text-[11px] text-light-primary">
            {chkDone}/{checklistItems.length}
          </span>
        </div>
        {checklistItems.map((item) => (
          <label
            key={item.key}
            className="inline-flex items-start gap-2 text-[12.5px] cursor-pointer"
          >
            <input
              type="checkbox"
              checked={Boolean(draft.preSubmissionChecklist[item.key])}
              onChange={(e) =>
                onUpdateDraft({
                  preSubmissionChecklist: {
                    ...draft.preSubmissionChecklist,
                    [item.key]: e.target.checked,
                  },
                })
              }
              className="mt-0.5"
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
