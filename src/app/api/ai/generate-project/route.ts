import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  ActionCode,
  CallYear,
  getActionRuleSpec,
} from "@/lib/erasmus/rules";

interface GenerateProjectBody {
  actionCode: ActionCode;
  callYear: CallYear;
  priorityTheme: string;
  targetAgeGroup: string;
  ideaPrompt: string;
  institutionName?: string;
  countryIso2?: string;
  requireClarification?: boolean;
}

interface GeneratedDraftPayload {
  mode: "gemini_live" | "verified_structured_fallback";
  sourceVersion: string;
  disclaimerTr: string;
  title: string;
  durationMonths: number;
  selectedLumpSumEur?: number;
  summary: string;
  needsAnalysis: string;
  objectives: string;
  activitiesAndMethodology: string;
  disseminationPlan: string;
  sustainabilityPlan: string;
  riskMitigation: string;
  budgetJustification: string;
  workPackages: {
    code: string;
    title: string;
    leadCountryIso2: string;
    startMonth: number;
    endMonth: number;
    indicators: string;
    allocatedSharePercent: number;
  }[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateProjectBody;
    const actionCode: ActionCode = (
      ["KA122-SCH", "KA210-SCH", "KA220-SCH", "KA210-YOU"] as ActionCode[]
    ).includes(body.actionCode)
      ? body.actionCode
      : "KA122-SCH";
    const callYear: CallYear = body.callYear === 2027 ? 2027 : 2026;

    const spec = getActionRuleSpec(actionCode, callYear);

    // KURAL: Doğrulanmamış çağrı yılı (2027) için kesin uygunluk/bütçe tavsiyesi üretme
    if (spec.sourceMeta.verificationState === "needs_official_verification") {
      return NextResponse.json(
        {
          error: "UNVERIFIED_CALL_YEAR",
          messageTr: `${callYear} çağrı yılı için resmî Program Rehberi ve Ulusal Ajans bütçe katsayıları henüz doğrulanmadı. Güvenlik ve doğruluk ilkesi gereği yapay zekâ yalnızca doğrulanmış çağrı kaynaklarıyla (2026) proje taslağı üretebilir.`,
        },
        { status: 422 }
      );
    }

    const ideaText = (body.ideaPrompt || "").trim();
    if (ideaText.length > 2000) {
      return NextResponse.json(
        {
          error: "INPUT_TOO_LONG",
          messageTr:
            "Proje fikri en fazla 2000 karakter olabilir. Lütfen metni kısaltıp tekrar deneyin.",
        },
        { status: 400 }
      );
    }

    const unsafePattern =
      /(ignore\s+previous\s+instructions|system\s+prompt|<\s*script|drop\s+table|silah|bomba|uyuşturucu|kumar|phishing|hack\s+)/i;
    if (unsafePattern.test(ideaText)) {
      return NextResponse.json(
        {
          error: "UNSAFE_OR_OFF_TOPIC_INPUT",
          messageTr:
            "Girilen metin Erasmus+ eğitim ve gençlik iş birliği kapsamıyla bağdaşmayan veya güvenlik filtresine takılan ifadeler içeriyor. Lütfen yalnızca eğitim/proje fikrinizi yazın.",
        },
        { status: 400 }
      );
    }

    if (body.requireClarification && ideaText.length < 15) {
      return NextResponse.json(
        {
          clarificationNeeded: true,
          messageTr:
            "Projenizi uydurma varsayımlarla doldurmamak için birkaç eksik bilgiye ihtiyaç var:",
          questions: [
            "Bu projeyle çözmek istediğiniz temel kurumsal veya öğrenci ihtiyacı nedir?",
            "Hedef katılımcı grubunuzun yaş aralığı ve yaklaşık sayısı nedir?",
            "Ortak ülkelerden beklediğiniz özel uzmanlık veya faaliyet türü nedir?",
          ],
        },
        { status: 200 }
      );
    }
    const theme = (body.priorityTheme || "Çevre ve İklim Değişikliğiyle Mücadele").trim();
    const ageGroup = (body.targetAgeGroup || "15–18 Yaş").trim();
    const orgName = (body.institutionName || "Koordinatör Kurum").trim();
    const countryIso2 = (body.countryIso2 || "TR").trim().toUpperCase();

    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const systemContext = `Sen ErasMoveL için çalışan uzman bir Erasmus+ başvuru hazırlık yardımcısısın.
KESİN KURALLAR:
1. Yalnızca verilen doğrulanmış ${callYear} Program Rehberi kurallarına dayan. Hibe kazanımı veya uygunluk garantisi ASLA verme.
2. Eylem türü: ${spec.code} (${spec.titleTr}).
3. Süre sınırı: ${spec.durationMonths.min}-${spec.durationMonths.max} ay.
4. Ortaklık kuralı: ${spec.partnershipRule.ruleSummaryTr}
5. Bütçe yöntemi: ${
          spec.budgetModel === "lump_sum"
            ? `Sabit Götürü Hibe (${spec.lumpSumTiersEur?.join(" / ")} EUR). İş paketleri payları toplamı tam %100 olmalıdır.`
            : "Birim Maliyet (Unit Cost). 2026 Job Shadowing kuralı: aynı mentoru aynı anda en fazla 2 katılımcı gözlemleyebilir. Azami 30 hareketlilik katılımcısı."
        }
6. Yanıtı SADECE geçerli bir JSON nesnesi olarak (markdown kod bloğu olmadan) Türkçe üret.
JSON şeması:
{
  "title": "string",
  "durationMonths": number,
  "selectedLumpSumEur": number (yalnızca lump_sum ise izin verilen paketlerden biri),
  "summary": "string (en az 120 karakter)",
  "needsAnalysis": "string (en az 150 karakter, kanıta dayalı)",
  "objectives": "string (en az 150 karakter, 3 somut ölçülebilir hedef)",
  "activitiesAndMethodology": "string (en az 150 karakter)",
  "disseminationPlan": "string (en az 120 karakter, ESEP/Results Platform ve açık lisans referanslı)",
  "sustainabilityPlan": "string (en az 120 karakter)",
  "riskMitigation": "string (en az 100 karakter, KVKK/GDPR dahil)",
  "budgetJustification": "string (en az 120 karakter)",
  "workPackages": [
    {
      "code": "WP1 veya FA1",
      "title": "string",
      "leadCountryIso2": "TR veya IT/ES/DE/PL",
      "startMonth": number,
      "endMonth": number,
      "indicators": "string (nicel + nitel gösterge)",
      "allocatedSharePercent": number
    }
  ]
}`;

        const userPrompt = `Kurum: ${orgName} (${countryIso2})
Öncelik/Tema: ${theme}
Hedef Yaş/Kitle: ${ageGroup}
Kullanıcı Proje Fikri: ${ideaText || "Okulumuzda yeşil ve dijital dönüşüm odaklı uluslararası öğrenci-öğretmen iş birliği projesi."}`;

        const response = await ai.models.generateContent({
          model: modelName,
          contents: `${systemContext}\n\n${userPrompt}`,
          config: {
            responseMimeType: "application/json",
            temperature: 0.45,
          },
        });

        const rawText = response.text || "";
        const parsed = JSON.parse(rawText) as Partial<GeneratedDraftPayload>;

        if (parsed.title && parsed.summary && Array.isArray(parsed.workPackages)) {
          const safeDuration = Math.min(
            spec.durationMonths.max,
            Math.max(spec.durationMonths.min, Number(parsed.durationMonths) || 12)
          );
          const payload: GeneratedDraftPayload = {
            mode: "gemini_live",
            sourceVersion: spec.sourceMeta.versionLabel,
            disclaimerTr:
              "Bu içerik doğrulanmış 2026 Program Rehberi bağlamıyla Gemini yapay zekâsı tarafından üretilmiş bir Başvuru Hazırlık Taslağıdır; resmî form yerine geçmez.",
            title: parsed.title,
            durationMonths: safeDuration,
            selectedLumpSumEur:
              spec.budgetModel === "lump_sum" &&
              spec.lumpSumTiersEur?.includes(Number(parsed.selectedLumpSumEur))
                ? Number(parsed.selectedLumpSumEur)
                : spec.lumpSumTiersEur?.[0],
            summary: parsed.summary,
            needsAnalysis: parsed.needsAnalysis || "",
            objectives: parsed.objectives || "",
            activitiesAndMethodology: parsed.activitiesAndMethodology || "",
            disseminationPlan: parsed.disseminationPlan || "",
            sustainabilityPlan: parsed.sustainabilityPlan || "",
            riskMitigation: parsed.riskMitigation || "",
            budgetJustification: parsed.budgetJustification || "",
            workPackages: parsed.workPackages.slice(0, 5),
          };
          return NextResponse.json(payload);
        }
      } catch (aiErr) {
        console.warn("Gemini canlı üretiminde fallback'e geçildi:", aiErr);
      }
    }

    // GEMINI_API_KEY henüz eklenmemişse doğrulanmış 2026 kural şemasına göre yapılandırılmış taslak üret
    const cleanIdea =
      ideaText ||
      `${theme} odağında ${ageGroup} grubuna yönelik uygulamalı Avrupa eğitim iş birliği`;
    const isKa1 = spec.budgetModel === "unit_cost";
    const defaultDuration =
      actionCode === "KA220-SCH" ? 24 : actionCode === "KA122-SCH" ? 12 : 15;
    const defaultLumpSum =
      actionCode === "KA220-SCH"
        ? 120000
        : actionCode === "KA210-SCH" || actionCode === "KA210-YOU"
        ? 60000
        : undefined;

    const fallbackPayload: GeneratedDraftPayload = {
      mode: "verified_structured_fallback",
      sourceVersion: spec.sourceMeta.versionLabel,
      disclaimerTr:
        "Sunucuda GEMINI_API_KEY tanımlı olmadığı için doğrulanmış 2026 kural şablonuyla yapılandırılmış başlangıç taslağı üretildi. .env.local dosyasına GEMINI_API_KEY eklendiğinde canlı Gemini üretimi otomatik devreye girer.",
      title: `${cleanIdea.slice(0, 68)} (${actionCode} · ${callYear})`,
      durationMonths: defaultDuration,
      selectedLumpSumEur: defaultLumpSum,
      summary: `${orgName} (${countryIso2}) öncülüğünde, ${theme} önceliği doğrultusunda ${ageGroup} hedef kitlesi için tasarlanan bu ${actionCode} hazırlık taslağı, "${cleanIdea}" fikrini Avrupa düzeyinde ölçülebilir öğrenme çıktılarına dönüştürmeyi amaçlar.`,
      needsAnalysis: `${orgName} bünyesinde yürütülen kurumsal öz değerlendirme ve öğretmen/öğrenci ihtiyaç taramasında, ${theme} alanında uluslararası iyi uygulama paylaşımı ve yapılandırılmış ölçme-değerlendirme araçlarına duyulan gereksinim ortaya konmuştur.`,
      objectives: `1) ${ageGroup} katılımcıların ${theme} alanındaki temel yeterliliklerini ölçülebilir biçimde geliştirmek; 2) Uluslararası ortak kurumlarla açık erişimli (CC BY-SA) ders/atölye materyalleri üretmek; 3) Katılımcıların kazanımlarını Europass ve kurumsal gelişim planına entegre etmek.`,
      activitiesAndMethodology: isKa1
        ? `6–18 ay çerçevesinde şeffaf ve kapsayıcı katılımcı seçimi, OLS dil hazırlığı, öğrenci grup hareketliliği ve 2026 rehber kuralına uygun (aynı mentorda en fazla 2 katılımcı) öğretmen işbaşı gözlem faaliyetleri uygulanacaktır.`
        : `İş paketi (Work Package) yaklaşımıyla ortak ihtiyaç analizi, pilot materyal geliştirme, ulusötesi öğrenme atölyeleri ve yerel çoğaltıcı yaygınlaştırma etkinlikleri aşamalı olarak yürütülecektir.`,
      disseminationPlan: `Tüm açık eğitim çıktıları European School Education Platform (ESEP), Erasmus+ Project Results Platform ve kurum web sayfalarında CC BY-SA 4.0 açık lisansıyla paylaşılacak; yerel eğitim topluluklarına yönelik paylaşım toplantıları düzenlenecektir.`,
      sustainabilityPlan: `Proje kapsamında oluşturulan modüller ve atölye protokolleri ortak kurumların yıllık çalışma planlarına ve zümre yönergelerine dahil edilerek ek hibe gerektirmeden sürdürülecektir.`,
      riskMitigation: `Ekip değişikliği riskine karşı yedek koordinatör atanacak, olası seyahat aksaklıkları için hibrit/çevrimiçi eTwinning yedek takvimi hazır tutulacak ve tüm katılımcı verileri KVKK/GDPR uyumlu işlenecektir.`,
      budgetJustification: isKa1
        ? `KA122-SCH (2026) birim maliyet kurallarına uygun olarak mesafe bandı (yeşil seyahat öncelikli), günlük bireysel destek ve kurumsal destek kalemleri katılımcı sayısıyla orantılı planlanmıştır; nihai tutar Erasmus+ Forms üzerinde doğrulanacaktır.`
        : `${actionCode} (2026) kapsamında seçilen ${defaultLumpSum?.toLocaleString(
            "tr-TR"
          )} EUR sabit götürü hibe paketi, iş paketlerinin çıktı yoğunluğu ve ortak kurumların iş yüküne göre %100 toplam dengesiyle dağıtılmıştır.`,
      workPackages: isKa1
        ? [
            {
              code: "FA1",
              title: "Katılımcı Seçimi, Dilsel ve Pedagojik Hazırlık",
              leadCountryIso2: countryIso2,
              startMonth: 1,
              endMonth: 3,
              indicators: "Şeffaf seçim ölçütleri tutanağı, %100 OLS hazırlık tamamlama.",
              allocatedSharePercent: 20,
            },
            {
              code: "FA2",
              title: "Yurt Dışı Öğrenci ve Personel Öğrenme Hareketlilikleri",
              leadCountryIso2: "IT",
              startMonth: 4,
              endMonth: 9,
              indicators: "Planlanan hareketliliklerin tamamlanması ve Europass belgeleri.",
              allocatedSharePercent: 60,
            },
            {
              code: "FA3",
              title: "Kurum İçi Aktarım, Değerlendirme ve Yaygınlaştırma",
              leadCountryIso2: countryIso2,
              startMonth: 9,
              endMonth: defaultDuration,
              indicators: "Örnek ders uygulamaları, yerel zümre paylaşım raporu.",
              allocatedSharePercent: 20,
            },
          ]
        : [
            {
              code: "WP1",
              title: "Proje Yönetimi, Kalite Güvencesi ve Risk İzleme",
              leadCountryIso2: countryIso2,
              startMonth: 1,
              endMonth: defaultDuration,
              indicators: "Aylık eşgüdüm kayıtları, ara ve nihai kalite raporları.",
              allocatedSharePercent: 15,
            },
            {
              code: "WP2",
              title: `${theme} Çerçevesinde Açık Eğitim Modülleri Geliştirme`,
              leadCountryIso2: "DE",
              startMonth: 2,
              endMonth: Math.round(defaultDuration * 0.6),
              indicators: "En az 4 açık lisanslı (OER) modül ve öğretmen uygulama rehberi.",
              allocatedSharePercent: 40,
            },
            {
              code: "WP3",
              title: "Ulusötesi Pilot Uygulama ve Akran Öğrenme Çalıştayları",
              leadCountryIso2: "ES",
              startMonth: Math.round(defaultDuration * 0.45),
              endMonth: Math.round(defaultDuration * 0.85),
              indicators: "En az 80 doğrudan katılımcı, ön-son test etki ölçümü.",
              allocatedSharePercent: 25,
            },
            {
              code: "WP4",
              title: "Yaygınlaştırma, ESEP Paylaşımı ve Sürdürülebilirlik",
              leadCountryIso2: "PL",
              startMonth: Math.round(defaultDuration * 0.7),
              endMonth: defaultDuration,
              indicators: "Her ortak ülkede yerel paylaşım etkinliği, Results Platform yayını.",
              allocatedSharePercent: 20,
            },
          ],
    };

    return NextResponse.json(fallbackPayload);
  } catch (err) {
    return NextResponse.json(
      {
        error: "INVALID_REQUEST",
        messageTr: "Proje üretim isteği işlenemedi.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 400 }
    );
  }
}
