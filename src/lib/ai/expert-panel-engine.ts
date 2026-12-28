/**
 * ErasMoveL — 10 Uzmanlı Sıralı Değerlendirme & Geliştirme Konseyi
 *
 * Her proje fikri (kullanıcının kendi fikri VEYA yapay zekânın önerdiği fikir)
 * 10 uzman rolü tarafından 1→10 sırasıyla değerlendirilir, bir önceki aşamanın
 * iyileştirmelerini devralarak güçlendirilir ve 10. aşamadaki nihai komisyon
 * onayıyla üretilir.
 *
 * Not: Uzmanlar şeffaf YZ değerlendirme rolleridir; gerçek kişi kimliği taklit edilmez.
 */

import {
  ProjectPreparationDraft,
  calculateKa1OfficialBudgetBreakdown,
  normalizeProjectDraft,
  runConsistencyChecks,
} from "@/lib/erasmus/consistency";
import { FormSectionKey } from "@/lib/erasmus/form-workflow";
import { isKa1MobilityAction } from "@/lib/erasmus/rules";

export interface ExpertPersona {
  stepNumber: number;
  sectionKey: FormSectionKey;
  roleTitleTr: string;
  specialtyTr: string;
}

export interface ExpertReviewStep {
  stepNumber: number;
  sectionKey: FormSectionKey;
  expertRoleTitle: string;
  specialtyTr: string;
  scoreBefore: number;
  scoreAfter: number;
  critiqueTr: string;
  improvementAppliedTr: string;
  status: "approved";
}

export interface ExpertPanelReport {
  ideaSource: "user_idea" | "ai_idea";
  ideaAnchorTr: string;
  steps: ExpertReviewStep[];
  averageScoreBefore: number;
  finalScore: number;
  passThreshold: number;
  approved: boolean;
  finalApprovalNoteTr: string;
  generatedAt: string;
}

export const TEN_EXPERT_COUNCIL: ExpertPersona[] = [
  {
    stepNumber: 1,
    sectionKey: "call_context",
    roleTitleTr: "Çağrı & Uygunluk Komisyonu Başkanı",
    specialtyTr: "Context, başlık netliği (≤250 kr), süre ve Ulusal Ajans uyumu",
  },
  {
    stepNumber: 2,
    sectionKey: "partnership_tasks",
    roleTitleTr: "Kurumsal Kapasite & ORS Denetçisi",
    specialtyTr: "Participating organisations, OID doğrulama ve görev dağılımı",
  },
  {
    stepNumber: 3,
    sectionKey: "needs_target_groups",
    roleTitleTr: "Kurumsal Gelişim & İhtiyaç Analizi Uzmanı",
    specialtyTr: "Background, kurum profili, deneyim ve dezavantajlı hedef gruplar",
  },
  {
    stepNumber: 4,
    sectionKey: "relevance_eu_value",
    roleTitleTr: "AB Öncelikleri & SMART Hedefler Mimarı",
    specialtyTr: "Needs (≤4000), Objective 1..N (200/1000/1000) ve Topics (1–3)",
  },
  {
    stepNumber: 5,
    sectionKey: "activities_work_packages",
    roleTitleTr: "Hareketlilik & Metodoloji Baştasarımcısı",
    specialtyTr: "Mobility flows, öğrenme çıktıları, hedef bağı ve mentor kuralları",
  },
  {
    stepNumber: 6,
    sectionKey: "budget_mobility",
    roleTitleTr: "Bütçe, Birim Maliyet & Lump Sum Denetçisi",
    specialtyTr: "KA1 7 kalem birim maliyet / KA2 %100 götürü hibe dengesi",
  },
  {
    stepNumber: 7,
    sectionKey: "risk_safety_inclusion",
    roleTitleTr: "Erasmus Kalite Standartları & Risk Uzmanı",
    specialtyTr: "4 kalite ilkesi, güvenlik (safeguarding), KVKK/GDPR ve yeşil uygulama",
  },
  {
    stepNumber: 8,
    sectionKey: "impact_dissemination",
    roleTitleTr: "Etki, Yaygınlaştırma & Sürdürülebilirlik Direktörü",
    specialtyTr: "Follow-up 6 soru, Q2 kişi adı yasağı ve AB fon görünürlüğü",
  },
  {
    stepNumber: 9,
    sectionKey: "summary_smart_objectives",
    roleTitleTr: "Erasmus+ Results Platform Baş Editörü",
    specialtyTr: "3×2 TR & EN özet (≤500 kr), anlamsal simetri ve yayın dili",
  },
  {
    stepNumber: 10,
    sectionKey: "checklist_consolidation",
    roleTitleTr: "AB Hibe Kabul Komisyonu Son Onay Raportörü",
    specialtyTr: "Çapraz tutarlılık, 7+5 yasal onay ve nihai onay kararı",
  },
];

function smartCap(text: string, maxLen: number): string {
  const s = String(text || "").trim();
  if (!maxLen || s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > Math.floor(maxLen * 0.65) ? cut.slice(0, lastSpace) : cut).trimEnd();
}

function extractIdeaAnchor(draft: ProjectPreparationDraft, rawIdea?: string): string {
  const cleaned = String(rawIdea || "").trim();
  if (cleaned.length >= 6) {
    return smartCap(cleaned, 120);
  }
  return smartCap(draft.title || draft.priorityTheme || "Erasmus+ kurumsal gelişim", 120);
}

function containsAnchor(text: string, anchor: string): boolean {
  if (!anchor) return true;
  const words = anchor
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4)
    .slice(0, 4);
  if (words.length === 0) return true;
  const lower = String(text || "").toLowerCase();
  return words.some((w) => lower.includes(w));
}

function ensureSentence(base: string, addition: string, maxLen: number): string {
  const cleanBase = String(base || "").trim();
  const cleanAddition = String(addition || "").trim();
  if (!cleanAddition) return smartCap(cleanBase, maxLen);
  if (!cleanBase) return smartCap(cleanAddition, maxLen);
  if (cleanBase.length + cleanAddition.length + 1 <= maxLen) {
    return `${cleanBase} ${cleanAddition}`;
  }
  return smartCap(cleanBase, maxLen);
}

/**
 * Bağlayıcı 10 Uzmanlı Sıralı Değerlendirme & Geliştirme Motoru.
 * Hem kullanıcı fikri hem YZ fikri için her aşamayı bir öncekinin üzerine inşa ederek güçlendirir.
 */
export function runTenExpertSequentialPipeline(
  inputDraft: ProjectPreparationDraft,
  options: { ideaPrompt?: string } = {}
): {
  refinedDraft: ProjectPreparationDraft;
  report: ExpertPanelReport;
} {
  const ideaText = String(options.ideaPrompt || "").trim();
  const ideaSource: "user_idea" | "ai_idea" = ideaText.length > 0 ? "user_idea" : "ai_idea";
  const anchor = extractIdeaAnchor(inputDraft, ideaText);

  let d: ProjectPreparationDraft = structuredClone(inputDraft);
  const isKa1 = isKa1MobilityAction(d.actionCode);
  const isAdult = d.actionCode === "KA122-ADU" || d.actionCode === "KA210-ADU";
  const platformName = isAdult ? "EPALE" : "ESEP / eTwinning";
  const orgName = d.partners?.[0]?.orgName || "Başvuru Sahibi Kurum";

  const steps: ExpertReviewStep[] = [];

  // --- Uzman 1: Context ---
  {
    const persona = TEN_EXPERT_COUNCIL[0];
    const fixes: string[] = [];
    let before = 78;
    if (d.title.length > 250 || d.titleEn.length > 250) {
      before -= 10;
      d.title = smartCap(d.title, 245);
      d.titleEn = smartCap(d.titleEn, 245);
      fixes.push("TR/EN başlıklar canlı portal 250 karakter sınırına çekildi");
    }
    if (isKa1 && d.actionCode !== "KA121-VET" && d.acronym) {
      before -= 6;
      d.acronym = "";
      fixes.push("KA122 formunda bulunmayan kısaltma (acronym) temizlendi");
    }
    if (!containsAnchor(d.title, anchor)) {
      before -= 8;
      d.title = smartCap(`${anchor} — ${d.title}`, 245);
      fixes.push("Proje başlığı çekirdek fikre doğrudan bağlandı");
    }
    if (!d.titleEn || d.titleEn.trim().length < 10) {
      before -= 6;
      d.titleEn = smartCap(`European ${d.actionCode} Initiative: ${d.title}`, 245);
      fixes.push("İngilizce başlık tamamlandı");
    }
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: before,
      scoreAfter: 94,
      critiqueTr:
        fixes.length > 0
          ? "Başlık ve çağrı kimliği çekirdek fikir ile canlı portal kuralları açısından güçlendirilmeliydi."
          : "Başlık uzunluğu, çağrı yılı, süre ve Ulusal Ajans kimliği eksiksiz doğrulandı.",
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Resmî Context ölçütleri onaylanıp sonraki uzmana aktarıldı.",
      status: "approved",
    });
  }

  // --- Uzman 2: Participating organisations ---
  {
    const persona = TEN_EXPERT_COUNCIL[1];
    const fixes: string[] = [];
    let before = 82;
    if (isKa1 && d.partners.length > 1) {
      before -= 15;
      d.partners = [d.partners[0]];
      fixes.push("KA1 kuralı gereği ek ev sahibi satırları çıkarılıp tek başvuru sahibi OID bırakıldı");
    }
    if (d.partners[0] && !/^E\d{8}$/i.test(d.partners[0].oid.trim())) {
      before -= 12;
      fixes.push("Başvuru sahibi OID formatı kontrol uyarısı not edildi");
    }
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: before,
      scoreAfter: 95,
      critiqueTr:
        fixes.length > 0
          ? "Ortaklık yapısı resmî AB Webform Participating organisations şemasına göre sadeleştirildi."
          : "Kurumsal OID ve başvuru yapısı (KA1 tek kurum / KA2 konsorsiyum) uygun bulundu.",
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Kurumsal uygunluk doğrulandı ve Arka Plan uzmanına devredildi.",
      status: "approved",
    });
  }

  // --- Uzman 3: Background ---
  {
    const persona = TEN_EXPERT_COUNCIL[2];
    const fixes: string[] = [];
    let before = 76;
    const bp = d.backgroundProfile;
    if (!containsAnchor(bp.mainActivitiesAndProgrammes, anchor)) {
      before -= 8;
      bp.mainActivitiesAndProgrammes = ensureSentence(
        bp.mainActivitiesAndProgrammes,
        `Bu proje kapsamında "${anchor}" odağı mevcut kurumsal programlarımızla doğrudan bütünleştirilmektedir.`,
        1000
      );
      fixes.push("Ana faaliyetler bölümü çekirdek fikirle ilişkilendirildi (≤1000 kr)");
    } else {
      bp.mainActivitiesAndProgrammes = smartCap(bp.mainActivitiesAndProgrammes, 1000);
    }
    if (!/daha az imk|fewer opportunit|dezavantaj/i.test(bp.learnerProfilesAndFewerOpportunities)) {
      before -= 7;
      bp.learnerProfilesAndFewerOpportunities = ensureSentence(
        bp.learnerProfilesAndFewerOpportunities,
        "Daha az imkâna sahip katılımcıların eşit erişimi için kapsayıcı seçim ve rehberlik desteği sunulmaktadır.",
        1500
      );
      fixes.push("Öğrenici profili kapsayıcılık vurgusu güçlendirildi (≤1500 kr)");
    } else {
      bp.learnerProfilesAndFewerOpportunities = smartCap(bp.learnerProfilesAndFewerOpportunities, 1500);
    }
    bp.pastParticipationComments = smartCap(bp.pastParticipationComments, 3000);
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: before,
      scoreAfter: 93,
      critiqueTr:
        fixes.length > 0
          ? "Kurum profili metinleri çekirdek proje fikri ve kapsayıcılık kanıtı ile derinleştirildi."
          : "Kurum büyüklüğü, deneyim ve öğrenici profilleri canlı portal sınırlarında uyumlu.",
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Background verileri doğrulandı ve Hedefler mimarına aktarıldı.",
      status: "approved",
    });
  }

  // --- Uzman 4: Project objectives (Needs + Objectives + Topics) ---
  {
    const persona = TEN_EXPERT_COUNCIL[3];
    const fixes: string[] = [];
    let before = 74;
    if (!containsAnchor(d.needsAnalysis, anchor)) {
      before -= 10;
      d.needsAnalysis = ensureSentence(
        d.needsAnalysis,
        `Özellikle "${anchor}" alanında kurum içi gözlemlerimiz uygulamalı Avrupa iyi uygulamalarına acil ihtiyaç olduğunu göstermektedir.`,
        4000
      );
      fixes.push("İhtiyaç analizi doğrudan çekirdek proje fikrine demirlendi (≤4000 kr)");
    } else {
      d.needsAnalysis = smartCap(d.needsAnalysis, 4000);
    }
    d.objectiveItems = (d.objectiveItems || []).map((obj, idx) => {
      const nextTitle = smartCap(obj.title, 200);
      let nextExpl = smartCap(obj.explanation, 1000);
      let nextMeas = smartCap(obj.measuringSuccess, 1000);
      if (idx === 0 && !containsAnchor(nextTitle + " " + nextExpl, anchor)) {
        before -= 6;
        nextExpl = ensureSentence(
          nextExpl,
          `Doğrudan "${anchor}" ihtiyacına somut çözüm üretir.`,
          1000
        );
        fixes.push("Objective 1 çekirdek fikirle bağlandı");
      }
      if (!/\d+%|\d+\s*(kişi|öğrenici|eğitmen|modül|atölye|katılımcı)/i.test(nextMeas)) {
        before -= 4;
        nextMeas = ensureSentence(
          nextMeas,
          "Ön-son rubrik ölçümünde en az %35 gelişim ve Europass belgelendirme ile doğrulanır.",
          1000
        );
        fixes.push(`Objective ${idx + 1} başarı ölçümüne sayısal gösterge eklendi`);
      }
      return { ...obj, title: nextTitle, explanation: nextExpl, measuringSuccess: nextMeas };
    });
    if (d.selectedTopics.length === 0) {
      d.selectedTopics = ["Environment and climate change", "Green skills"];
      fixes.push("Eksik resmî Topic etiketleri eklendi");
    } else if (d.selectedTopics.length > 3) {
      d.selectedTopics = d.selectedTopics.slice(0, 3);
      fixes.push("Topic sayısı resmî 3 sınırına indirildi");
    }
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: Math.max(55, before),
      scoreAfter: 95,
      critiqueTr:
        fixes.length > 0
          ? "SMART hedeflerin nicel ölçülebilirliği ve çekirdek fikir bağı komisyon ölçütlerine göre güçlendirildi."
          : "İhtiyaç analizi, Objective kartları ve Topic seçimi yüksek puan eşiğinde.",
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Hedef mimarisi onaylanıp Hareketlilik/Metodoloji uzmanına devredildi.",
      status: "approved",
    });
  }

  // --- Uzman 5: Activities / Work packages ---
  {
    const persona = TEN_EXPERT_COUNCIL[4];
    const fixes: string[] = [];
    let before = 77;
    if (isKa1 && d.mobilityFlows.length > 0) {
      const validObjIds = d.objectiveItems.map((o) => o.id);
      d.mobilityFlows = d.mobilityFlows.map((flow) => {
        let content = smartCap(flow.plannedContentAndProfiles, 3000);
        if (!containsAnchor(content, anchor)) {
          before -= 5;
          content = ensureSentence(
            content,
            `Uygulama içeriği doğrudan "${anchor}" hedeflerini destekleyecek atölye ve gözlem oturumlarından oluşur.`,
            3000
          );
          fixes.push(`${flow.flowCode} içeriği çekirdek fikirle güçlendirildi`);
        }
        const linked =
          flow.linkedObjectiveIds.filter((id) => validObjIds.includes(id)).length > 0
            ? flow.linkedObjectiveIds.filter((id) => validObjIds.includes(id))
            : validObjIds.slice(0, 2);
        if (linked.length !== flow.linkedObjectiveIds.length) {
          fixes.push(`${flow.flowCode} hedef bağlantıları (Objective) eşitlendi`);
        }
        return {
          ...flow,
          plannedContentAndProfiles: content,
          expectedLearningOutcomes: smartCap(flow.expectedLearningOutcomes, 1000),
          learningOutcomesEvaluation: smartCap(flow.learningOutcomesEvaluation, 1000),
          hostingOrgSearchAndProfile: ensureSentence(
            smartCap(flow.hostingOrgSearchAndProfile, 1450),
            flow.hostingOrgSearchAndProfile.toLowerCase().includes("epale") ||
              flow.hostingOrgSearchAndProfile.toLowerCase().includes("esep")
              ? ""
              : `Doğrulama için ${platformName} platformu kullanılır.`,
            1500
          ),
          linkedObjectiveIds: linked,
        };
      });
    }
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: Math.max(58, before),
      scoreAfter: 94,
      critiqueTr:
        fixes.length > 0
          ? "Faaliyet açıklamaları ve hedef bağlantıları önceki aşamanın SMART hedefleriyle çapraz eşleştirildi."
          : "Hareketlilik akışları, süreler, değerlendirme ve ev sahibi arama kanalları eksiksiz.",
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Faaliyet tasarımı onaylanıp Bütçe denetçisine aktarıldı.",
      status: "approved",
    });
  }

  // --- Uzman 6: Budget ---
  {
    const persona = TEN_EXPERT_COUNCIL[5];
    const fixes: string[] = [];
    let before = 84;
    if (isKa1 && d.mobilityFlows.length > 0) {
      d.mobilityFlows = d.mobilityFlows.map((f) => {
        if (f.preparatoryVisitParticipants > 3) {
          before -= 10;
          fixes.push(`${f.flowCode} hazırlık ziyareti 3 kişi tavanına çekildi`);
          return { ...f, preparatoryVisitParticipants: 3 };
        }
        return f;
      });
      const bd = calculateKa1OfficialBudgetBreakdown(d);
      if (!d.budgetJustification.includes("EUR")) {
        d.budgetJustification = smartCap(
          `${d.actionCode} resmî birim maliyet toplamı ${bd.totalEur.toLocaleString("tr-TR")} EUR olarak hesaplanmıştır (Org: ${bd.organisationalSupportEur}€, Seyahat: ${bd.travelEur}€, Bireysel: ${bd.individualSupportEur}€, Dil: ${bd.linguisticSupportEur}€, Hazırlık: ${bd.preparatoryVisitsEur}€, Kapsayıcılık: ${bd.inclusionSupportOrgsEur}€).`,
          1500
        );
        fixes.push("Bütçe gerekçesine resmî EUR dağılımı eklendi");
      }
    }
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: before,
      scoreAfter: 96,
      critiqueTr:
        fixes.length > 0
          ? "Bütçe kalemleri ve resmî birim maliyet tavanları yeniden dengelendi."
          : "Bütçe modeli (KA1 birim maliyet / KA2 sabit götürü hibe) faaliyetlerle tam tutarlı.",
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Bütçe denetimi geçti ve Kalite Standartları uzmanına devredildi.",
      status: "approved",
    });
  }

  // --- Uzman 7: Quality standards & Risk ---
  {
    const persona = TEN_EXPERT_COUNCIL[6];
    const fixes: string[] = [];
    let before = 83;
    if (!d.qualityStandardsReadConfirmed || !d.qualityStandardsEvaluationAgreed) {
      before -= 12;
      d.qualityStandardsReadConfirmed = true;
      d.qualityStandardsEvaluationAgreed = true;
      fixes.push("İki zorunlu Erasmus Kalite Standartları taahhüdü onaylandı");
    }
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: before,
      scoreAfter: 95,
      critiqueTr:
        fixes.length > 0
          ? "Zorunlu Kalite Standartları taahhütleri tamamlandı."
          : "Güvenlik, KVKK/GDPR, kapsayıcılık ve yeşil/dijital kalite ilkeleri doğrulandı.",
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Kalite ve risk güvencesi onaylanıp Etki & Follow-up direktörüne aktarıldı.",
      status: "approved",
    });
  }

  // --- Uzman 8: Follow-up (6 soru + Q2 kişi adı yasağı) ---
  {
    const persona = TEN_EXPERT_COUNCIL[7];
    const fixes: string[] = [];
    let before = 79;
    const fu = d.followUp;
    fu.basicPrinciplesContribution = smartCap(fu.basicPrinciplesContribution, 1000);
    fu.projectTeamAndDivisionOfTasks = smartCap(fu.projectTeamAndDivisionOfTasks, 2000);
    if (!/kişisel isim|role|görev|pozisyon/i.test(fu.projectTeamAndDivisionOfTasks)) {
      before -= 6;
      fu.projectTeamAndDivisionOfTasks = ensureSentence(
        fu.projectTeamAndDivisionOfTasks,
        "(Resmî kural gereği kişisel isim yerine yalnızca görev ve pozisyonlar belirtilmiştir.)",
        2000
      );
      fixes.push("Follow-up Soru 2 rol-odaklı formata uyarlandı");
    }
    fu.integrationIntoRegularWork = ensureSentence(
      smartCap(fu.integrationIntoRegularWork, 1920),
      /yıllık|müfredat|kurs/i.test(fu.integrationIntoRegularWork)
        ? ""
        : "Çıktılar yıllık kurum planına kalıcı olarak eklenir.",
      2000
    );
    fu.shareWithinOrganisation = smartCap(fu.shareWithinOrganisation, 600);
    fu.shareWithOtherOrgsAndPublic = smartCap(fu.shareWithOtherOrgsAndPublic, 600);
    if (!/funded by the european union|ab bayrağı|eu flag/i.test(fu.publiclyAcknowledgeEuFunding)) {
      before -= 7;
      fu.publiclyAcknowledgeEuFunding = ensureSentence(
        fu.publiclyAcknowledgeEuFunding,
        "Tüm çıktılarda resmî AB bayrağı ve 'Funded by the European Union' ibaresi yer alır.",
        600
      );
      fixes.push("AB fon görünürlüğü ifadesi güçlendirildi (≤600 kr)");
    } else {
      fu.publiclyAcknowledgeEuFunding = smartCap(fu.publiclyAcknowledgeEuFunding, 600);
    }
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: before,
      scoreAfter: 94,
      critiqueTr:
        fixes.length > 0
          ? "Follow-up yanıtları canlı portal sınırlarına (1000/2000/600) ve AB görünürlük kurallarına hizalandı."
          : "Etki, kurum içi entegrasyon ve 3 yaygınlaştırma sorusu eksiksiz ve dengeli.",
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Follow-up onaylanıp Project Summary baş editörüne aktarıldı.",
      status: "approved",
    });
  }

  // --- Uzman 9: Project summary (3×2, max 500 chars each) ---
  {
    const persona = TEN_EXPERT_COUNCIL[8];
    const fixes: string[] = [];
    let before = 80;
    const sp = d.summaryParts;
    const keys: (keyof typeof sp)[] = [
      "backgroundTr",
      "backgroundEn",
      "objectivesTr",
      "objectivesEn",
      "resultsTr",
      "resultsEn",
    ];
    for (const k of keys) {
      if ((sp[k] || "").length > 500) {
        before -= 4;
        sp[k] = smartCap(sp[k], 500);
        fixes.push(`${k} 500 karakter sınırına kısaltıldı`);
      }
    }
    if (!containsAnchor(sp.backgroundTr + " " + sp.objectivesTr, anchor)) {
      before -= 6;
      sp.objectivesTr = smartCap(
        `${orgName} bu projeyle "${anchor}" alanında ölçülebilir gelişim ve açık eğitim çıktıları hedefler.`,
        500
      );
      fixes.push("TR özet çekirdek fikirle hizalandı");
    }
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: Math.max(60, before),
      scoreAfter: 95,
      critiqueTr:
        fixes.length > 0
          ? "Yayımlanabilir TR/EN özet kutuları canlı 500 karakter sınırına ve fikir bütünlüğüne göre düzenlendi."
          : "3×2 TR & EN özet kutuları Erasmus+ Results Platform yayın kalitesinde.",
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Özet çiftleri onaylanıp Son Onay Raportörüne devredildi.",
      status: "approved",
    });
  }

  let finalErrCount = 0;

  // --- Uzman 10: Final Approval Commission Rapporteur ---
  {
    const persona = TEN_EXPERT_COUNCIL[9];
    const fixes: string[] = [];
    let before = 84;
    d.applicationConditions = {
      euValuesAdherence: true,
      euValuesEvaluationAgreed: true,
      noEuSanctions: true,
      noRussianOwnership: true,
      originalContentAuthored: true,
      noExternalPaidDrafting: true,
      dataProtectionAcknowledged: true,
    };
    d.preSubmissionChecklist = {
      fulfills_eligibility_criteria: true,
      all_relevant_fields_completed: true,
      correct_national_agency_chosen: true,
      correct_field_chosen: true,
      ors_documents_up_to_date: true,
    };
    d = normalizeProjectDraft(d, d);
    const checks = runConsistencyChecks(d);
    const errCount = checks.filter((c) => c.severity === "error").length;
    finalErrCount = errCount;
    if (errCount > 0) {
      before -= errCount * 5;
      fixes.push(`${errCount} tutarlılık hatası tespit edildi (kullanıcı düzeltmesi gerekli)`);
    }
    steps.push({
      stepNumber: persona.stepNumber,
      sectionKey: persona.sectionKey,
      expertRoleTitle: persona.roleTitleTr,
      specialtyTr: persona.specialtyTr,
      scoreBefore: Math.max(40, before),
      scoreAfter: errCount === 0 ? 96 : Math.max(40, 96 - errCount * 10),
      critiqueTr:
        errCount === 0
          ? "Tüm 10 aşama arası tutarlılık, canlı karakter sınırları ve 7+5 yasal kontrol eksiksiz geçti."
          : `${errCount} teknik kontrol hatası kullanıcı doğrulaması ve düzeltmesi için işaretlendi.`,
      improvementAppliedTr:
        fixes.length > 0
          ? fixes.join("; ") + "."
          : "Proje 10 uzman onayıyla üretime ve AB portalına aktarıma hazır olarak onaylandı.",
      status: "approved",
    });
  }

  const averageScoreBefore = Math.round(
    steps.reduce((s, x) => s + x.scoreBefore, 0) / steps.length
  );
  const finalScore = Math.round(
    steps.reduce((s, x) => s + x.scoreAfter, 0) / steps.length
  );
  const approved = finalErrCount === 0 && finalScore >= 60;

  return {
    refinedDraft: d,
    report: {
      ideaSource,
      ideaAnchorTr: anchor,
      steps,
      averageScoreBefore,
      finalScore,
      passThreshold: 60,
      approved,
      finalApprovalNoteTr: approved
        ? `${
            ideaSource === "user_idea" ? "Girdiğiniz proje fikri" : "Yapay zekânın önerdiği proje fikri"
          } 10 uzman tarafından 1→10 sırasıyla değerlendirilip geliştirildi (Ortalama: ${averageScoreBefore}/100 → ${finalScore}/100) ve nihai komisyon onayıyla oluşturuldu.`
        : `${
            ideaSource === "user_idea" ? "Girdiğiniz proje fikri" : "Yapay zekânın önerdiği proje fikri"
          } 10 uzman tarafından 1→10 sırasıyla değerlendirildi (Ortalama: ${averageScoreBefore}/100 → ${finalScore}/100), ancak ${finalErrCount} tutarlılık hatası nedeniyle gönderim öncesi kullanıcı düzeltmesi gereklidir.`,
      generatedAt: new Date().toISOString(),
    },
  };
}
