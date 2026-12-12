"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Lock,
  PencilLine,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MiniEuropeMapCard } from "@/components/map/MiniEuropeMapCard";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  ActionCode,
  CallYear,
  ERASMUS_COUNTRIES,
  evaluateCountryEligibility,
  getActionRuleSpec,
} from "@/lib/erasmus/rules";
import {
  calculateKa122EstimatedTotalEur,
  DraftPartnerEntry,
  DraftWorkPackageEntry,
  ProjectPreparationDraft,
  runConsistencyChecks,
} from "@/lib/erasmus/consistency";

type StudioStep =
  | "action_framework"
  | "objectives_wps"
  | "partners_eligibility"
  | "budget_model"
  | "consistency_export";

const STEPS: { id: StudioStep; num: string; label: string }[] = [
  { id: "action_framework", num: "01", label: "Eylem & Çağrı Çerçevesi" },
  { id: "objectives_wps", num: "02", label: "İhtiyaç, Hedef & İş Paketleri" },
  { id: "partners_eligibility", num: "03", label: "Ortaklar & Ülke Uygunluğu" },
  { id: "budget_model", num: "04", label: "Hibe Yöntemi & Gerekçe" },
  { id: "consistency_export", num: "05", label: "Tutarlılık & Hazırlık Taslağı" },
];

export default function ProjectStudioPage() {
  const router = useRouter();
  const {
    draft,
    lastSavedAt,
    updateDraft,
    duplicateDraft,
    archiveAndResetDraft,
    resetDraftToTemplate,
    saveVersionSnapshot,
    colleagues,
    threads,
    profile,
  } = useErasMoveL();

  const [activeStep, setActiveStep] = useState<StudioStep>("action_framework");
  const [customTopicUnlocked, setCustomTopicUnlocked] = useState(false);
  const [aiIdeaInput, setAiIdeaInput] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiHelperMessage, setAiHelperMessage] = useState<string | null>(null);
  const [clarificationQuestions, setClarificationQuestions] = useState<string[]>([]);
  const [preAiBackup, setPreAiBackup] = useState<ProjectPreparationDraft | null>(null);
  const [exportSuccessNote, setExportSuccessNote] = useState<string | null>(null);
  const [projectFinished, setProjectFinished] = useState(false);

  // Katılımcı Ekle kartı yerel durumu
  const [participants, setParticipants] = useState<
    { id: string; name: string; country: string; role: string; color: string }[]
  >([
    { id: "pt-1", name: "Elif Yılmaz", country: "TR", role: "Öğretmen", color: "bg-light-primary" },
    { id: "pt-2", name: "Marco Rossi", country: "IT", role: "Öğretmen", color: "bg-light-secondary" },
    { id: "pt-3", name: "Sofia García", country: "ES", role: "Öğretmen", color: "bg-light-tertiary" },
    { id: "pt-4", name: "Piotr Kowalski", country: "PL", role: "Öğretmen", color: "bg-purple-700" },
  ]);
  const [showParticipantList, setShowParticipantList] = useState(false);
  const [newParticipantName, setNewParticipantName] = useState("");
  const [newParticipantCountry, setNewParticipantCountry] = useState("TR");
  const [newParticipantRole, setNewParticipantRole] = useState("Öğretmen");

  const handleAddParticipant = () => {
    const trimmed = newParticipantName.trim();
    if (!trimmed) return;
    const colors = ["bg-light-primary", "bg-light-secondary", "bg-light-tertiary", "bg-purple-700"];
    setParticipants((prev) => [
      ...prev,
      {
        id: `pt-${Date.now()}`,
        name: trimmed,
        country: newParticipantCountry,
        role: newParticipantRole,
        color: colors[prev.length % colors.length],
      },
    ]);
    setNewParticipantName("");
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const canAddToDevelopment = activeStep === "consistency_export" && projectFinished;

  const handlePromoteToDevelopment = () => {
    if (!canAddToDevelopment) return;
    saveVersionSnapshot("Proje tamamlandı ve Geliştirme Alanına eklendi");
    router.push("/gelistirme?from=studio&completed=1");
  };

  // Yeni ortak ekleme yerel alanları
  const [newPartnerName, setNewPartnerName] = useState("");
  const [newPartnerOid, setNewPartnerOid] = useState("E10200000");
  const [newPartnerCountry, setNewPartnerCountry] = useState("DE");
  const [newPartnerCity, setNewPartnerCity] = useState("Köln");
  const [newPartnerRole, setNewPartnerRole] =
    useState<DraftPartnerEntry["role"]>("full_partner");
  const [newPartnerTask, setNewPartnerTask] = useState("");

  const spec = useMemo(
    () => getActionRuleSpec(draft.actionCode, draft.callYear),
    [draft.actionCode, draft.callYear]
  );

  const consistencyItems = useMemo(() => runConsistencyChecks(draft), [draft]);
  const errorCount = consistencyItems.filter((i) => i.severity === "error").length;
  const warningCount = consistencyItems.filter((i) => i.severity === "warning").length;
  const okCount = consistencyItems.filter((i) => i.severity === "ok").length;

  const ka122Totals = useMemo(
    () => calculateKa122EstimatedTotalEur(draft),
    [draft]
  );

  const handleActionSwitch = (code: ActionCode) => {
    resetDraftToTemplate(code, draft.callYear);
    setAiHelperMessage(null);
  };

  const handleCallYearSwitch = (year: CallYear) => {
    updateDraft({ callYear: year });
    setAiHelperMessage(null);
  };

  const handleGenerateProjectWithAi = async (skipClarification = false) => {
    setAiGenerating(true);
    setAiHelperMessage(null);
    setClarificationQuestions([]);
    try {
      const res = await fetch("/api/ai/generate-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actionCode: draft.actionCode,
          callYear: draft.callYear,
          priorityTheme: draft.priorityTheme,
          targetAgeGroup: draft.targetAgeGroup,
          ideaPrompt:
            customTopicUnlocked && aiIdeaInput.trim()
              ? aiIdeaInput.trim()
              : customTopicUnlocked
              ? ""
              : draft.title,
          institutionName: profile.institutionName,
          countryIso2: profile.countryIso2,
          requireClarification: customTopicUnlocked && !skipClarification,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiHelperMessage(
          data.messageTr || "Doğrulanmış çağrı kaynağı olmadan proje üretilemedi."
        );
        return;
      }

      if (data.clarificationNeeded && Array.isArray(data.questions)) {
        setAiHelperMessage(data.messageTr);
        setClarificationQuestions(data.questions);
        return;
      }

      setPreAiBackup({ ...draft });
      updateDraft({
        title: data.title,
        durationMonths: data.durationMonths,
        selectedLumpSumEur: data.selectedLumpSumEur ?? draft.selectedLumpSumEur,
        summary: data.summary,
        needsAnalysis: data.needsAnalysis,
        objectives: data.objectives,
        activitiesAndMethodology: data.activitiesAndMethodology,
        disseminationPlan: data.disseminationPlan,
        sustainabilityPlan: data.sustainabilityPlan,
        riskMitigation: data.riskMitigation,
        budgetJustification: data.budgetJustification,
        workPackages: Array.isArray(data.workPackages)
          ? data.workPackages.map((w: Omit<DraftWorkPackageEntry, "id">, i: number) => ({
              ...w,
              id: `ai-wp-${Date.now()}-${i}`,
            }))
          : draft.workPackages,
      });

      saveVersionSnapshot(
        `YZ ile taslak üretildi (${
          data.mode === "gemini_live" ? "Gemini Canlı" : "2026 Doğrulanmış Şablon"
        })`
      );
      setAiHelperMessage(data.disclaimerTr);
      setActiveStep("objectives_wps");
    } catch {
      setAiHelperMessage("Yapay zekâ proje üreticisine bağlanılamadı.");
    } finally {
      setAiGenerating(false);
    }
  };

  /**
   * Kural Tabanlı ve Kaynak Bağlamlı Yapılandırma Yardımcısı:
   * - Yalnızca doğrulanmış çağrı kaynağı varsa eyleme özgü teknik taslak önerisi sunar.
   * - Çağrı yılı "needs_official_verification" ise kesin uygunluk veya bütçe tavsiyesi üretmez.
   */
  const runVerifiedContextAssistant = () => {
    if (spec.sourceMeta.verificationState === "needs_official_verification") {
      setAiHelperMessage(
        `${draft.callYear} çağrı yılı için resmî Program Rehberi ve Ulusal Ajans bütçe katsayıları henüz doğrulanmış kaynak olarak tanımlı değil. Kurallar gereği kesin uygunluk veya bütçe tavsiyesi üretilmedi; lütfen 2026 doğrulanmış çağrısını seçin veya eksik alanları resmî rehber yayınlandığında doğrulayın.`
      );
      return;
    }

    const totalBudgetLabel =
      spec.budgetModel === "lump_sum"
        ? `${draft.selectedLumpSumEur.toLocaleString("tr-TR")} EUR sabit götürü hibe`
        : `tahminî ${ka122Totals.totalEur.toLocaleString("tr-TR")} EUR birim maliyet çalışma bütçesi`;

    updateDraft({
      budgetJustification:
        spec.budgetModel === "lump_sum"
          ? `${draft.actionCode} (${draft.callYear}) kurallarına uygun olarak seçilen ${totalBudgetLabel}, ${draft.workPackages.length} iş paketinin teslimatları ve ${draft.partners.length} kurumun görev yoğunluğuyla orantılı dağıtılmıştır (%100 toplam kontrolü sağlandı).`
          : `KA122-SCH (${draft.callYear}) birim maliyet kurallarına göre ${
              draft.ka122UnitParams.learnerParticipants +
              draft.ka122UnitParams.staffParticipants
            } katılımcı için ${
              draft.ka122UnitParams.isGreenTravel ? "Yeşil Seyahat" : "Standart Seyahat"
            } mesafe bandı esas alınmıştır. Kesin bireysel destek tutarı Erasmus+ Forms sisteminde sözleşme öncesi doğrulanacaktır.`,
    });

    setAiHelperMessage(
      `Doğrulanmış ${spec.sourceMeta.versionLabel} bağlamı kullanılarak bütçe gerekçesi güncellendi. ${errorCount} kural hatası ve ${warningCount} geliştirme uyarısı mevcut; ayrıntıları 05. adımda inceleyebilirsiniz.`
    );
  };

  const handleAddPartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartnerName.trim()) return;
    const entry: DraftPartnerEntry = {
      id: `p-${Date.now()}`,
      orgName: newPartnerName.trim(),
      oid: newPartnerOid.trim().toUpperCase(),
      countryIso2: newPartnerCountry,
      city: newPartnerCity.trim() || "Avrupa",
      role:
        draft.actionCode === "KA122-SCH" && newPartnerRole === "full_partner"
          ? "hosting_partner"
          : newPartnerRole,
      assignedResponsibility:
        newPartnerTask.trim() ||
        "İlgili iş paketi/hareketlilik faaliyetinde ev sahipliği, katılımcı mentorluğu ve yerel yaygınlaştırma.",
    };
    updateDraft({ partners: [...draft.partners, entry] });
    setNewPartnerName("");
    setNewPartnerTask("");
  };

  const handleRemovePartner = (id: string) => {
    updateDraft({ partners: draft.partners.filter((p) => p.id !== id) });
  };

  const handleUpdateWp = (
    wpId: string,
    patch: Partial<DraftWorkPackageEntry>
  ) => {
    updateDraft({
      workPackages: draft.workPackages.map((w) =>
        w.id === wpId ? { ...w, ...patch } : w
      ),
    });
  };

  const handleAddWp = () => {
    const idx = draft.workPackages.length + 1;
    const prefix = draft.actionCode === "KA122-SCH" ? "FA" : "WP";
    updateDraft({
      workPackages: [
        ...draft.workPackages,
        {
          id: `wp-${Date.now()}`,
          code: `${prefix}${idx}`,
          title: "Yeni İş Paketi / Faaliyet Bloğu",
          leadCountryIso2: draft.partners[0]?.countryIso2 || "TR",
          startMonth: 1,
          endMonth: draft.durationMonths,
          indicators: "Ölçülebilir çıktı ve hedef katılımcı göstergesini girin.",
          allocatedSharePercent: 0,
        },
      ],
    });
  };

  const handleDownloadPreparationDraft = (
    format: "markdown" | "json" | "word" | "print"
  ) => {
    const budgetText =
      spec.budgetModel === "lump_sum"
        ? `Sabit Götürü Hibe (Lump Sum): ${draft.selectedLumpSumEur.toLocaleString(
            "tr-TR"
          )} EUR`
        : `Tahminî Birim Maliyet (Unit Cost) Çalışma Toplamı: ${ka122Totals.totalEur.toLocaleString(
            "tr-TR"
          )} EUR`;

    const esc = (val: string) =>
      val
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const verificationLabel =
      spec.sourceMeta.verificationState === "verified"
        ? "2026 Rehber Çerçevesiyle Doğrulandı"
        : "RESMÎ KAYNAKLA DOĞRULANMALI (Ön Hazırlık)";

    if (format === "word" || format === "print") {
      const htmlDoc = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<title>ErasMoveL — Başvuru Hazırlık Taslağı (${esc(draft.actionCode)} ${draft.callYear})</title>
<style>
  body { font-family: "Segoe UI", Arial, sans-serif; color: #1f1a2e; max-width: 820px; margin: 28px auto; padding: 0 18px; line-height: 1.5; }
  .banner { border: 2px solid #9f1239; background: #fff1f2; padding: 12px 14px; margin-bottom: 18px; font-size: 13px; }
  .meta { background: #f5f3ff; border: 1px solid #d8b4fe; padding: 12px 14px; font-size: 13px; margin-bottom: 20px; }
  h1 { font-size: 20px; color: #4c1d95; margin: 0 0 6px 0; }
  h2 { font-size: 15px; color: #5b21b6; border-bottom: 1px solid #ddd6fe; padding-bottom: 4px; margin-top: 20px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th, td { border: 1px solid #d4d4d8; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f4f4f5; }
  @media print { body { margin: 10mm; } .no-print { display: none; } }
</style>
</head>
<body>
  <div class="banner">
    <strong>RESMÎ BAŞVURU FORMU DEĞİLDİR — BAŞVURU HAZIRLIK TASLAĞIDIR</strong><br/>
    Bu belge, Avrupa Komisyonu (Erasmus+ and European Solidarity Corps platformu) veya Türkiye Ulusal Ajansı sistemine aktarım öncesi hazırlık amacıyla üretilmiştir. Hibe kazanımı veya uygunluk garantisi vermez.
  </div>
  <h1>${esc(draft.title)}</h1>
  <div class="meta">
    <strong>Şablon Sürümü:</strong> ErasMoveL Hazırlık Şablonu v1 · ${esc(draft.actionCode)} · Çağrı Yılı ${draft.callYear}<br/>
    <strong>Dayanak Kaynak:</strong> ${esc(spec.sourceMeta.versionLabel)} (${esc(spec.sourceMeta.sourceUrl)})<br/>
    <strong>Doğrulama Durumu:</strong> ${esc(verificationLabel)}<br/>
    <strong>Oluşturulma Tarihi:</strong> ${new Date().toISOString().slice(0, 10)}
  </div>
  <h2>1. Proje Kimliği ve Bütçe Çerçevesi</h2>
  <p><strong>Eylem Türü:</strong> ${esc(draft.actionCode)} — ${esc(spec.titleTr)}<br/>
  <strong>Öncelik / Tema:</strong> ${esc(draft.priorityTheme)}<br/>
  <strong>Hedef Kitle:</strong> ${esc(draft.targetAgeGroup)} · <strong>Süre:</strong> ${draft.durationMonths} Ay<br/>
  <strong>Bütçe Modeli:</strong> ${esc(budgetText)}</p>
  <h2>2. Özet, İhtiyaç Analizi ve Hedefler</h2>
  <p><strong>Özet:</strong> ${esc(draft.summary)}</p>
  <p><strong>İhtiyaç Analizi:</strong> ${esc(draft.needsAnalysis)}</p>
  <p><strong>Hedefler:</strong> ${esc(draft.objectives)}</p>
  <h2>3. Ortak Kurumlar (${draft.partners.length} Kurum)</h2>
  <table>
    <thead><tr><th>Kurum</th><th>Ülke / Şehir</th><th>OID</th><th>Rol &amp; Görev</th></tr></thead>
    <tbody>
      ${draft.partners
        .map(
          (p) =>
            `<tr><td>${esc(p.orgName)}</td><td>${esc(p.countryIso2)} · ${esc(p.city)}</td><td>${esc(p.oid)}</td><td>${esc(p.role)} — ${esc(p.assignedResponsibility)}</td></tr>`
        )
        .join("")}
    </tbody>
  </table>
  <h2>4. İş Paketleri / Faaliyetler</h2>
  <table>
    <thead><tr><th>Kod</th><th>Başlık</th><th>Dönem</th><th>Pay</th><th>Göstergeler</th></tr></thead>
    <tbody>
      ${draft.workPackages
        .map(
          (w) =>
            `<tr><td>${esc(w.code)}</td><td>${esc(w.title)}</td><td>Ay ${w.startMonth}–${w.endMonth}</td><td>%${w.allocatedSharePercent}</td><td>${esc(w.indicators)}</td></tr>`
        )
        .join("")}
    </tbody>
  </table>
  <h2>5. Yaygınlaştırma, Sürdürülebilirlik, Risk ve Bütçe Gerekçesi</h2>
  <p><strong>Yaygınlaştırma:</strong> ${esc(draft.disseminationPlan)}</p>
  <p><strong>Sürdürülebilirlik:</strong> ${esc(draft.sustainabilityPlan)}</p>
  <p><strong>Risk ve Kalite Önlemleri:</strong> ${esc(draft.riskMitigation)}</p>
  <p><strong>Bütçe Gerekçesi:</strong> ${esc(draft.budgetJustification)}</p>
  <h2>6. Otomatik Tutarlılık Özeti</h2>
  <p>Kural Hatası: ${errorCount} · Uyarı: ${warningCount} · Uygun Kontrol: ${okCount}</p>
</body>
</html>`;

      if (format === "print") {
        const win = window.open("", "_blank", "noopener,noreferrer");
        if (win) {
          win.document.write(htmlDoc);
          win.document.close();
          win.focus();
          win.print();
          saveVersionSnapshot("Yazdırılabilir PDF görünümü açıldı");
          setExportSuccessNote("Yazdırılabilir PDF penceresi açıldı (Yazdır > PDF Olarak Kaydet).");
          return;
        }
      }

      const wordFilename = `ErasMoveL_Basvuru_Hazirlik_Taslagi_${draft.actionCode}_${draft.callYear}.doc`;
      const blob = new Blob(["\ufeff", htmlDoc], {
        type: "application/msword;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = wordFilename;
      a.click();
      URL.revokeObjectURL(url);
      saveVersionSnapshot("Hazırlık taslağı Word (.DOC) olarak indirildi");
      setExportSuccessNote(`${wordFilename} bilgisayarınıza indirildi.`);
      return;
    }

    let content = "";
    let filename = "";
    let mime = "text/plain;charset=utf-8";

    if (format === "markdown") {
      filename = `ErasMoveL_Basvuru_Hazirlik_Taslagi_${draft.actionCode}_${draft.callYear}.md`;
      content = `# ERASMOVEL — BAŞVURU HAZIRLIK TASLAĞI (RESMÎ BAŞVURU FORMU DEĞİLDİR)

> **ÖNEMLİ UYARI:** Bu belge resmî bir Erasmus+ başvuru formu değildir; Avrupa Komisyonu (Erasmus+ and European Solidarity Corps platformu) veya Türkiye Ulusal Ajansı sistemine doğrudan yüklenmek üzere hazırlanmış bir **başvuru hazırlık taslağıdır**. Hibe kazanımı veya uygunluk garantisi vermez.

- **Şablon Sürümü:** ErasMoveL Hazırlık Şablonu v1 · ${draft.actionCode} · Çağrı Yılı ${draft.callYear}
- **Dayanak Kaynak:** ${spec.sourceMeta.versionLabel} (${spec.sourceMeta.sourceUrl})
- **Doğrulama Durumu:** ${
        spec.sourceMeta.verificationState === "verified"
          ? "2026 Rehber Çerçevesiyle Doğrulandı"
          : "RESMÎ KAYNAKLA DOĞRULANMALI (Ön Hazırlık)"
      }
- **Oluşturulma Tarihi:** ${new Date().toISOString().slice(0, 10)}

---

## 1. Proje Kimliği
- **Başlık:** ${draft.title}
- **Eylem Türü:** ${draft.actionCode} — ${spec.titleTr}
- **Öncelik / Tema:** ${draft.priorityTheme}
- **Hedef Kitle:** ${draft.targetAgeGroup}
- **Proje Süresi:** ${draft.durationMonths} Ay
- **Bütçe Modeli:** ${budgetText}

## 2. Proje Özeti ve İhtiyaç Analizi
### Kısa Özet
${draft.summary}

### Kurumsal İhtiyaç Analizi
${draft.needsAnalysis}

### Hedefler
${draft.objectives}

## 3. Ortak Kurumlar (${draft.partners.length} Kurum)
${draft.partners
  .map(
    (p, i) =>
      `${i + 1}. **${p.orgName}** (${p.city}, ${p.countryIso2}) — OID: \`${
        p.oid
      }\` — Rol: ${p.role}\n   - Görev: ${p.assignedResponsibility}`
  )
  .join("\n")}

## 4. İş Paketleri / Faaliyetler ve Göstergeler
${draft.workPackages
  .map(
    (w) =>
      `- **${w.code}: ${w.title}** (Ay ${w.startMonth}–${w.endMonth} · Lider: ${w.leadCountryIso2} · Pay: %${w.allocatedSharePercent})\n  - Göstergeler: ${w.indicators}`
  )
  .join("\n")}

## 5. Yaygınlaştırma, Sürdürülebilirlik, Risk ve Bütçe Gerekçesi
- **Yaygınlaştırma Planı:** ${draft.disseminationPlan}
- **Sürdürülebilirlik Planı:** ${draft.sustainabilityPlan}
- **Risk ve Kalite Önlemleri:** ${draft.riskMitigation}
- **Bütçe Gerekçesi:** ${draft.budgetJustification}

## 6. Otomatik Tutarlılık Kontrol Özeti
- Kural Hatası: ${errorCount} | Uyarı: ${warningCount} | Uygun Kontrol: ${okCount}
`;
    } else {
      filename = `ErasMoveL_Hazirlik_Verisi_${draft.actionCode}_${draft.callYear}.json`;
      mime = "application/json;charset=utf-8";
      content = JSON.stringify(
        {
          documentType: "APPLICATION_PREPARATION_DRAFT_NOT_OFFICIAL_FORM",
          disclaimerTr:
            "Bu dosya resmî başvuru formu değildir; ErasMoveL başvuru hazırlık taslağıdır.",
          schemaVersion: `${draft.actionCode}-${draft.callYear}-prep-v1`,
          sourceMeta: spec.sourceMeta,
          draft,
          consistencySummary: { errorCount, warningCount, okCount, consistencyItems },
        },
        null,
        2
      );
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    saveVersionSnapshot(`Hazırlık taslağı dışa aktarıldı (${format.toUpperCase()})`);
    setExportSuccessNote(`${filename} bilgisayarınıza indirildi ve sürüm geçmişine kaydedildi.`);
  };

  return (
    <AppShell pageBadge={`PROJE STÜDYOSU · ${draft.actionCode}`}>
      <div className="w-full max-w-[1440px] mx-auto flex-1 grid grid-cols-1 lg:grid-cols-[288px_1fr_292px]">
        {/* SOL SÜTUN: Küçük Avrupa Haritası + Hızlı Gezinme + Kaynak Sürümü */}
        <aside className="hidden lg:flex flex-col justify-between bg-light-surface-container-low/80 border-r border-light-primary-container/70 p-gutter-md gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <MiniEuropeMapCard />

            {/* Çalışma Alanı Kısayolları */}
            <nav
              aria-label="Stüdyo Kısayolları"
              className="flex flex-col gap-1 pt-gutter-sm border-t border-light-outline-variant"
            >
              <span className="px-1 pb-1 font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                Proje Akışı
              </span>
              <Link
                href="/gelistirme"
                className="flex items-center justify-between px-2.5 py-2 rounded-sm text-light-on-surface hover:bg-light-surface-container font-label text-label-md"
              >
                <span>Ortak Geliştirme Tuvali</span>
                <ArrowRight className="w-3.5 h-3.5 text-light-primary" />
              </Link>
              <Link
                href="/ortaklar"
                className="flex items-center justify-between px-2.5 py-2 rounded-sm text-light-on-surface hover:bg-light-surface-container font-label text-label-md"
              >
                <span>Kurum Profilleri &amp; OID</span>
                <span className="font-mono text-mono-sm text-light-primary">
                  {draft.partners.length}
                </span>
              </Link>
              <Link
                href="/kaynaklar"
                className="flex items-center justify-between px-2.5 py-2 rounded-sm text-light-on-surface hover:bg-light-surface-container font-label text-label-md"
              >
                <span>Sürümlü Çağrı Kütüphanesi</span>
                <BookOpen className="w-3.5 h-3.5 text-light-tertiary" />
              </Link>
            </nav>
          </div>

          {/* Aktif Kural Motoru Kaynak Rozeti */}
          <div className="p-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-1">
            <span className="font-mono text-[11px] text-light-primary font-bold">
              KURAL SÜRÜMÜ · {draft.callYear}
            </span>
            <p className="text-body-sm text-light-on-surface font-medium">
              {spec.sourceMeta.versionLabel}
            </p>
            <span className="text-[11px] text-light-on-surface-variant">
              Son doğrulama: {spec.sourceMeta.verifiedAt}
            </span>
            <a
              href={spec.sourceMeta.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-label text-light-tertiary hover:underline pt-0.5"
            >
              <span>Resmî Program Rehberi</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </aside>

        {/* MERKEZ SÜTUN: Eylem Türüne Duyarlı 5 Adımlı Proje Oluşturma Çalışma Alanı */}
        <main className="min-w-0 py-gutter-md sm:py-gutter-lg px-gutter-sm sm:px-gutter-lg flex flex-col gap-gutter-md">
          {/* Mobil / Tablet Harita Hızlı Geçiş Kartı */}
          <div className="lg:hidden">
            <MiniEuropeMapCard />
          </div>

          {/* Üst Durum & Tutarlılık Özeti Şeridi */}
          <section
            aria-label="Proje Tutarlılık Özeti"
            className="bg-light-surface-container-lowest border border-light-primary-container rounded-sm p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary font-bold">
                  {draft.actionCode}
                </span>
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface">
                  {draft.callYear} Çağrısı
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {spec.budgetModel === "lump_sum"
                    ? `Sabit Hibe: ${draft.selectedLumpSumEur.toLocaleString("tr-TR")} EUR`
                    : `Birim Maliyet: ~${ka122Totals.totalEur.toLocaleString("tr-TR")} EUR`}
                </span>
              </div>
              <h1 className="font-headline text-title-lg sm:text-headline-md text-light-on-surface truncate mt-0.5">
                {draft.title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {lastSavedAt && (
                <span className="font-mono text-[11px] text-light-on-surface-variant px-2 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant">
                  Son kayıt: {lastSavedAt}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  duplicateDraft();
                  setExportSuccessNote("Proje yeni kimlik ve bağımsız sürümle kopyalandı.");
                }}
                className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm"
              >
                Kopyala
              </button>
              <button
                type="button"
                onClick={() => {
                  archiveAndResetDraft();
                  setProjectFinished(false);
                  setExportSuccessNote("Taslak arşivlenip temiz şablona sıfırlandı.");
                }}
                className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-error text-light-on-surface-variant hover:text-light-error font-label text-label-sm"
              >
                Arşivle / Sıfırla
              </button>
              <button
                type="button"
                onClick={() => setActiveStep("consistency_export")}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary text-body-sm"
              >
                {errorCount > 0 ? (
                  <span className="inline-flex items-center gap-1 text-light-error font-label">
                    <AlertCircle className="w-4 h-4" />
                    {errorCount} Kural Hatası
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-green-800 font-label">
                    <CheckCircle2 className="w-4 h-4" />
                    Temel Kurallar Uygun
                  </span>
                )}
                <span className="text-light-on-surface-variant">·</span>
                <span className="font-mono text-mono-sm text-light-secondary">
                  {warningCount} Uyarı
                </span>
              </button>
            </div>
          </section>

          {/* 5 Adımlı Sekme Çubuğu */}
          <nav
            aria-label="Proje hazırlık adımları"
            className="grid grid-cols-2 sm:grid-cols-5 gap-1 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-1"
          >
            {STEPS.map((st, idx) => {
              const active = activeStep === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStep(st.id)}
                  aria-current={active ? "step" : undefined}
                  className={`${
                    idx === 4 ? "col-span-2 sm:col-span-1" : ""
                  } flex flex-col items-start px-2.5 py-2 rounded-sm text-left transition-colors ${
                    active
                      ? "bg-light-primary text-light-on-primary"
                      : "text-light-on-surface hover:bg-light-surface-container-low"
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] ${
                      active ? "text-light-on-primary/85" : "text-light-primary"
                    }`}
                  >
                    ADIM {st.num}
                  </span>
                  <span className="font-label text-label-sm leading-tight mt-0.5">
                    {st.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* ADIM İÇERİK PANELİ */}
          <article className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md">
            {/* ADIM 01: EYLEM TÜRÜ VE ÇAĞRI ÇERÇEVESİ */}
            {activeStep === "action_framework" && (
              <div className="flex flex-col gap-gutter-md">
                <div className="pb-2 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-mono-sm text-light-primary uppercase">
                      Adım 01 · Eylem Türü ve Çağrı Yılı
                    </span>
                    <h2 className="font-headline text-title-lg text-light-on-surface">
                      Başvuru Mantığını ve Teknik Kuralları Seçin
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Çağrı Yılı:
                    </span>
                    <select
                      aria-label="Çağrı Yılı"
                      value={draft.callYear}
                      onChange={(e) =>
                        handleCallYearSwitch(Number(e.target.value) as CallYear)
                      }
                      className="px-2.5 py-1 rounded-sm border border-light-primary bg-light-surface-container-low font-mono text-mono-sm text-light-primary font-bold"
                    >
                      <option value={2026}>2026 (Doğrulanmış Rehber)</option>
                      <option value={2027}>2027 (Ön Hazırlık · Doğrulanmalı)</option>
                    </select>
                  </div>
                </div>

                {spec.sourceMeta.verificationState ===
                  "needs_official_verification" && (
                  <div className="p-3 rounded-sm bg-amber-50 border border-amber-500 text-amber-950 text-body-sm flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <strong>Resmî Kaynakla Doğrulanmalı:</strong>{" "}
                      {spec.sourceMeta.missingOrPendingNote}
                    </div>
                  </div>
                )}

                {/* 4 Ayrı Eylem Türü Seçici (Her biri farklı ortaklık, süre ve bütçe mantığı yükler) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      "KA122-SCH",
                      "KA210-SCH",
                      "KA220-SCH",
                      "KA210-YOU",
                    ] as ActionCode[]
                  ).map((code) => {
                    const itemSpec = getActionRuleSpec(code, draft.callYear);
                    const selected = draft.actionCode === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleActionSwitch(code)}
                        aria-pressed={selected}
                        className={`text-left p-3.5 rounded-sm border transition-colors flex flex-col gap-1 ${
                          selected
                            ? "border-2 border-light-primary bg-light-surface-container-low"
                            : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low/50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-mono-sm font-bold text-light-primary">
                            {code}
                          </span>
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface">
                            {itemSpec.budgetModel === "unit_cost"
                              ? "Birim Maliyet"
                              : `Sabit Hibe: ${itemSpec.lumpSumTiersEur
                                  ?.map((t) => `${t / 1000}k€`)
                                  .join(" / ")}`}
                          </span>
                        </div>
                        <span className="font-label text-label-lg text-light-on-surface">
                          {itemSpec.titleTr}
                        </span>
                        <span className="text-body-sm text-light-on-surface-variant">
                          Süre: {itemSpec.durationMonths.min}–
                          {itemSpec.durationMonths.max} Ay · Asgari Kurum:{" "}
                          {itemSpec.partnershipRule.isSingleApplicantWithHostingPartners
                            ? "Tek Başvuru Sahibi + Ev Sahibi"
                            : `${itemSpec.partnershipRule.minOrganizations} Kurum (${itemSpec.partnershipRule.minProgrammeCountries} Program Ülkesi)`}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Seçili Eylem Türünün Resmî Kural ve Değerlendirme Özeti */}
                <div className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-label-md text-light-primary">
                      {draft.actionCode} Değerlendirme Ölçütleri (Toplam 100 Puan · Eşik: {spec.totalPassThreshold})
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {spec.sectorTr}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {spec.awardCriteria.map((ac) => (
                      <div
                        key={ac.id}
                        className="p-2.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-0.5"
                      >
                        <span className="font-mono text-mono-sm text-light-primary font-bold">
                          {ac.maxPoints} Puan (En az {ac.minPassPoints})
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface">
                          {ac.titleTr}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Proje Başlığı, Öncelik ve Süre */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1 md:col-span-2">
                    <span className="font-label text-label-md">Proje Başlığı</span>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => updateDraft({ title: e.target.value })}
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">
                      Proje Süresi (Ay: {spec.durationMonths.min}–{spec.durationMonths.max})
                    </span>
                    <input
                      type="number"
                      min={spec.durationMonths.min}
                      max={spec.durationMonths.max}
                      value={draft.durationMonths}
                      onChange={(e) =>
                        updateDraft({ durationMonths: Number(e.target.value) })
                      }
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 md:col-span-2">
                    <span className="font-label text-label-md">
                      Erasmus+ Yatay / Sektörel Önceliği
                    </span>
                    <select
                      value={draft.priorityTheme}
                      onChange={(e) =>
                        updateDraft({ priorityTheme: e.target.value })
                      }
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    >
                      <option value="Çevre ve İklim Değişikliğiyle Mücadele (Yatay Öncelik)">
                        Çevre ve İklim Değişikliğiyle Mücadele (Yatay Öncelik)
                      </option>
                      <option value="Dijital Dönüşüme Hazırlık, Tasarım ve Yetkinlik (Yatay Öncelik)">
                        Dijital Dönüşüme Hazırlık, Tasarım ve Yetkinlik (Yatay Öncelik)
                      </option>
                      <option value="Kapsayıcılık ve Çeşitlilik (Daha Az İmkânlı Katılımcılar)">
                        Kapsayıcılık ve Çeşitlilik (Daha Az İmkânlı Katılımcılar)
                      </option>
                      <option value="Demokratik Yaşama Katılım ve Ortak Değerler">
                        Demokratik Yaşama Katılım ve Ortak Değerler
                      </option>
                      <option value="Temel Beceriler, STEM ve Öğretmen Mesleki Gelişimi">
                        Temel Beceriler, STEM ve Öğretmen Mesleki Gelişimi
                      </option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">Hedef Kitle / Yaş</span>
                    <input
                      type="text"
                      value={draft.targetAgeGroup}
                      onChange={(e) =>
                        updateDraft({ targetAgeGroup: e.target.value })
                      }
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </label>
                </div>

                {/* Katılımcı Ekle Kartı */}
                <div className="p-4 rounded-sm bg-light-surface-container-lowest border border-light-primary-container flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-light-primary" />
                      <span className="font-headline text-title-md text-light-on-surface">
                        Katılımcı Ekle
                      </span>
                      <span className="px-2 py-0.5 rounded-sm bg-light-primary/10 text-light-primary font-mono text-mono-sm font-bold">
                        {participants.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowParticipantList((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm text-light-on-surface transition-colors"
                    >
                      <span>Katılımcı Listesi</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          showParticipantList ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {/* Katılımcı Çipleri */}
                  <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-light-outline-variant">
                    {participants.map((pt) => {
                      const initials = pt.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase();
                      return (
                        <span
                          key={pt.id}
                          className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-sm border border-light-primary-container bg-light-surface-container-low text-body-sm text-light-on-surface"
                        >
                          <span
                            className={`w-6 h-6 rounded-full ${pt.color} text-white font-mono text-[11px] font-bold inline-flex items-center justify-center shrink-0`}
                          >
                            {initials}
                          </span>
                          <span className="font-label text-label-sm">
                            {pt.name} ({pt.country})
                          </span>
                          {showParticipantList && (
                            <button
                              type="button"
                              onClick={() => handleRemoveParticipant(pt.id)}
                              aria-label={`${pt.name} katılımcısını kaldır`}
                              className="text-light-on-surface-variant hover:text-light-error"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>

                  {/* Hızlı Katılımcı Ekleme Satırı */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newParticipantName}
                      onChange={(e) => setNewParticipantName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddParticipant();
                        }
                      }}
                      placeholder="Katılımcı adı ve soyadı..."
                      className="flex-1 px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm focus:border-light-primary outline-none"
                    />
                    <select
                      aria-label="Katılımcı Ülkesi"
                      value={newParticipantCountry}
                      onChange={(e) => setNewParticipantCountry(e.target.value)}
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm"
                    >
                      {ERASMUS_COUNTRIES.slice(0, 33).map((c) => (
                        <option key={c.iso2} value={c.iso2}>
                          {c.iso2}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Katılımcı Rolü"
                      value={newParticipantRole}
                      onChange={(e) => setNewParticipantRole(e.target.value)}
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    >
                      <option value="Öğretmen">Öğretmen</option>
                      <option value="Öğrenci">Öğrenci</option>
                      <option value="Koordinatör">Koordinatör</option>
                      <option value="Yönetici">Yönetici</option>
                      <option value="Gençlik Çalışanı">Gençlik Çalışanı</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleAddParticipant}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-md shrink-0 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Ekle</span>
                    </button>
                  </div>
                </div>

                {/* Konuyu Ben Belirleyeceğim (Kilitlenebilir Anahtar Kartı) */}
                <div className="p-4 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <PencilLine className="w-4 h-4 text-light-primary mt-1 shrink-0" />
                      <div>
                        <h3 className="font-headline text-title-md text-light-on-surface">
                          Konuyu Ben Belirleyeceğim
                        </h3>
                        <p className="text-body-sm text-light-on-surface-variant">
                          Seçilmezse bu alan pasif kalır ve konuyu yapay zeka belirler.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-mono text-[11px] font-bold border ${
                          customTopicUnlocked
                            ? "bg-light-primary/10 text-light-primary border-light-primary/40"
                            : "bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant"
                        }`}
                      >
                        {customTopicUnlocked ? (
                          <>
                            <Unlock className="w-3 h-3" />
                            <span>AÇIK</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>KİLİTLİ</span>
                          </>
                        )}
                      </span>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={customTopicUnlocked}
                        onClick={() => setCustomTopicUnlocked((v) => !v)}
                        className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary transition-colors"
                      >
                        <span
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                            customTopicUnlocked
                              ? "bg-light-primary"
                              : "bg-light-outline-variant"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                              customTopicUnlocked ? "translate-x-4" : "translate-x-1"
                            }`}
                          />
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface">
                          {customTopicUnlocked
                            ? "Konuyu Ben Yazacağım"
                            : "Yapay Zeka Üretecek"}
                        </span>
                      </button>
                    </div>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Özel Proje Konusu &amp; Fikrim
                    </span>
                    <textarea
                      rows={3}
                      disabled={!customTopicUnlocked}
                      value={aiIdeaInput}
                      onChange={(e) => setAiIdeaInput(e.target.value)}
                      placeholder="Konuyu kendiniz belirlemek için yukarıdaki 'Konuyu Ben Belirleyeceğim' anahtarını açın..."
                      className={`w-full px-3 py-2.5 rounded-sm border text-body-sm outline-none transition-colors ${
                        customTopicUnlocked
                          ? "border-light-primary bg-light-surface-container-lowest text-light-on-surface"
                          : "border-light-outline-variant bg-light-surface-container-low/70 text-light-on-surface-variant cursor-not-allowed"
                      }`}
                    />
                  </label>
                </div>

                {/* Tam Genişlik Yapay Zeka ile Oluştur Düğmesi */}
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={() => void handleGenerateProjectWithAi(false)}
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-headline text-title-md transition-colors disabled:opacity-60 shadow-sm"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>
                    {aiGenerating
                      ? "Yapay Zeka ile Proje Oluşturuluyor..."
                      : "Yapay Zeka ile Oluştur"}
                  </span>
                </button>

                {aiHelperMessage && (
                  <div className="p-3 rounded-sm bg-light-surface-container-low border border-light-primary/50 text-body-sm text-light-on-surface flex flex-col gap-2">
                    <p>{aiHelperMessage}</p>
                    {clarificationQuestions.length > 0 && (
                      <div className="flex flex-col gap-1.5 pt-1 border-t border-light-outline-variant">
                        <ul className="list-disc list-inside text-[12px] text-light-on-surface-variant">
                          {clarificationQuestions.map((q, qi) => (
                            <li key={qi}>{q}</li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => void handleGenerateProjectWithAi(true)}
                          className="self-start px-3 py-1 rounded-sm bg-light-secondary text-light-on-secondary font-label text-label-sm"
                        >
                          Yine de Önerilen Çerçeveyle Üret
                        </button>
                      </div>
                    )}
                    {preAiBackup && (
                      <button
                        type="button"
                        onClick={() => {
                          updateDraft(preAiBackup);
                          setPreAiBackup(null);
                          setAiHelperMessage("Önceki taslağınız geri yüklendi.");
                        }}
                        className="self-start px-3 py-1 rounded-sm border border-light-primary text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
                      >
                        Önceki Taslağa Geri Al
                      </button>
                    )}
                  </div>
                )}

                <div className="flex justify-end pt-2 border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => setActiveStep("objectives_wps")}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    <span>Sonraki: İhtiyaç, Hedef ve İş Paketleri</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ADIM 02: İHTİYAÇ ANALİZİ, HEDEFLER, İŞ PAKETLERİ VE GÖSTERGELER */}
            {activeStep === "objectives_wps" && (
              <div className="flex flex-col gap-gutter-md">
                <div className="pb-2 border-b border-light-outline-variant">
                  <span className="font-mono text-mono-sm text-light-secondary uppercase">
                    Adım 02 · İçerik ve Uygulama Tasarımı
                  </span>
                  <h2 className="font-headline text-title-lg text-light-on-surface">
                    İhtiyaç Analizi, Hedefler, İş Paketleri ve İzleme Planı
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 md:col-span-2">
                    <span className="font-label text-label-md">Kısa Proje Özeti</span>
                    <textarea
                      rows={2}
                      value={draft.summary}
                      onChange={(e) => updateDraft({ summary: e.target.value })}
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">
                      Kurumsal İhtiyaç Analizi (Kanıt &amp; Veri Tabanlı)
                    </span>
                    <textarea
                      rows={4}
                      value={draft.needsAnalysis}
                      onChange={(e) =>
                        updateDraft({ needsAnalysis: e.target.value })
                      }
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">
                      Somut ve Ölçülebilir Proje Hedefleri
                    </span>
                    <textarea
                      rows={4}
                      value={draft.objectives}
                      onChange={(e) => updateDraft({ objectives: e.target.value })}
                      className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </label>
                </div>

                {/* İş Paketleri / Faaliyet Blokları ve Zaman Çizelgesi */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-light-on-surface">
                      {draft.actionCode === "KA122-SCH"
                        ? "Hareketlilik Faaliyet Aşamaları ve Göstergeler"
                        : "İş Paketleri (Work Packages), Zaman Çizelgesi ve Göstergeler"}
                    </span>
                    <button
                      type="button"
                      onClick={handleAddWp}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-light-primary text-light-primary font-label text-label-sm hover:bg-light-surface-container-low"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Blok Ekle</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-2">
                    {draft.workPackages.map((wp) => (
                      <div
                        key={wp.id}
                        className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-[72px_1fr_90px_110px_90px] gap-2 items-center">
                          <input
                            type="text"
                            aria-label="Kod"
                            value={wp.code}
                            onChange={(e) =>
                              handleUpdateWp(wp.id, { code: e.target.value })
                            }
                            className="px-2 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm font-bold text-light-primary"
                          />
                          <input
                            type="text"
                            aria-label="İş paketi başlığı"
                            value={wp.title}
                            onChange={(e) =>
                              handleUpdateWp(wp.id, { title: e.target.value })
                            }
                            className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm font-medium"
                          />
                          <label className="flex items-center gap-1 font-mono text-mono-sm">
                            <span className="text-[11px] text-light-on-surface-variant">
                              Lider:
                            </span>
                            <input
                              type="text"
                              maxLength={2}
                              value={wp.leadCountryIso2}
                              onChange={(e) =>
                                handleUpdateWp(wp.id, {
                                  leadCountryIso2: e.target.value.toUpperCase(),
                                })
                              }
                              className="w-11 px-1.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest uppercase"
                            />
                          </label>
                          <div className="flex items-center gap-1 font-mono text-mono-sm">
                            <span className="text-[11px] text-light-on-surface-variant">
                              Ay:
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={36}
                              value={wp.startMonth}
                              onChange={(e) =>
                                handleUpdateWp(wp.id, {
                                  startMonth: Number(e.target.value),
                                })
                              }
                              className="w-11 px-1 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest"
                            />
                            <span>-</span>
                            <input
                              type="number"
                              min={1}
                              max={36}
                              value={wp.endMonth}
                              onChange={(e) =>
                                handleUpdateWp(wp.id, {
                                  endMonth: Number(e.target.value),
                                })
                              }
                              className="w-11 px-1 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest"
                            />
                          </div>
                          <label className="flex items-center gap-1 font-mono text-mono-sm">
                            <span className="text-[11px] text-light-on-surface-variant">
                              Pay %:
                            </span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={wp.allocatedSharePercent}
                              onChange={(e) =>
                                handleUpdateWp(wp.id, {
                                  allocatedSharePercent: Number(e.target.value),
                                })
                              }
                              className="w-12 px-1 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest"
                            />
                          </label>
                        </div>

                        <label className="flex flex-col gap-0.5">
                          <span className="text-[11px] font-label text-light-on-surface-variant">
                            Nicel ve Nitel Başarı Göstergeleri (Indicators):
                          </span>
                          <input
                            type="text"
                            value={wp.indicators}
                            onChange={(e) =>
                              handleUpdateWp(wp.id, { indicators: e.target.value })
                            }
                            className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Yaygınlaştırma, Sürdürülebilirlik ve Risk Planı */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Yaygınlaştırma ve Açık Erişim Planı
                    </span>
                    <textarea
                      rows={3}
                      value={draft.disseminationPlan}
                      onChange={(e) =>
                        updateDraft({ disseminationPlan: e.target.value })
                      }
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Kurumsal Sürdürülebilirlik Planı
                    </span>
                    <textarea
                      rows={3}
                      value={draft.sustainabilityPlan}
                      onChange={(e) =>
                        updateDraft({ sustainabilityPlan: e.target.value })
                      }
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Risk Azaltma ve Veri Koruma Önlemleri
                    </span>
                    <textarea
                      rows={3}
                      value={draft.riskMitigation}
                      onChange={(e) =>
                        updateDraft({ riskMitigation: e.target.value })
                      }
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </label>
                </div>

                <div className="flex justify-between pt-2 border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => setActiveStep("action_framework")}
                    className="px-4 py-2 rounded-sm border border-light-outline-variant font-label text-label-md"
                  >
                    Önceki Adım
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep("partners_eligibility")}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    <span>Sonraki: Ortaklar ve Ülke Uygunluğu</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ADIM 03: ORTAK KURUMLAR, ROL DAĞILIMI VE ÜLKE UYGUNLUĞU */}
            {activeStep === "partners_eligibility" && (
              <div className="flex flex-col gap-gutter-md">
                <div className="pb-2 border-b border-light-outline-variant">
                  <span className="font-mono text-mono-sm text-light-tertiary uppercase">
                    Adım 03 · Ortaklık Kuralları ({draft.actionCode})
                  </span>
                  <h2 className="font-headline text-title-lg text-light-on-surface">
                    Ortak Kurumlar, OID Doğrulaması ve Rol Dağılımı
                  </h2>
                  <p className="text-body-sm text-light-on-surface-variant mt-0.5">
                    {spec.partnershipRule.ruleSummaryTr}
                  </p>
                </div>

                {/* Mevcut Ortaklar Listesi */}
                <div className="flex flex-col gap-2">
                  {draft.partners.map((partner) => {
                    const elig = evaluateCountryEligibility(
                      partner.countryIso2,
                      draft.actionCode,
                      draft.callYear
                    );
                    const isEligible =
                      partner.role === "applicant_coordinator"
                        ? elig?.canBeApplicant
                        : elig?.canBeFullPartner ||
                          elig?.canBeConditionalHostOrPartner;

                    return (
                      <div
                        key={partner.id}
                        className={`p-3 rounded-sm border flex flex-col gap-1.5 ${
                          isEligible
                            ? "bg-light-surface-container-low border-light-outline-variant"
                            : "bg-red-50 border-light-error"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-label text-label-lg text-light-on-surface">
                              {partner.orgName}
                            </span>
                            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                              {partner.city}, {partner.countryIso2}
                            </span>
                            <span className="font-mono text-mono-sm text-light-primary">
                              OID: {partner.oid}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-primary/10 text-light-primary">
                              {partner.role === "applicant_coordinator"
                                ? "Koordinatör / Başvuru Sahibi"
                                : partner.role === "hosting_partner"
                                ? "Ev Sahibi Kurum (KA1)"
                                : "Tam Ortak (KA2)"}
                            </span>
                            {partner.role !== "applicant_coordinator" && (
                              <button
                                type="button"
                                onClick={() => handleRemovePartner(partner.id)}
                                aria-label={`${partner.orgName} kurumunu kaldır`}
                                className="text-light-error hover:bg-light-error-container/40 p-1 rounded-sm"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-body-sm text-light-on-surface-variant">
                          <strong>Ülke Statüsü:</strong>{" "}
                          {elig?.statusLabelTr || "Bilinmeyen Ülke"}
                        </p>

                        <input
                          type="text"
                          value={partner.assignedResponsibility}
                          onChange={(e) =>
                            updateDraft({
                              partners: draft.partners.map((p) =>
                                p.id === partner.id
                                  ? {
                                      ...p,
                                      assignedResponsibility: e.target.value,
                                    }
                                  : p
                              ),
                            })
                          }
                          aria-label={`${partner.orgName} sorumluluk tanımı`}
                          className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Yeni Kurum Ekleme Formu */}
                <form
                  onSubmit={handleAddPartner}
                  className="p-3 rounded-sm bg-light-surface-container-lowest border border-light-primary-container flex flex-col gap-2.5"
                >
                  <span className="font-label text-label-md text-light-primary">
                    Projeye Yeni Kurum Ekle
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    <input
                      type="text"
                      required
                      value={newPartnerName}
                      onChange={(e) => setNewPartnerName(e.target.value)}
                      placeholder="Kurum adı..."
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-body-sm"
                    />
                    <input
                      type="text"
                      required
                      value={newPartnerOid}
                      onChange={(e) => setNewPartnerOid(e.target.value)}
                      placeholder="OID (E10...)"
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant font-mono text-mono-sm"
                    />
                    <select
                      value={newPartnerCountry}
                      onChange={(e) => setNewPartnerCountry(e.target.value)}
                      aria-label="Ortak kurum ülkesi"
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-body-sm"
                    >
                      {ERASMUS_COUNTRIES.map((c) => (
                        <option key={c.iso2} value={c.iso2}>
                          {c.nameTr} ({c.iso2})
                        </option>
                      ))}
                    </select>
                    <select
                      value={newPartnerRole}
                      onChange={(e) =>
                        setNewPartnerRole(
                          e.target.value as DraftPartnerEntry["role"]
                        )
                      }
                      aria-label="Ortak rolü"
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-body-sm"
                    >
                      <option value="full_partner">Tam Ortak (KA2)</option>
                      <option value="hosting_partner">Ev Sahibi Kurum (KA1)</option>
                      <option value="applicant_coordinator">
                        Başvuru Sahibi / Koordinatör
                      </option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr_auto] gap-2">
                    <input
                      type="text"
                      value={newPartnerCity}
                      onChange={(e) => setNewPartnerCity(e.target.value)}
                      placeholder="Şehir"
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-body-sm"
                    />
                    <input
                      type="text"
                      value={newPartnerTask}
                      onChange={(e) => setNewPartnerTask(e.target.value)}
                      placeholder="Kurumun projedeki spesifik görevi ve uzmanlık katkısı..."
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-body-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      Kurumu Ekle
                    </button>
                  </div>
                </form>

                <div className="flex justify-between pt-2 border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => setActiveStep("objectives_wps")}
                    className="px-4 py-2 rounded-sm border border-light-outline-variant font-label text-label-md"
                  >
                    Önceki Adım
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep("budget_model")}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    <span>Sonraki: Hibe Yöntemi ve Bütçe</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ADIM 04: EYLEM TÜRÜNE ÖZGÜ BÜTÇE YÖNTEMİ (UNIT COST vs LUMP SUM) */}
            {activeStep === "budget_model" && (
              <div className="flex flex-col gap-gutter-md">
                <div className="pb-2 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-mono-sm text-light-primary uppercase">
                      Adım 04 · {draft.actionCode} Hibe Mimarisi
                    </span>
                    <h2 className="font-headline text-title-lg text-light-on-surface">
                      {spec.budgetModel === "lump_sum"
                        ? "Sabit Götürü Hibe (Lump Sum) Paketi ve İş Paketi Dağılımı"
                        : "KA122-SCH Birim Maliyet (Unit Cost) Çalışma Hesaplayıcısı"}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={runVerifiedContextAssistant}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-secondary text-light-on-secondary font-label text-label-sm hover:opacity-95"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Doğrulanmış Rehber Bağlamıyla Gerekçe Üret</span>
                  </button>
                </div>

                {aiHelperMessage && (
                  <div className="p-3 rounded-sm bg-light-surface-container border border-light-primary text-body-sm text-light-on-surface">
                    {aiHelperMessage}
                  </div>
                )}

                {spec.budgetModel === "lump_sum" ? (
                  /* KA210 (30k/60k) ve KA220 (120k/250k/400k) Götürü Hibe Ekranı */
                  <div className="flex flex-col gap-3">
                    <p className="text-body-sm text-light-on-surface-variant">
                      {draft.actionCode} projelerinde tekil seyahat veya günlük harcırah tablosu sunulmaz; faaliyet kapsamına uygun sabit götürü hibe paketlerinden biri seçilir ve iş paketlerine dağıtılır.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(spec.lumpSumTiersEur || []).map((tier) => {
                        const selected = draft.selectedLumpSumEur === tier;
                        return (
                          <button
                            key={tier}
                            type="button"
                            onClick={() =>
                              updateDraft({ selectedLumpSumEur: tier })
                            }
                            aria-pressed={selected}
                            className={`p-3.5 rounded-sm border text-left flex flex-col gap-1 ${
                              selected
                                ? "border-2 border-light-primary bg-light-surface-container-low"
                                : "border-light-outline-variant bg-light-surface-container-lowest"
                            }`}
                          >
                            <span className="font-mono text-title-lg font-bold text-light-primary">
                              {tier.toLocaleString("tr-TR")} EUR
                            </span>
                            <span className="text-body-sm text-light-on-surface-variant">
                              {draft.actionCode} Resmî Götürü Hibe Paketi
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* İş Paketleri Yüzde ve Avro Dağılımı */}
                    <div className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
                      <span className="font-label text-label-md text-light-on-surface">
                        İş Paketlerine Göre Bütçe Dağılımı
                      </span>
                      {draft.workPackages.map((wp) => {
                        const eurAmount = Math.round(
                          (draft.selectedLumpSumEur * wp.allocatedSharePercent) /
                            100
                        );
                        return (
                          <div
                            key={wp.id}
                            className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-body-sm"
                          >
                            <span className="font-medium">
                              {wp.code} · {wp.title}
                            </span>
                            <div className="flex items-center gap-2 font-mono text-mono-sm">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={wp.allocatedSharePercent}
                                onChange={(e) =>
                                  handleUpdateWp(wp.id, {
                                    allocatedSharePercent: Number(
                                      e.target.value
                                    ),
                                  })
                                }
                                className="w-14 px-1.5 py-0.5 rounded-sm border border-light-outline-variant text-right"
                              />
                              <span>%</span>
                              <span className="text-light-primary font-bold min-w-[96px] text-right">
                                {eurAmount.toLocaleString("tr-TR")} EUR
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* KA122-SCH Birim Maliyet (Unit Cost) Hesaplayıcı */
                  <div className="flex flex-col gap-3">
                    <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface-variant">
                      {spec.unitCostReference?.noteTr}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm">
                          Mesafe Bandı (2026 Rehberi)
                        </span>
                        <select
                          value={draft.ka122UnitParams.travelDistanceBandId}
                          onChange={(e) =>
                            updateDraft({
                              ka122UnitParams: {
                                ...draft.ka122UnitParams,
                                travelDistanceBandId: e.target.value,
                              },
                            })
                          }
                          className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                        >
                          {spec.unitCostReference?.travelBands.map((b) => (
                            <option key={b.bandId} value={b.bandId}>
                              {b.label} (Std: {b.standardEur}€ / Yeşil:{" "}
                              {b.greenEur}€)
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm">
                          Seyahat Türü
                        </span>
                        <select
                          value={
                            draft.ka122UnitParams.isGreenTravel
                              ? "green"
                              : "standard"
                          }
                          onChange={(e) =>
                            updateDraft({
                              ka122UnitParams: {
                                ...draft.ka122UnitParams,
                                isGreenTravel: e.target.value === "green",
                              },
                            })
                          }
                          className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                        >
                          <option value="green">
                            Yeşil Seyahat (Düşük Emisyon · +%50 Mesafe)
                          </option>
                          <option value="standard">Standart Seyahat</option>
                        </select>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm">
                          Öğrenci Katılımcı Sayısı
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={40}
                          value={draft.ka122UnitParams.learnerParticipants}
                          onChange={(e) =>
                            updateDraft({
                              ka122UnitParams: {
                                ...draft.ka122UnitParams,
                                learnerParticipants: Number(e.target.value),
                              },
                            })
                          }
                          className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant font-mono text-mono-sm"
                        />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm">
                          Personel Katılımcı Sayısı
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={draft.ka122UnitParams.staffParticipants}
                          onChange={(e) =>
                            updateDraft({
                              ka122UnitParams: {
                                ...draft.ka122UnitParams,
                                staffParticipants: Number(e.target.value),
                              },
                            })
                          }
                          className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant font-mono text-mono-sm"
                        />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm">
                          Aynı Mentoru Eşzamanlı Gözlemleyen Kişi (Azami 2)
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={
                            draft.ka122UnitParams
                              .jobShadowingSameMentorConcurrent
                          }
                          onChange={(e) =>
                            updateDraft({
                              ka122UnitParams: {
                                ...draft.ka122UnitParams,
                                jobShadowingSameMentorConcurrent: Number(
                                  e.target.value
                                ),
                              },
                            })
                          }
                          className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant font-mono text-mono-sm"
                        />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm">
                          Ortalama Faaliyet Gün Sayısı
                        </span>
                        <input
                          type="number"
                          min={2}
                          max={30}
                          value={draft.ka122UnitParams.avgDurationDays}
                          onChange={(e) =>
                            updateDraft({
                              ka122UnitParams: {
                                ...draft.ka122UnitParams,
                                avgDurationDays: Number(e.target.value),
                              },
                            })
                          }
                          className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant font-mono text-mono-sm"
                        />
                      </label>
                    </div>

                    {/* Kalem Kalem Tahmin Özeti */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-3 rounded-sm bg-light-surface-container-low border border-light-primary-container font-mono text-mono-sm">
                      <div>
                        <span className="block text-[11px] text-light-on-surface-variant">
                          Seyahat
                        </span>
                        <strong>
                          {ka122Totals.travelEur.toLocaleString("tr-TR")} €
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[11px] text-light-on-surface-variant">
                          Bireysel Destek
                        </span>
                        <strong>
                          {ka122Totals.individualSupportEur.toLocaleString(
                            "tr-TR"
                          )}{" "}
                          €
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[11px] text-light-on-surface-variant">
                          Kurumsal Destek
                        </span>
                        <strong>
                          {ka122Totals.orgSupportEur.toLocaleString("tr-TR")} €
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[11px] text-light-on-surface-variant">
                          Dil + Kapsayıcılık
                        </span>
                        <strong>
                          {(
                            ka122Totals.linguisticEur + ka122Totals.inclusionEur
                          ).toLocaleString("tr-TR")}{" "}
                          €
                        </strong>
                      </div>
                      <div className="col-span-2 sm:col-span-1 text-light-primary">
                        <span className="block text-[11px]">Tahminî Toplam</span>
                        <strong className="text-title-md">
                          {ka122Totals.totalEur.toLocaleString("tr-TR")} €
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">
                    Bütçe ve Maliyet-Etkinlik Gerekçesi
                  </span>
                  <textarea
                    rows={3}
                    value={draft.budgetJustification}
                    onChange={(e) =>
                      updateDraft({ budgetJustification: e.target.value })
                    }
                    className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                </label>

                <div className="flex justify-between pt-2 border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => setActiveStep("partners_eligibility")}
                    className="px-4 py-2 rounded-sm border border-light-outline-variant font-label text-label-md"
                  >
                    Önceki Adım
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep("consistency_export")}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    <span>Sonraki: Tutarlılık Kontrolü &amp; Çıktı</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ADIM 05: TUTARLILIK KONTROLLERİ VE SÜRÜMLÜ BAŞVURU HAZIRLIK TASLAĞI */}
            {activeStep === "consistency_export" && (
              <div className="flex flex-col gap-gutter-md">
                <div className="pb-2 border-b border-light-outline-variant">
                  <span className="font-mono text-mono-sm text-light-primary uppercase">
                    Adım 05 · Kalite Güvencesi ve Sürümlü Çıktı
                  </span>
                  <h2 className="font-headline text-title-lg text-light-on-surface">
                    Teknik Tutarlılık Denetimi ve Başvuru Hazırlık Taslağı
                  </h2>
                </div>

                {/* Sorumluluk Sınırı ve Resmî Form Ayrımı Uyarısı */}
                <div className="p-3.5 rounded-sm bg-light-surface-container-low border-l-4 border-l-light-secondary border border-light-outline-variant flex items-start gap-2.5 text-body-sm">
                  <ShieldAlert className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-0.5">
                    <strong className="text-light-on-surface">
                      Resmî Başvuru Formu Değildir — Başvuru Hazırlık Taslağıdır
                    </strong>
                    <span className="text-light-on-surface-variant">
                      ErasMoveL proje kalitesini geliştiren ve eksikleri gösteren bir çalışma yardımcısıdır; hibe kazanımı veya uygunluk garantisi vermez. Nihai başvurular yalnızca Avrupa Komisyonu{" "}
                      <em>Erasmus+ and European Solidarity Corps</em> çevrimiçi sistemi üzerinden yetkili kurum temsilcisince teslim edilir.
                    </span>
                  </div>
                </div>

                {/* Tutarlılık Kontrol Listesi */}
                <div className="flex flex-col gap-2">
                  {consistencyItems.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-sm border flex items-start gap-2.5 ${
                        item.severity === "error"
                          ? "bg-red-50 border-light-error text-red-950"
                          : item.severity === "warning"
                          ? "bg-amber-50 border-amber-500 text-amber-950"
                          : "bg-green-50/70 border-green-700/40 text-green-950"
                      }`}
                    >
                      {item.severity === "error" ? (
                        <AlertCircle className="w-4 h-4 text-light-error shrink-0 mt-0.5" />
                      ) : item.severity === "warning" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
                      )}
                      <div className="flex flex-col gap-0.5 text-body-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] uppercase opacity-75">
                            {item.categoryTr}
                          </span>
                          <strong>{item.titleTr}</strong>
                        </div>
                        <span className="opacity-90">{item.detailTr}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {exportSuccessNote && (
                  <div className="p-2.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container text-body-sm">
                    {exportSuccessNote}
                  </div>
                )}

                {/* Son Aşama Onayı: Proje Bitti / Tamamlandı */}
                <div className="p-4 rounded-sm bg-light-surface-container-low border border-light-primary-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="inline-flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={projectFinished}
                      onChange={(e) => setProjectFinished(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-light-primary"
                    />
                    <span className="flex flex-col">
                      <strong className="font-label text-label-md text-light-on-surface">
                        Proje artık bitti, Geliştirme Alanına eklemeye hazır
                      </strong>
                      <span className="text-body-sm text-light-on-surface-variant">
                        Bu onay işaretlendiğinde &ldquo;Geliştirme Alanına Ekle&rdquo; düğmesi aktif olur ve yapay zekâ inceleme bölümü açılır.
                      </span>
                    </span>
                  </label>
                  <button
                    type="button"
                    disabled={!canAddToDevelopment}
                    onClick={handlePromoteToDevelopment}
                    className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-sm font-label text-label-md transition-colors ${
                      canAddToDevelopment
                        ? "bg-light-secondary text-light-on-secondary hover:opacity-95 shadow-sm"
                        : "bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant cursor-not-allowed opacity-60"
                    }`}
                  >
                    <span>Geliştirme Alanına Ekle</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Sürümlü Çıktı İndirme Düğmeleri */}
                <div className="pt-2 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadPreparationDraft("word")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-md transition-colors"
                    >
                      <FileText className="w-4 h-4" />
                      <span>
                        Word Taslağı İndir (.DOC · {draft.actionCode} {draft.callYear})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPreparationDraft("print")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-light-secondary text-light-secondary hover:bg-light-surface-container-low font-label text-label-sm"
                    >
                      <Download className="w-4 h-4" />
                      <span>PDF / Yazdır</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPreparationDraft("markdown")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-light-primary text-light-primary hover:bg-light-surface-container-low font-label text-label-sm"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Markdown (.MD)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPreparationDraft("json")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-sm"
                    >
                      <Download className="w-4 h-4" />
                      <span>Şema (.JSON)</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </article>

          {/* Alt Durum Çubuğu: Geliştirme Alanına Ekle (Son aşama + Proje Bitti onayına kadar pasif) */}
          <section
            aria-label="Geliştirme Alanına Aktarım Durumu"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
          >
            <div className="text-body-sm text-light-on-surface-variant">
              {canAddToDevelopment ? (
                <span className="text-green-800 font-label">
                  Proje tamamlandı olarak işaretlendi. Artık Geliştirme Alanına ekleyip yapay zekâ incelemesini başlatabilirsiniz.
                </span>
              ) : activeStep === "consistency_export" ? (
                <span>
                  Son aşamadasınız. Yukarıdaki <strong>&ldquo;Proje artık bitti&rdquo;</strong> onayını işaretlediğinizde düğme aktif olur.
                </span>
              ) : (
                <span>
                  <strong>Geliştirme Alanına Ekle</strong> düğmesi, 05. son aşamaya gelinip proje tamamlandı olarak işaretlendiğinde aktif olur.
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={!canAddToDevelopment}
              onClick={handlePromoteToDevelopment}
              className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-sm font-label text-label-md transition-colors ${
                canAddToDevelopment
                  ? "bg-light-primary text-light-on-primary hover:bg-light-tertiary shadow-sm"
                  : "bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant cursor-not-allowed opacity-55"
              }`}
            >
              <span>Geliştirme Alanına Ekle</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        </main>

        {/* SAĞ SÜTUN: Çalışma Ağım, Mesaj Odası ve Çağrı Takvimi */}
        <aside className="hidden lg:flex flex-col bg-light-surface-container-low/80 border-l border-light-outline-variant p-gutter-md gap-gutter-md">
          {/* Ortak Çalışma Ağı */}
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                İrtibat Ağım
              </span>
              <Link
                href="/ortaklar"
                className="font-mono text-mono-sm text-light-primary hover:underline"
              >
                {colleagues.length} Kişi
              </Link>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-2.5 flex flex-col gap-1.5">
              {colleagues.slice(0, 4).map((col) => (
                <div
                  key={col.id}
                  className="flex items-center justify-between gap-2 p-1.5 rounded-sm bg-light-surface-container-low/60 border border-light-outline-variant/60 text-body-sm"
                >
                  <div className="min-w-0">
                    <div className="font-label text-label-sm text-light-on-surface truncate">
                      {col.name} ({col.countryIso2})
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant truncate">
                      {col.institution}
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded-sm shrink-0 ${
                      col.relationStatus === "pending_incoming"
                        ? "bg-light-secondary-container text-light-on-secondary-container"
                        : "bg-light-surface-container text-light-primary"
                    }`}
                  >
                    {col.relationStatus === "pending_incoming"
                      ? "Davet"
                      : col.availability === "online"
                      ? "Çevrimiçi"
                      : "Hazır"}
                  </span>
                </div>
              ))}
              <Link
                href="/ortaklar"
                className="w-full mt-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-light-primary/10 text-light-primary border border-light-primary/40 hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Davetleri ve Ağı Yönet</span>
              </Link>
            </div>
          </section>

          {/* Proje Konuşmaları */}
          <section className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                Proje Odaları
              </span>
              <Link
                href="/mesajlar"
                className="font-mono text-mono-sm text-light-secondary hover:underline"
              >
                Mesaj Kutusu
              </Link>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-2.5 flex flex-col gap-1.5">
              {threads.map((th) => (
                <Link
                  key={th.id}
                  href="/mesajlar"
                  className="p-2 rounded-sm bg-light-surface-container-low/70 border border-light-outline-variant hover:border-light-primary flex flex-col gap-0.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-label text-label-sm text-light-on-surface truncate">
                      {th.title}
                    </span>
                    {th.actionBadge && (
                      <span className="font-mono text-[10px] text-light-primary">
                        {th.actionBadge}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-light-on-surface-variant truncate">
                    {th.participantsLabel}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Takvim ve Son Tarih Hatırlatıcısı (Doğrulama Durumu Etiketli) */}
          <section className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                Hazırlık Takvimi
              </span>
              <Calendar className="w-4 h-4 text-light-primary" />
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-2.5 flex flex-col gap-2 text-body-sm">
              <div className="border-l-4 border-l-light-secondary pl-2 flex flex-col">
                <span className="font-mono text-[10px] text-light-secondary">
                  1. TUR ÇAĞRI PENCERESİ (ŞUBAT)
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  KA122-SCH &amp; KA220-SCH Teslimi
                </span>
                <span className="text-[11px] text-light-on-surface-variant">
                  Kesin gün ve saat (Brüksel saati) için ua.gov.tr çağrı duyurusunu doğrulayın.
                </span>
              </div>
              <div className="border-l-4 border-l-light-primary pl-2 flex flex-col">
                <span className="font-mono text-[10px] text-light-primary">
                  ORTAK YETKİ BELGESİ (MANDATE)
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  OID &amp; Yasal Temsilci İmzaları
                </span>
                <span className="text-[11px] text-light-on-surface-variant">
                  Son başvurudan en az 10 gün önce tamamlanması önerilir.
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
