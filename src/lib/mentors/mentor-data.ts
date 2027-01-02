"use client";

import { useCallback, useEffect, useState } from "react";
import type { ActionCode } from "@/lib/erasmus/rules";

export interface MentorReviewItem {
  id: string;
  reviewerName: string;
  institution: string;
  countryIso2: string;
  rating: number;
  comment: string;
  dateLabel: string;
}

export interface MentorProfile {
  id: string;
  name: string;
  title: string;
  countryIso2: string;
  city: string;
  languages: string[];
  specialties: ActionCode[];
  focusTags: string[];
  satisfactionScore: number;
  reviewCount: number;
  completedProjectsCount: number;
  approvalRatePct: number;
  yearsExperience: number;
  hourlyFeeEur: number;
  fullProjectFeeEur: number;
  responseTimeLabel: string;
  availability: "available" | "limited" | "booked";
  bioTr: string;
  servicesIncluded: string[];
  sampleReviews: MentorReviewItem[];
  avatarColor: string;
  verified: boolean;
  isDemoData: true;
}

export type MentorEngagementType = "hourly" | "package";

export interface AssignedMentorRecord {
  id: string;
  scopeKey: string;
  mentorId: string;
  mentorName: string;
  mentorTitle: string;
  mentorCountryIso2: string;
  engagementType: MentorEngagementType;
  agreedFeeEur: number;
  scopeNote: string;
  assignedAtIso: string;
  status: "pending_request" | "active" | "completed";
  userRating?: number;
  userReview?: string;
}

export const MENTOR_DIRECTORY: MentorProfile[] = [
  {
    id: "mnt-aylin-kaya",
    name: "Dr. Aylin Kaya",
    title: "Kıdemli Erasmus+ Proje Değerlendiricisi & Okul Hareketliliği Mentörü",
    countryIso2: "TR",
    city: "Ankara",
    languages: ["Türkçe", "İngilizce", "Almanca"],
    specialties: ["KA122-SCH", "KA210-SCH", "KA220-SCH"],
    focusTags: ["Dijital Dönüşüm", "STEM", "Kapsayıcılık", "Akreditasyon"],
    satisfactionScore: 4.9,
    reviewCount: 48,
    completedProjectsCount: 64,
    approvalRatePct: 94,
    yearsExperience: 12,
    hourlyFeeEur: 60,
    fullProjectFeeEur: 950,
    responseTimeLabel: "2 saat içinde",
    availability: "available",
    bioTr:
      "Milli Eğitim bünyesinde ve ulusal değerlendirme süreçlerinde 12 yılı aşkın deneyime sahibim. Okul eğitimi alanında KA122 kısa dönemli projelerin hedeflerini, öğrenme çıktılarını ve yaygınlaştırma planlarını yüksek puan alacak şekilde yapılandırıyorum.",
    servicesIncluded: [
      "Proje fikri ve Erasmus+ öncelik eşleştirmesi",
      "Başvuru formu bölüm bazlı detaylı redaksiyon",
      "Bütçe, hareketlilik akışı ve risk analizi kontrolü",
      "Değerlendirici rubriğine göre ön puanlama raporu",
      "Sonuç sonrası iyileştirme ve revizyon görüşmesi",
    ],
    sampleReviews: [
      {
        id: "rev-ak-1",
        reviewerName: "Selim Demir",
        institution: "Çankaya Fen Lisesi",
        countryIso2: "TR",
        rating: 5,
        comment:
          "KA122-SCH başvurumuzdaki hedefler ile faaliyetler arasındaki bağı baştan kurduk. 91 puanla ilk başvurumuzda kabul aldık.",
        dateLabel: "Şubat 2026",
      },
      {
        id: "rev-ak-2",
        reviewerName: "Hülya Arslan",
        institution: "Bursa Nilüfer Ortaokulu",
        countryIso2: "TR",
        rating: 5,
        comment:
          "Sadece metin düzeltmedi, ölçülebilir göstergeleri nasıl kuracağımızı da öğretti. Çok hızlı ve yapıcı geri dönüş yapıyor.",
        dateLabel: "Aralık 2025",
      },
      {
        id: "rev-ak-3",
        reviewerName: "Cem Öztürk",
        institution: "İzmir Atatürk Anadolu Lisesi",
        countryIso2: "TR",
        rating: 4.8,
        comment:
          "Yaygınlaştırma ve etki bölümündeki revizyonları harikaydı. Son dakika bütçe hatamızı yakalayıp bizi kurtardı.",
        dateLabel: "Ekim 2025",
      },
    ],
    avatarColor: "#2563EB",
    verified: true,
    isDemoData: true,
  },
  {
    id: "mnt-markus-weber",
    name: "Markus Weber",
    title: "AB Konsorsiyum Stratejisti & KA220 İşbirliği Uzmanı",
    countryIso2: "DE",
    city: "Münih",
    languages: ["Almanca", "İngilizce", "Fransızca"],
    specialties: ["KA220-SCH", "KA210-SCH", "KA121-VET"],
    focusTags: ["Konsorsiyum Yönetimi", "İş Paketleri", "Yeşil Beceriler", "Kalite Güvencesi"],
    satisfactionScore: 4.9,
    reviewCount: 39,
    completedProjectsCount: 52,
    approvalRatePct: 92,
    yearsExperience: 14,
    hourlyFeeEur: 95,
    fullProjectFeeEur: 1950,
    responseTimeLabel: "4 saat içinde",
    availability: "limited",
    bioTr:
      "Almanya ve Orta Avrupa merkezli 50'den fazla büyük ölçekli KA220 işbirliği ortaklığına liderlik ettim. Çok ortaklı konsorsiyumlarda iş paketi (WP) dağılımı, götürü usul (lump sum) bütçe kurgusu ve kalite izleme planlarında uzmanım.",
    servicesIncluded: [
      "Konsorsiyum ortak rol ve yetkinlik matrisi",
      "İş paketi (WP) ve zaman çizelgesi mimarisi",
      "Lump sum bütçe gerekçelendirme ve maliyet dengesi",
      "Uluslararası ortak koordinasyon toplantısı moderasyonu",
    ],
    sampleReviews: [
      {
        id: "rev-mw-1",
        reviewerName: "Zeynep Aktaş",
        institution: "İstanbul Teknik Koleji",
        countryIso2: "TR",
        rating: 5,
        comment:
          "4 ülkeli KA220-SCH konsorsiyumumuzda iş paketlerini netleştirerek başvuru kalitemizi bambaşka bir seviyeye taşıdı.",
        dateLabel: "Ocak 2026",
      },
      {
        id: "rev-mw-2",
        reviewerName: "Piotr Nowak",
        institution: "Zespół Szkół Technicznych",
        countryIso2: "PL",
        rating: 4.9,
        comment:
          "Bütçe justifications ve risk tablosu konusunda tanıdığım en sistematik danışman.",
        dateLabel: "Kasım 2025",
      },
    ],
    avatarColor: "#7C3AED",
    verified: true,
    isDemoData: true,
  },
  {
    id: "mnt-elena-rossi",
    name: "Elena Rossi",
    title: "Yetişkin Eğitimi & Kapsayıcılık Projeleri Mentörü",
    countryIso2: "IT",
    city: "Bolonya",
    languages: ["İtalyanca", "İngilizce", "İspanyolca"],
    specialties: ["KA122-ADU", "KA210-ADU", "KA122-SCH"],
    focusTags: ["Hayat Boyu Öğrenme", "Göçmen Entegrasyonu", "Kültürlerarası", "Aktif Yaşlanma"],
    satisfactionScore: 4.8,
    reviewCount: 34,
    completedProjectsCount: 41,
    approvalRatePct: 89,
    yearsExperience: 9,
    hourlyFeeEur: 65,
    fullProjectFeeEur: 1100,
    responseTimeLabel: "3 saat içinde",
    availability: "available",
    bioTr:
      "Halk eğitimi merkezleri, belediyeler ve yetişkin öğrenmesi dernekleri için kapsayıcı KA122-ADU ve KA210-ADU projeleri geliştiriyorum. EPALE entegrasyonu ve dezavantajlı grupların katılım stratejileri en güçlü olduğum alanlardır.",
    servicesIncluded: [
      "Hedef kitle ihtiyaç analizi ve kapsayıcılık planı",
      "EPALE ve ulusal yaygınlaştırma stratejisi",
      "Öğrenme çıktılarının Europass ile tanınması",
      "İtalyan ve Akdeniz ortaklık ağı yönlendirmesi",
    ],
    sampleReviews: [
      {
        id: "rev-er-1",
        reviewerName: "Fatma Şahin",
        institution: "Konya Selçuklu Halk Eğitimi Merkezi",
        countryIso2: "TR",
        rating: 5,
        comment:
          "KA122-ADU başvurumuzda yetişkin öğrenenlerin takibi ve EPALE kullanımına dair önerileri bize çok yüksek puan kazandırdı.",
        dateLabel: "Şubat 2026",
      },
      {
        id: "rev-er-2",
        reviewerName: "Murat Çelik",
        institution: "Adana Yaşam Boyu Eğitim Derneği",
        countryIso2: "TR",
        rating: 4.7,
        comment:
          "İngilizce metinlerimizi Avrupa standartlarında akıcı ve ikna edici hale getirdi.",
        dateLabel: "Eylül 2025",
      },
    ],
    avatarColor: "#EA580C",
    verified: true,
    isDemoData: true,
  },
  {
    id: "mnt-javier-morales",
    name: "Javier Morales",
    title: "Gençlik Ortaklıkları & Yaygın Eğitim Danışmanı",
    countryIso2: "ES",
    city: "Barselona",
    languages: ["İspanyolca", "İngilizce", "Katalanca"],
    specialties: ["KA210-YOU", "KA210-ADU"],
    focusTags: ["Gençlik Katılımı", "Medya Okuryazarlığı", "Demokratik Katılım", "Youthpass"],
    satisfactionScore: 4.8,
    reviewCount: 29,
    completedProjectsCount: 37,
    approvalRatePct: 87,
    yearsExperience: 8,
    hourlyFeeEur: 50,
    fullProjectFeeEur: 680,
    responseTimeLabel: "1 gün içinde",
    availability: "available",
    bioTr:
      "STK'lar ve gençlik grupları için yaratıcı, yüksek etkili KA210-YOU projeleri tasarlıyorum. Youthpass öğrenme süreci kurgusu, yaygın eğitim yöntemleri ve gençlerin karar alma süreçlerine katılımını netleştirme konusunda pratik destek veriyorum.",
    servicesIncluded: [
      "Youthpass ve yaygın eğitim yöntemleri tasarımı",
      "Gençlik odaklı etki ve sosyal medya yaygınlaştırma planı",
      "60.000 € götürü usul bütçe dağılım rehberliği",
      "Başvuru öncesi güçlü-zayıf yön kontrol listesi",
    ],
    sampleReviews: [
      {
        id: "rev-jm-1",
        reviewerName: "Deniz Yıldız",
        institution: "Ege Gençlik İnisiyatifi",
        countryIso2: "TR",
        rating: 5,
        comment:
          "İlk kez KA210-YOU yazıyorduk. Javier sayesinde gençlik terminolojisini doğru kullandık ve 60.000 € hibe kazandık.",
        dateLabel: "Ocak 2026",
      },
      {
        id: "rev-jm-2",
        reviewerName: "Buse Karaca",
        institution: "Mersin Gençlik Platformu",
        countryIso2: "TR",
        rating: 4.6,
        comment:
          "Fiyat-performans açısından çok iyi bir mentor, özellikle etkinlik tasarımında yaratıcı fikirler veriyor.",
        dateLabel: "Kasım 2025",
      },
    ],
    avatarColor: "#C026D3",
    verified: true,
    isDemoData: true,
  },
  {
    id: "mnt-hendrik-visser",
    name: "Hendrik Visser",
    title: "Mesleki Eğitim (VET) & Akreditasyon Uzmanı",
    countryIso2: "NL",
    city: "Utrecht",
    languages: ["Felemenkçe", "İngilizce", "Almanca"],
    specialties: ["KA121-VET", "KA220-SCH"],
    focusTags: ["Mesleki Staj", "ECVET", "İş Başı Öğrenme", "Sanayi İşbirliği"],
    satisfactionScore: 5.0,
    reviewCount: 22,
    completedProjectsCount: 31,
    approvalRatePct: 95,
    yearsExperience: 15,
    hourlyFeeEur: 85,
    fullProjectFeeEur: 1450,
    responseTimeLabel: "6 saat içinde",
    availability: "booked",
    bioTr:
      "Mesleki ve teknik okullar için akredite KA121-VET yıllık hibe talepleri, ev sahibi işletme kalite sözleşmeleri (MoU) ve öğrenci staj değerlendirme araçları üzerine çalışıyorum. Hollanda ve Benelüks sanayi ağına erişim sağlıyorum.",
    servicesIncluded: [
      "Erasmus Planı hedefleriyle yıllık faaliyet uyumu",
      "Öğrenme anlaşmaları (LA) ve kalite standardı kontrolü",
      "Mesleki staj mentorluk ve risk yönetim protokolü",
      "Akreditasyon dönem sonu raporlama danışmanlığı",
    ],
    sampleReviews: [
      {
        id: "rev-hv-1",
        reviewerName: "Kemal Erdoğan",
        institution: "Kocaeli OSB Mesleki ve Teknik Lisesi",
        countryIso2: "TR",
        rating: 5,
        comment:
          "VET akreditasyonumuzun ilk yılında tüm kalite belgelerimizi kusursuz hazırladık. Bir sonraki dönem için tekrar çalışmak istiyoruz.",
        dateLabel: "Aralık 2025",
      },
      {
        id: "rev-hv-2",
        reviewerName: "Ayşe Güler",
        institution: "Gaziantep Teknik Eğitim Vakfı",
        countryIso2: "TR",
        rating: 5,
        comment:
          "İşletme ortaklığı ve öğrenci seçme kriterleri konusunda benzersiz bir tecrübeye sahip.",
        dateLabel: "Ekim 2025",
      },
    ],
    avatarColor: "#DC2626",
    verified: true,
    isDemoData: true,
  },
  {
    id: "mnt-katarzyna-zielinska",
    name: "Katarzyna Zielińska",
    title: "KA210 Küçük Ölçekli Ortaklıklar & Bütçe Analisti",
    countryIso2: "PL",
    city: "Kraków",
    languages: ["Lehçe", "İngilizce"],
    specialties: ["KA210-SCH", "KA210-ADU", "KA210-YOU"],
    focusTags: ["İlk Başvuru", "Lump Sum", "Kültürel Miras", "Kırsal Okullar"],
    satisfactionScore: 4.7,
    reviewCount: 41,
    completedProjectsCount: 49,
    approvalRatePct: 86,
    yearsExperience: 7,
    hourlyFeeEur: 45,
    fullProjectFeeEur: 450,
    responseTimeLabel: "2 saat içinde",
    availability: "available",
    bioTr:
      "Erasmus+ programına ilk kez başvuran okullar ve küçük ölçekli kurumlar için erişilebilir fiyatlı ve anlaşılır mentorluk sunuyorum. Özellikle 30.000 € ve 60.000 € paketli KA210 başvurularında sade, net ve güçlü anlatım dili oluşturuyoruz.",
    servicesIncluded: [
      "İlk başvuru yapan kurumlara özel adım adım yol haritası",
      "30K / 60K bütçe paketi faaliyet uyumu kontrolü",
      "İngilizce başvuru metni dil ve terminoloji düzenlemesi",
      "Ortak beyanı ve teknik eklerin son kontrolü",
    ],
    sampleReviews: [
      {
        id: "rev-kz-1",
        reviewerName: "Emine Koç",
        institution: "Nevşehir Ürgüp Cumhuriyet İlkokulu",
        countryIso2: "TR",
        rating: 4.8,
        comment:
          "İlk projemiz olduğu için çok çekiniyorduk. Katarzyna her adımı sabırla anlattı ve bütçemiz tam istediğimiz gibi onaylandı.",
        dateLabel: "Şubat 2026",
      },
      {
        id: "rev-kz-2",
        reviewerName: "Okan Yılmaz",
        institution: "Trabzon Beşikdüzü Anadolu Lisesi",
        countryIso2: "TR",
        rating: 4.6,
        comment:
          "Uygun fiyatlı olmasına rağmen oldukça detaylı geri bildirim verdi. Kesinlikle tavsiye ederim.",
        dateLabel: "Aralık 2025",
      },
    ],
    avatarColor: "#0D9488",
    verified: true,
    isDemoData: true,
  },
  {
    id: "mnt-tiago-ferreira",
    name: "Tiago Ferreira",
    title: "Sürdürülebilirlik, İklim & Dijital Okuryazarlık Mentörü",
    countryIso2: "PT",
    city: "Lizbon",
    languages: ["Portekizce", "İngilizce", "İspanyolca"],
    specialties: ["KA122-SCH", "KA210-SCH", "KA220-SCH"],
    focusTags: ["Çevre ve İklim", "Yeşil Okul", "eTwinning", "Yapay Zekâ"],
    satisfactionScore: 4.6,
    reviewCount: 27,
    completedProjectsCount: 33,
    approvalRatePct: 84,
    yearsExperience: 6,
    hourlyFeeEur: 55,
    fullProjectFeeEur: 790,
    responseTimeLabel: "5 saat içinde",
    availability: "available",
    bioTr:
      "Okul projelerinde çevre bilinci, karbon ayak izi azaltımı ve sorumlu yapay zekâ kullanımı temalarını Avrupa öncelikleriyle harmanlıyorum. eTwinning geçmişi olan okulların Erasmus+ geçişinde hızlı sonuç almasını sağlıyorum.",
    servicesIncluded: [
      "Yeşil seyahat ve sürdürülebilirlik stratejisi yazımı",
      "eTwinning entegrasyonu ve hibrit yaygınlaştırma planı",
      "Öğretmen ve öğrenci ölçme-değerlendirme anket taslakları",
      "AB Webform öncesi teknik tutarlılık taraması",
    ],
    sampleReviews: [
      {
        id: "rev-tf-1",
        reviewerName: "Derya Aydın",
        institution: "Antalya Muratpaşa Koleji",
        countryIso2: "TR",
        rating: 4.7,
        comment:
          "Yeşil seyahat ve dijital araç entegrasyonu konularında çok güncel örnekler paylaştı.",
        dateLabel: "Ocak 2026",
      },
      {
        id: "rev-tf-2",
        reviewerName: "Burak Özcan",
        institution: "Eskişehir Doğa Bilimleri Okulu",
        countryIso2: "TR",
        rating: 4.5,
        comment:
          "Hızlı yanıt veriyor ve karmaşık öncelikleri anlaşılır cümlelere çeviriyor.",
        dateLabel: "Ekim 2025",
      },
    ],
    avatarColor: "#D97706",
    verified: false,
    isDemoData: true,
  },
  {
    id: "mnt-sari-korhonen",
    name: "Sari Korhonen",
    title: "İskandinav Eğitim Modeli & Öğretmen Gelişimi Mentörü",
    countryIso2: "FI",
    city: "Helsinki",
    languages: ["Fince", "İngilizce", "İsveççe"],
    specialties: ["KA122-SCH", "KA122-ADU", "KA220-SCH"],
    focusTags: ["Öğretmen İyi Oluşu", "Oyun Temelli Öğrenme", "Değerlendirme", "Kapsayıcılık"],
    satisfactionScore: 4.9,
    reviewCount: 31,
    completedProjectsCount: 44,
    approvalRatePct: 93,
    yearsExperience: 11,
    hourlyFeeEur: 90,
    fullProjectFeeEur: 1650,
    responseTimeLabel: "1 gün içinde",
    availability: "limited",
    bioTr:
      "Finlandiya eğitim sistemindeki iş başı gözlem (job shadowing) ve öğretmen iyi oluşu uygulamalarını uluslararası projelere taşıyorum. Etki ölçümü, okul geliştirme planı ve sürdürülebilir müfredat uyarlaması konularında derin uzmanlığa sahibim.",
    servicesIncluded: [
      "Job shadowing ve kurs içerik kalite doğrulaması",
      "Okul gelişim planı ve uzun vadeli etki mimarisi",
      "İskandinav ve Kuzey Avrupa ortaklık ağı değerlendirmesi",
      "Ulusal Ajans değerlendirme kriterlerine göre final okuma",
    ],
    sampleReviews: [
      {
        id: "rev-sk-1",
        reviewerName: "Melis Tunç",
        institution: "Ankara TED Eğitim Koordinatörlüğü",
        countryIso2: "TR",
        rating: 5,
        comment:
          "Öğretmen iyi oluşu ve kapsayıcılık başlıklarımızı çok güçlü bilimsel temele oturttu. Her kuruşuna değdi.",
        dateLabel: "Şubat 2026",
      },
      {
        id: "rev-sk-2",
        reviewerName: "Caner Yavuz",
        institution: "Samsun Atakum İlkokulu",
        countryIso2: "TR",
        rating: 4.9,
        comment:
          "Finlandiya'daki iş başı gözlem hareketliliğimiz için hedef ve çıktı dengesini mükemmel kurdu.",
        dateLabel: "Kasım 2025",
      },
    ],
    avatarColor: "#0284C7",
    verified: true,
    isDemoData: true,
  },
];

const STORAGE_KEY = "erasmovel_assigned_mentors_v1";
const CUSTOM_EVENT = "erasmovel:mentors-changed";
const BROADCAST_CHANNEL_NAME = "erasmovel_mentors_bc_v1";

export function formatFeeEur(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(safeAmount)} €`;
}

function readAllAssignedMentors(): AssignedMentorRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AssignedMentorRecord[]) : [];
  } catch {
    return [];
  }
}

function writeAllAssignedMentors(items: AssignedMentorRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new Event(CUSTOM_EVENT));
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.postMessage({ type: "mentors-updated", at: Date.now() });
      channel.close();
    } catch {
      // ignore BroadcastChannel failures in restricted environments
    }
  }
}

export function assignMentorToScope(
  record: Omit<AssignedMentorRecord, "id" | "assignedAtIso">
): AssignedMentorRecord {
  const all = readAllAssignedMentors();
  const existingIndex = all.findIndex(
    (item) => item.scopeKey === record.scopeKey && item.mentorId === record.mentorId
  );

  const nowIso = new Date().toISOString();

  if (existingIndex >= 0) {
    const existing = all[existingIndex];
    const updated: AssignedMentorRecord = {
      ...existing,
      ...record,
      id: existing.id,
      assignedAtIso: nowIso,
      userRating: record.userRating ?? existing.userRating,
      userReview: record.userReview ?? existing.userReview,
    };
    const next = [...all];
    next[existingIndex] = updated;
    writeAllAssignedMentors(next);
    return updated;
  }

  const created: AssignedMentorRecord = {
    ...record,
    id: `asg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    assignedAtIso: nowIso,
  };
  writeAllAssignedMentors([created, ...all]);
  return created;
}

export function removeMentorFromScope(scopeKey: string, mentorId: string): void {
  const all = readAllAssignedMentors();
  const next = all.filter(
    (item) => !(item.scopeKey === scopeKey && item.mentorId === mentorId)
  );
  writeAllAssignedMentors(next);
}

export function rateAssignedMentor(
  scopeKey: string,
  mentorId: string,
  rating: number,
  review: string
): void {
  const clampedRating = Math.min(5, Math.max(1, Math.round(rating * 10) / 10));
  const all = readAllAssignedMentors();
  let changed = false;
  const next = all.map((item) => {
    if (item.scopeKey === scopeKey && item.mentorId === mentorId) {
      changed = true;
      return {
        ...item,
        userRating: clampedRating,
        userReview: review.trim(),
      };
    }
    return item;
  });
  if (changed) {
    writeAllAssignedMentors(next);
  }
}

export function useAssignedMentors(scopeKey: string): {
  assigned: AssignedMentorRecord[];
  assign: (
    record: Omit<AssignedMentorRecord, "id" | "assignedAtIso">
  ) => AssignedMentorRecord;
  remove: (mentorId: string) => void;
  rate: (mentorId: string, rating: number, review: string) => void;
} {
  const [assigned, setAssigned] = useState<AssignedMentorRecord[]>([]);

  const refresh = useCallback(() => {
    if (!scopeKey) {
      setAssigned([]);
      return;
    }
    const items = readAllAssignedMentors().filter((item) => item.scopeKey === scopeKey);
    setAssigned(items);
  }, [scopeKey]);

  useEffect(() => {
    refresh();

    if (typeof window === "undefined") return;

    const handleCustomEvent = () => refresh();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        refresh();
      }
    };

    window.addEventListener(CUSTOM_EVENT, handleCustomEvent);
    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        channel.onmessage = () => refresh();
      } catch {
        channel = null;
      }
    }

    return () => {
      window.removeEventListener(CUSTOM_EVENT, handleCustomEvent);
      window.removeEventListener("storage", handleStorage);
      if (channel) {
        channel.close();
      }
    };
  }, [refresh]);

  const assign = useCallback(
    (record: Omit<AssignedMentorRecord, "id" | "assignedAtIso">) => {
      return assignMentorToScope(record);
    },
    []
  );

  const remove = useCallback(
    (mentorId: string) => {
      removeMentorFromScope(scopeKey, mentorId);
    },
    [scopeKey]
  );

  const rate = useCallback(
    (mentorId: string, rating: number, review: string) => {
      rateAssignedMentor(scopeKey, mentorId, rating, review);
    },
    [scopeKey]
  );

  return { assigned, assign, remove, rate };
}
