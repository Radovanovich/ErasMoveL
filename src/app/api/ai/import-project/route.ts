import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Schema, Type } from "@google/genai";
import { generateContentWithFallback } from "@/lib/ai/gemini-model";
import {
  MAX_IMPORT_FILE_BYTES,
  ProjectImportResponse,
  buildSectionReports,
  detectActionCode,
  detectCallYear,
  extractTextFromFile,
  extractTextFromPdfFallback,
  parseRawProjectTextToDraft,
  sanitizeDraftPatch,
} from "@/lib/erasmus/project-import";
import { ActionCode, CallYear } from "@/lib/erasmus/rules";

export const runtime = "nodejs";

const GEMINI_MAX_TEXT_CHARS = 60_000;

function errorResponse(messageTr: string, status: number) {
  return NextResponse.json({ ok: false, messageTr }, { status });
}

function buildImportResponseSchema(): Schema {
  return {
    type: Type.OBJECT,
    properties: {
      detectedActionCode: { type: Type.STRING },
      detectedCallYear: { type: Type.INTEGER },
      detectedTitle: { type: Type.STRING },
      detectedAcronym: { type: Type.STRING },
      extractedCharCount: { type: Type.INTEGER },
      confidencePct: { type: Type.INTEGER },
      warnings: { type: Type.ARRAY, items: { type: Type.STRING } },
      draftPatch: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          titleEn: { type: Type.STRING },
          acronym: { type: Type.STRING },
          actionCode: { type: Type.STRING },
          callYear: { type: Type.INTEGER },
          durationMonths: { type: Type.INTEGER },
          nationalAgencyCode: { type: Type.STRING },
          applicationLanguage: { type: Type.STRING },
          startDate: { type: Type.STRING },
          accreditationCode: { type: Type.STRING },
          priorityTheme: { type: Type.STRING },
          targetAgeGroup: { type: Type.STRING },
          selectedTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
          selectedLumpSumEur: { type: Type.INTEGER },
          applicantProfileAndExperience: { type: Type.STRING },
          needsAnalysis: { type: Type.STRING },
          evidenceBaseline: { type: Type.STRING },
          participantProfile: { type: Type.STRING },
          barriersAndInclusion: { type: Type.STRING },
          consultedStakeholders: { type: Type.STRING },
          priorityAlignment: { type: Type.STRING },
          europeanAddedValue: { type: Type.STRING },
          objectives: { type: Type.STRING },
          smartIndicators: { type: Type.STRING },
          cooperationGovernance: { type: Type.STRING },
          activitiesAndMethodology: { type: Type.STRING },
          budgetJustification: { type: Type.STRING },
          evaluationRecognition: { type: Type.STRING },
          disseminationPlan: { type: Type.STRING },
          sustainabilityPlan: { type: Type.STRING },
          riskMitigation: { type: Type.STRING },
          safeguardingAndDataProtection: { type: Type.STRING },
          greenAndDigitalPractices: { type: Type.STRING },
          summary: { type: Type.STRING },
          summaryEn: { type: Type.STRING },
          backgroundProfile: {
            type: Type.OBJECT,
            properties: {
              isPublicBody: { type: Type.BOOLEAN },
              isNonProfit: { type: Type.BOOLEAN },
              organisationType: { type: Type.STRING },
              mainActivitiesAndProgrammes: { type: Type.STRING },
              learnerProfilesAndFewerOpportunities: { type: Type.STRING },
              yearsOfExperience: { type: Type.INTEGER },
              numberOfLearners: { type: Type.INTEGER },
              numberOfTeachingStaff: { type: Type.INTEGER },
              numberOfNonTeachingStaff: { type: Type.INTEGER },
              isNewcomer: { type: Type.BOOLEAN },
              isLessExperienced: { type: Type.BOOLEAN },
              isFirstTimeApplicant: { type: Type.BOOLEAN },
              pastParticipationComments: { type: Type.STRING },
            },
          },
          objectiveItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                explanation: { type: Type.STRING },
                measuringSuccess: { type: Type.STRING },
              },
            },
          },
          followUp: {
            type: Type.OBJECT,
            properties: {
              basicPrinciplesContribution: { type: Type.STRING },
              projectTeamAndDivisionOfTasks: { type: Type.STRING },
              integrationIntoRegularWork: { type: Type.STRING },
              shareWithinOrganisation: { type: Type.STRING },
              shareWithOtherOrgsAndPublic: { type: Type.STRING },
              publiclyAcknowledgeEuFunding: { type: Type.STRING },
            },
          },
          summaryParts: {
            type: Type.OBJECT,
            properties: {
              backgroundTr: { type: Type.STRING },
              backgroundEn: { type: Type.STRING },
              objectivesTr: { type: Type.STRING },
              objectivesEn: { type: Type.STRING },
              resultsTr: { type: Type.STRING },
              resultsEn: { type: Type.STRING },
            },
          },
          partners: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                orgName: { type: Type.STRING },
                oid: { type: Type.STRING },
                countryIso2: { type: Type.STRING },
                city: { type: Type.STRING },
                role: { type: Type.STRING },
                assignedResponsibility: { type: Type.STRING },
              },
            },
          },
          workPackages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING },
                title: { type: Type.STRING },
                leadCountryIso2: { type: Type.STRING },
                startMonth: { type: Type.INTEGER },
                endMonth: { type: Type.INTEGER },
                indicators: { type: Type.STRING },
                allocatedSharePercent: { type: Type.INTEGER },
              },
            },
          },
          mobilityFlows: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                flowCode: { type: Type.STRING },
                activityType: { type: Type.STRING },
                destinationCountryIso2: { type: Type.STRING },
                participantsCount: { type: Type.INTEGER },
                durationDays: { type: Type.INTEGER },
                greenTravel: { type: Type.BOOLEAN },
                plannedContentAndProfiles: { type: Type.STRING },
                expectedLearningOutcomes: { type: Type.STRING },
                learningOutcomesEvaluation: { type: Type.STRING },
                hostingOrgSearchAndProfile: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
    required: ["detectedActionCode", "detectedCallYear", "detectedTitle", "draftPatch"],
  };
}

function buildGeminiSystemPrompt(): string {
  return `Sen ErasMoveL için çalışan uzman bir Erasmus+ belge ayrıştırıcısısın.
Görevin: Verilen PDF veya proje taslağı metnindeki GERÇEK bilgileri çıkarıp 10 resmî ErasMoveL / AB Webform aşamasına (Context, Participating Organisations, Background, Project Objectives, Activities/Work Packages, Budget, Quality Standards/Risk, Follow-up/Impact, Project Summary, Annexes) doğru ve kayıpsız biçimde dağıtmaktır.

KESİN KURALLAR:
1. UYDURMA BİLGİ KESİNLİKLE YASAKTIR: Belgede geçmeyen OID kodu, e-posta, bütçe rakamı, tarih, katılımcı sayısı, akreditasyon numarası veya kurum adı ASLA uydurma. Belgede yoksa boş string ("") bırak veya dizide yer verme.
2. GEÇERLİ EYLEM KODLARI: KA122-SCH, KA122-ADU, KA121-VET, KA210-SCH, KA210-ADU, KA210-YOU, KA220-SCH.
3. ÇAĞRI YILI: 2026 veya 2027.
4. "partners[].oid" alanına yalnızca belgede birebir geçen E+8 rakam (ör. E10234567) formatındaki gerçek OID kodlarını yaz.
5. "selectedTopics" alanına en fazla 3 konu ekle.
6. "backgroundProfile", "objectiveItems", "followUp", "summaryParts", "mobilityFlows" ve "workPackages" alanlarını belgede ilgili içerik varsa doldur.
7. Belgedeki anlatıların dilini koru (İngilizce ise İngilizce özetleri summaryParts.*En alanlarına, Türkçe içeriği *Tr ve genel metin alanlarına yerleştir). Eksik veya belirsiz noktaları "warnings" dizisinde Türkçe bildir.
8. "confidencePct" alanını 0–100 arasında gerçekçi belirle.`;
}

async function runGeminiImport(params: {
  apiKey: string;
  fileName: string;
  pdfBuffer?: Buffer;
  textContent?: string;
  preferredActionCode?: string;
  preferredCallYear?: string;
  sourceVerificationText: string;
  initialWarnings: string[];
}): Promise<ProjectImportResponse | null> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });

  const hintLines = [
    params.preferredActionCode ? `Kullanıcı eylem tercihi: ${params.preferredActionCode}` : "",
    params.preferredCallYear ? `Kullanıcı çağrı yılı tercihi: ${params.preferredCallYear}` : "",
    `Dosya adı: ${params.fileName}`,
  ]
    .filter(Boolean)
    .join("\n");

  const contents = params.pdfBuffer
    ? [
        {
          role: "user" as const,
          parts: [
            {
              inlineData: {
                mimeType: "application/pdf",
                data: params.pdfBuffer.toString("base64"),
              },
            },
            {
              text: `${hintLines}\n\nBu PDF belgesindeki tüm gerçek Erasmus+ proje bilgilerini çıkar ve şemaya uygun JSON olarak döndür.`,
            },
          ],
        },
      ]
    : `${hintLines}\n\nPROJE METNİ:\n${(params.textContent || "").slice(0, GEMINI_MAX_TEXT_CHARS)}`;

  const { response } = await generateContentWithFallback(
    ai,
    {
      contents,
      config: {
        systemInstruction: buildGeminiSystemPrompt(),
        responseMimeType: "application/json",
        responseSchema: buildImportResponseSchema(),
        temperature: 0.1,
      },
    },
    "standard"
  );

  const rawJson = response.text || "";
  const parsed = JSON.parse(rawJson) as {
    detectedActionCode?: string;
    detectedCallYear?: number;
    detectedTitle?: string;
    detectedAcronym?: string;
    extractedCharCount?: number;
    confidencePct?: number;
    warnings?: string[];
    draftPatch?: Record<string, unknown>;
  };

  if (!parsed || !parsed.draftPatch || typeof parsed.draftPatch !== "object") {
    return null;
  }

  const fallbackAction: ActionCode = detectActionCode(
    `${parsed.detectedActionCode || ""} ${params.sourceVerificationText}`,
    params.preferredActionCode
  );
  const fallbackYear: CallYear = detectCallYear(
    `${parsed.detectedCallYear || ""} ${params.sourceVerificationText}`,
    params.preferredCallYear
  );

  const sanitizedPatch = sanitizeDraftPatch(
    parsed.draftPatch,
    fallbackAction,
    fallbackYear,
    params.sourceVerificationText
  );

  const finalAction = sanitizedPatch.actionCode || fallbackAction;
  const finalYear = sanitizedPatch.callYear || fallbackYear;

  const detectedTitle =
    sanitizedPatch.title ||
    (typeof parsed.detectedTitle === "string" ? parsed.detectedTitle.trim().slice(0, 250) : "") ||
    params.fileName.replace(/\.[^.]+$/, "");

  const detectedAcronym =
    sanitizedPatch.acronym ||
    (typeof parsed.detectedAcronym === "string" ? parsed.detectedAcronym.trim().slice(0, 30) : "");

  if (detectedTitle && !sanitizedPatch.title) {
    sanitizedPatch.title = detectedTitle;
  }
  if (detectedAcronym && !sanitizedPatch.acronym) {
    sanitizedPatch.acronym = detectedAcronym;
  }

  const sectionReports = buildSectionReports(sanitizedPatch, finalAction, finalYear);
  const warnings: string[] = [
    ...params.initialWarnings,
    ...(Array.isArray(parsed.warnings)
      ? parsed.warnings.filter((w): w is string => typeof w === "string" && Boolean(w.trim()))
      : []),
  ];

  const baseCharCount =
    params.textContent?.length ||
    (typeof parsed.extractedCharCount === "number" && parsed.extractedCharCount > 0
      ? Math.round(parsed.extractedCharCount)
      : params.sourceVerificationText.length);

  const confidencePct =
    typeof parsed.confidencePct === "number" && Number.isFinite(parsed.confidencePct)
      ? Math.max(0, Math.min(100, Math.round(parsed.confidencePct)))
      : Math.min(95, 45 + sectionReports.filter((s) => s.filled).length * 5);

  return {
    ok: true,
    mode: "gemini",
    fileName: params.fileName,
    extractedCharCount: Math.max(0, baseCharCount),
    detectedActionCode: finalAction,
    detectedCallYear: finalYear,
    detectedTitle,
    detectedAcronym,
    confidencePct,
    draftPatch: sanitizedPatch,
    sectionReports,
    warnings,
  };
}

export async function POST(req: NextRequest) {
  try {
    const contentType = (req.headers.get("content-type") || "").toLowerCase();
    let fileName = "pasted-project.txt";
    let preferredActionCode = "";
    let preferredCallYear = "";
    let rawText = "";
    let fileBuffer: Buffer | null = null;
    let fileMimeType = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const fileEntry = formData.get("file");
      const rawTextEntry = formData.get("rawText");
      const prefActionEntry = formData.get("preferredActionCode");
      const prefYearEntry = formData.get("preferredCallYear");

      if (typeof prefActionEntry === "string") preferredActionCode = prefActionEntry.trim();
      if (typeof prefYearEntry === "string") preferredCallYear = prefYearEntry.trim();
      if (typeof rawTextEntry === "string") rawText = rawTextEntry.trim();

      if (fileEntry && typeof fileEntry !== "string") {
        if (fileEntry.size === 0) {
          return errorResponse("Yüklenen dosya boş. Lütfen geçerli bir belge seçin.", 400);
        }
        if (fileEntry.size > MAX_IMPORT_FILE_BYTES) {
          return errorResponse(
            "Dosya boyutu 15 MB sınırını aşıyor. Lütfen daha küçük bir dosya yükleyin.",
            413
          );
        }
        fileName = fileEntry.name || "uploaded-document";
        fileMimeType = fileEntry.type || "";
        const ab = await fileEntry.arrayBuffer();
        fileBuffer = Buffer.from(ab);
      }
    } else if (contentType.includes("application/json")) {
      const body = (await req.json().catch(() => null)) as {
        rawText?: unknown;
        fileName?: unknown;
        preferredActionCode?: unknown;
        preferredCallYear?: unknown;
      } | null;

      if (!body || typeof body !== "object") {
        return errorResponse("Geçersiz JSON istek gövdesi.", 400);
      }
      if (typeof body.rawText === "string") rawText = body.rawText.trim();
      if (typeof body.fileName === "string" && body.fileName.trim()) {
        fileName = body.fileName.trim().slice(0, 140);
      }
      if (typeof body.preferredActionCode === "string") {
        preferredActionCode = body.preferredActionCode.trim();
      }
      if (body.preferredCallYear !== undefined && body.preferredCallYear !== null) {
        preferredCallYear = String(body.preferredCallYear).trim();
      }
    } else {
      return errorResponse(
        "Desteklenmeyen istek biçimi. multipart/form-data veya application/json gönderin.",
        400
      );
    }

    if (!fileBuffer && rawText.length < 20) {
      return errorResponse(
        "İçe aktarmak için en az 20 karakterlik metin veya .pdf / .docx / .doc / .txt / .md dosyası gereklidir.",
        400
      );
    }

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    const lowerName = fileName.toLowerCase();
    const isPdf =
      Boolean(fileBuffer) &&
      (lowerName.endsWith(".pdf") ||
        fileMimeType.toLowerCase() === "application/pdf" ||
        (fileBuffer!.length >= 5 && fileBuffer!.subarray(0, 5).toString("ascii") === "%PDF-"));

    // --- Path A: Uploaded PDF with Gemini inlineData (highest accuracy) ---
    if (fileBuffer && isPdf) {
      const fallbackPdf = extractTextFromPdfFallback(fileBuffer);
      const pdfWarnings = [...fallbackPdf.warnings];

      if (apiKey) {
        try {
          const geminiRes = await runGeminiImport({
            apiKey,
            fileName,
            pdfBuffer: fileBuffer,
            preferredActionCode,
            preferredCallYear,
            // Pass empty verification text if fallback extracted very little (e.g. CID font PDF)
            sourceVerificationText: fallbackPdf.text.length >= 200 ? fallbackPdf.text : "",
            initialWarnings: [],
          });
          if (geminiRes) {
            // Preserve genuine char count estimate when Gemini succeeded on a PDF
            if (geminiRes.extractedCharCount < fallbackPdf.text.length) {
              geminiRes.extractedCharCount = fallbackPdf.text.length;
            }
            return NextResponse.json(geminiRes);
          }
        } catch (err) {
          console.warn("[ErasMoveL] PDF Gemini içe aktarım yedeğe düştü:", err);
          pdfWarnings.unshift(
            "Gemini API yanıt veremediği için yerel PDF ayrıştırıcı kullanıldı."
          );
        }
      }

      if (fallbackPdf.text.length < 20) {
        return errorResponse(
          "PDF dosyasından metin okunamadı. Taranmış bir belge olabilir; lütfen metin tabanlı PDF, .docx veya .txt yükleyin.",
          400
        );
      }

      const combinedText = rawText
        ? `${rawText}\n\n${fallbackPdf.text}`
        : fallbackPdf.text;
      const result = parseRawProjectTextToDraft(combinedText, {
        fileName,
        preferredActionCode,
        preferredCallYear,
        initialWarnings: pdfWarnings,
      });
      return NextResponse.json(result);
    }

    // --- Path B: DOCX / DOC / TXT / MD / rawText ---
    let extractedText = rawText;
    const initialWarnings: string[] = [];

    if (fileBuffer) {
      const extracted = extractTextFromFile(fileName, fileMimeType, fileBuffer);
      if (extracted.ext === "unknown") {
        return errorResponse(
          extracted.warnings[0] ||
            "Desteklenmeyen dosya biçimi. Lütfen .pdf, .docx, .doc, .txt veya .md yükleyin.",
          400
        );
      }
      initialWarnings.push(...extracted.warnings);
      extractedText = rawText
        ? `${rawText}\n\n${extracted.text}`
        : extracted.text;
    }

    if (extractedText.trim().length < 20) {
      return errorResponse(
        "Belgeden yeterli metin çıkarılamadı (en az 20 karakter gerekli). Lütfen geçerli içerikli bir dosya yükleyin veya metni doğrudan yapıştırın.",
        400
      );
    }

    if (extractedText.length > GEMINI_MAX_TEXT_CHARS) {
      initialWarnings.push(
        `Belge çok uzun olduğu için yapay zekâ analizinde ilk ${GEMINI_MAX_TEXT_CHARS.toLocaleString(
          "tr-TR"
        )} karakter işlendi.`
      );
    }

    if (apiKey) {
      try {
        const geminiRes = await runGeminiImport({
          apiKey,
          fileName,
          textContent: extractedText,
          preferredActionCode,
          preferredCallYear,
          sourceVerificationText: extractedText,
          initialWarnings,
        });
        if (geminiRes) {
          return NextResponse.json(geminiRes);
        }
      } catch (err) {
        console.warn("[ErasMoveL] Metin Gemini içe aktarım yedeğe düştü:", err);
        initialWarnings.unshift(
          "Gemini API yanıt veremediği için yerel akıllı ayrıştırıcı kullanıldı."
        );
      }
    }

    const fallbackResult = parseRawProjectTextToDraft(extractedText, {
      fileName,
      preferredActionCode,
      preferredCallYear,
      initialWarnings,
    });
    return NextResponse.json(fallbackResult);
  } catch (err) {
    console.error("[ErasMoveL] import-project hatası:", err);
    return errorResponse(
      "Belge içe aktarma sırasında beklenmeyen bir sunucu hatası oluştu.",
      500
    );
  }
}
