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
  actionCode: ActionCode;
  callYear: CallYear;
  priorityTheme: string;
  targetAgeGroup: string;
  durationMonths: number;
  summary: string;
  needsAnalysis: string;
  objectives: string;
  activitiesAndMethodology: string;
  disseminationPlan: string;
  sustainabilityPlan: string;
  riskMitigation: string;
  budgetJustification: string;
  // KA210 / KA220 için seçilen götürü hibe
  selectedLumpSumEur: number;
  // KA122 için birim maliyet çalışma parametreleri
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
  const spec = getActionRuleSpec("KA122-SCH", draft.callYear);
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

  if (draft.actionCode === "KA122-SCH") {
    const hostingPartners = draft.partners.filter(
      (p) => p.role === "hosting_partner" || p.role === "full_partner"
    );
    if (hostingPartners.length === 0) {
      results.push({
        id: "ka122-hosting-missing",
        categoryTr: "Ülke & Ortaklık Uygunluğu",
        severity: "warning",
        titleTr: "Yurt dışı ev sahibi (hosting) kurum henüz tanımlanmadı",
        detailTr:
          "KA122-SCH başvurusunu tek okul yapar; ancak hareketlilik kalitesini kanıtlamak için en az 1 ev sahibi kurum planlanması güçlü biçimde önerilir.",
      });
    } else {
      results.push({
        id: "ka122-hosting-ok",
        categoryTr: "Ülke & Ortaklık Uygunluğu",
        severity: "ok",
        titleTr: `Tek başvuru sahibi + ${hostingPartners.length} ev sahibi kurum yapısı doğru`,
        detailTr: "KA122-SCH tekil başvuru mantığına uyumlu.",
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
    // KA122-SCH Unit Cost kontrolleri
    const p = draft.ka122UnitParams;
    const totalPax = p.learnerParticipants + p.staffParticipants;
    if (totalPax > 30) {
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
        id: "ka122-job-shadowing-2026",
        categoryTr: "Hedef, Faaliyet & Gösterge Uyumu",
        severity: "error",
        titleTr: "2026 İşbaşı Gözlem (Job Shadowing) eşzamanlı katılımcı kuralı ihlali",
        detailTr:
          "2026 Program Rehberi kuralına göre aynı mentoru aynı anda en fazla 2 personel gözlemleyebilir.",
      });
    } else {
      results.push({
        id: "ka122-unitcost-ok",
        categoryTr: "Bütçe & Hibe Yöntemi",
        severity: "ok",
        titleTr: "KA122-SCH birim maliyet parametreleri rehber sınırlarıyla uyumlu",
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

  return results;
}
