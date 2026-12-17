import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { generateContentWithFallback } from "@/lib/ai/gemini-model";
import { getActionRuleSpec } from "@/lib/erasmus/rules";
import {
  ProjectPreparationDraft,
  runConsistencyChecks,
} from "@/lib/erasmus/consistency";

export interface CriterionReviewItem {
  criterionTr: string;
  maxPoints: number;
  estimatedPoints: number;
  commentTr: string;
}

export interface StrategyPatternItem {
  patternTr: string;
  acceptedPracticeTr: string;
  rejectedPitfallTr: string;
  actionForThisProjectTr: string;
}

export interface ProjectReviewResult {
  mode: "gemini_live" | "deterministic_fallback";
  estimatedAcceptancePct: number;
  verdictLabelTr: string;
  summaryTr: string;
  criterionBreakdown: CriterionReviewItem[];
  pros: string[];
  cons: string[];
  acceptedVsRejectedStrategy: StrategyPatternItem[];
  priorityFixes: string[];
  disclaimerTr: string;
}

function buildDeterministicReview(
  draft: ProjectPreparationDraft
): ProjectReviewResult {
  const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
  const checks = runConsistencyChecks(draft);
  const errors = checks.filter((c) => c.severity === "error");
  const warnings = checks.filter((c) => c.severity === "warning");

  const baseScore = Math.max(
    28,
    Math.min(88, 84 - errors.length * 14 - warnings.length * 6)
  );

  const criterionBreakdown: CriterionReviewItem[] = spec.awardCriteria.map(
    (ac) => {
      const ratio = Math.max(0.42, Math.min(0.92, baseScore / 100));
      const est = Math.round(ac.maxPoints * ratio);
      return {
        criterionTr: ac.titleTr,
        maxPoints: ac.maxPoints,
        estimatedPoints: est,
        commentTr:
          est >= ac.minPassPoints + 4
            ? "Temel rehber beklentileriyle uyumlu; ölçülebilir kanıtlarla daha da güçlendirilebilir."
            : "Eşik puana yakın; değerlendiricilerin aradığı somut veri ve gösterge detayları artırılmalı.",
      };
    }
  );

  const pros: string[] = [
    `${draft.actionCode} (${draft.callYear}) eylem çerçevesi ve ${draft.durationMonths} aylık takvim yapısı tanımlı.`,
    `${draft.partners.length} kurumun yer aldığı uluslararası ortaklık kurgusu oluşturulmuş.`,
    `${draft.workPackages.length} iş paketi / faaliyet bloğu ile uygulama akışı bölümlendirilmiş.`,
  ];

  const cons: string[] = [
    ...errors.map((e) => `Kritik Kural Eksiği — ${e.titleTr}: ${e.detailTr}`),
    ...warnings.map((w) => `Geliştirme Alanı — ${w.titleTr}: ${w.detailTr}`),
  ];
  if (cons.length === 0) {
    cons.push(
      "İhtiyaç analizinde kurum içi sayısal baseline verileri (anket/başarı oranı) daha belirgin sunulabilir."
    );
  }

  return {
    mode: "deterministic_fallback",
    estimatedAcceptancePct: baseScore,
    verdictLabelTr:
      baseScore >= 75
        ? "Güçlü Başvuru Hazırlığı"
        : baseScore >= 58
        ? "Orta Düzey — Revizyon Önerilir"
        : "Yüksek Ret Riski — Kritik Eksikler Var",
    summaryTr: `Bu ön inceleme, ${draft.actionCode} (${draft.callYear}) değerlendirme ölçütleri ile kural tutarlılık denetimi (${errors.length} hata, ${warnings.length} uyarı) temel alınarak oluşturuldu.`,
    criterionBreakdown,
    pros,
    cons,
    acceptedVsRejectedStrategy: [
      {
        patternTr: "Kanıta Dayalı İhtiyaç Analizi",
        acceptedPracticeTr:
          "Kabul edilen projeler yerel okul/kurum verileri, anket sonuçları ve somut boşluklarla başlar.",
        rejectedPitfallTr:
          "Reddedilen projeler genel Avrupa sorunlarını anlatır ancak kendi kurumunun verisini sunmaz.",
        actionForThisProjectTr:
          "İhtiyaç analizi bölümüne son 1 yıla ait sayısal öğrenci/öğretmen verisi ekleyin.",
      },
      {
        patternTr: "İş Paketleri ve Bütçe Orantısı",
        acceptedPracticeTr:
          "Başarılı başvurular her iş paketinin çıktısını somut hedef sayılar ve açık lisanslı ürünlerle bağlar.",
        rejectedPitfallTr:
          "Reddedilen başvurularda bütçe dağılımı ile somut teslimatlar arasında kopukluk görülür.",
        actionForThisProjectTr:
          "Her iş paketi için en az 2 ölçülebilir KPI ve bütçe kalemi gerekçesi netleştirin.",
      },
      {
        patternTr: "Sürdürülebilirlik ve Yaygınlaştırma",
        acceptedPracticeTr:
          "Kabul alan projeler hibe sonrası çıktıların okul müfredatında ve eTwinning/EPALE üzerinde nasıl yaşayacağını gösterir.",
        rejectedPitfallTr:
          "Yalnızca sosyal medya paylaşımı yazan yaygınlaştırma planları düşük etki puanı alır.",
        actionForThisProjectTr:
          "Açık Eğitim Kaynakları (OER / CC-BY) ve hibe sonrası kurumsal entegrasyon takvimi ekleyin.",
      },
    ],
    priorityFixes: [
      ...(errors.length > 0
        ? errors.map((e) => `${e.titleTr} hatasını giderin.`)
        : ["Tüm iş paketlerindeki sayısal başarı göstergelerini gözden geçirin."]),
      "Ortak kurumların tamamlayıcı uzmanlıklarını ve Avrupa katma değerini 1 paragrafta somutlaştırın.",
    ],
    disclaimerTr:
      "Bu analiz yapay zekâ ve doğrulanmış Erasmus+ değerlendirme ölçütlerine dayalı bir hazırlık öngörüsüdür; resmî Ulusal Ajans değerlendirmesi veya hibe garantisi değildir.",
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { draft?: ProjectPreparationDraft };
    if (!body.draft) {
      return NextResponse.json(
        { error: "MISSING_DRAFT", messageTr: "İncelenecek proje taslağı bulunamadı." },
        { status: 400 }
      );
    }

    const draft = body.draft;
    const spec = getActionRuleSpec(draft.actionCode, draft.callYear);
    const checks = runConsistencyChecks(draft);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(buildDeterministicReview(draft));
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `Sen deneyimli bir Erasmus+ Ulusal Ajans bağımsız dış uzman değerlendiricisisin.
Görevin: Aşağıdaki Erasmus+ proje taslağını, geçmişte KABUL EDİLEN ve REDDEDİLEN Erasmus+ projelerindeki değerlendirme kalıplarıyla karşılaştırarak titiz, objektif ve uygulanabilir bir inceleme raporu üretmek.

RESMÎ ÇAĞRI BAĞLAMI:
- Eylem Kodu: ${draft.actionCode} (${spec.titleTr})
- Çağrı Yılı: ${draft.callYear} (Doğrulama: ${spec.sourceMeta.verificationState})
- Değerlendirme Ölçütleri (Toplam 100 Puan, Eşik ${spec.totalPassThreshold}):
${spec.awardCriteria
  .map((c) => `  * ${c.titleTr}: Azami ${c.maxPoints} puan (Eşik: ${c.minPassPoints})`)
  .join("\n")}

OTOMATİK KURAL KONTROL SONUÇLARI:
${checks.map((c) => `- [${c.severity.toUpperCase()}] ${c.titleTr}: ${c.detailTr}`).join("\n")}

PROJE TASLAĞI:
- Başlık: ${draft.title}
- Öncelik: ${draft.priorityTheme}
- Hedef Kitle: ${draft.targetAgeGroup}
- Süre: ${draft.durationMonths} ay
- Özet: ${draft.summary}
- İhtiyaç Analizi: ${draft.needsAnalysis}
- Hedefler: ${draft.objectives}
- Metodoloji: ${draft.activitiesAndMethodology}
- Ortaklar (${draft.partners.length}): ${draft.partners
      .map((p) => `${p.orgName} (${p.countryIso2}, ${p.role})`)
      .join(", ")}
- İş Paketleri (${draft.workPackages.length}): ${draft.workPackages
      .map((w) => `${w.code} ${w.title} (%${w.allocatedSharePercent}, Ay ${w.startMonth}-${w.endMonth}): ${w.indicators}`)
      .join(" | ")}
- Yaygınlaştırma: ${draft.disseminationPlan}
- Sürdürülebilirlik: ${draft.sustainabilityPlan}
- Risk Önlemleri: ${draft.riskMitigation}
- Bütçe Gerekçesi: ${draft.budgetJustification}

KURALLAR:
1. Hibe garantisi verme; tahmini kabul/uygunluk yüzdesini (0-100) gerçekçi ve dürüst hesapla (kural hatası varsa puanı kır).
2. Kabul edilen projelerin güçlü alışkanlıkları ile reddedilen projelerin sık yapılan hatalarını bu projeye özel somut stratejiye dönüştür.
3. Yalnızca geçerli JSON döndür, başka açıklama veya markdown ekleme.

JSON ŞEMASI:
{
  "estimatedAcceptancePct": number,
  "verdictLabelTr": "string",
  "summaryTr": "string (2-3 cümle)",
  "criterionBreakdown": [
    { "criterionTr": "string", "maxPoints": number, "estimatedPoints": number, "commentTr": "string" }
  ],
  "pros": ["string (3-5 madde)"],
  "cons": ["string (3-5 madde)"],
  "acceptedVsRejectedStrategy": [
    {
      "patternTr": "string",
      "acceptedPracticeTr": "string",
      "rejectedPitfallTr": "string",
      "actionForThisProjectTr": "string"
    }
  ],
  "priorityFixes": ["string (3-4 öncelikli aksiyon)"]
}`;

    const { response } = await generateContentWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          temperature: 0.35,
          responseMimeType: "application/json",
        },
      },
      "standard"
    );

    const rawText = response.text?.trim() || "";
    const parsed = JSON.parse(rawText) as Partial<ProjectReviewResult>;

    const result: ProjectReviewResult = {
      mode: "gemini_live",
      estimatedAcceptancePct: Math.max(
        5,
        Math.min(95, Number(parsed.estimatedAcceptancePct ?? 68))
      ),
      verdictLabelTr: parsed.verdictLabelTr || "Değerlendirme Tamamlandı",
      summaryTr: parsed.summaryTr || "",
      criterionBreakdown: Array.isArray(parsed.criterionBreakdown)
        ? parsed.criterionBreakdown
        : buildDeterministicReview(draft).criterionBreakdown,
      pros: Array.isArray(parsed.pros) ? parsed.pros : [],
      cons: Array.isArray(parsed.cons) ? parsed.cons : [],
      acceptedVsRejectedStrategy: Array.isArray(parsed.acceptedVsRejectedStrategy)
        ? parsed.acceptedVsRejectedStrategy
        : [],
      priorityFixes: Array.isArray(parsed.priorityFixes)
        ? parsed.priorityFixes
        : [],
      disclaimerTr:
        "Bu inceleme Gemini yapay zekâ ve 2026 Erasmus+ değerlendirme ölçütleriyle üretilmiş bir hazırlık analizidir; resmî Ulusal Ajans kararı veya hibe garantisi değildir.",
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("[ErasMoveL AI Review] Fallback triggered:", err);
    return NextResponse.json(
      {
        error: "REVIEW_ERROR",
        messageTr: "İnceleme sırasında geçici bir hata oluştu; lütfen tekrar deneyin.",
      },
      { status: 500 }
    );
  }
}
