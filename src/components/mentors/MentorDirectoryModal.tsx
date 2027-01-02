"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Globe2,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { ACTION_CODE_COLOR_LIST, getActionCodeColor } from "@/lib/erasmus/action-colors";
import type { ActionCode } from "@/lib/erasmus/rules";
import {
  type AssignedMentorRecord,
  type MentorEngagementType,
  type MentorProfile,
  MENTOR_DIRECTORY,
  formatFeeEur,
  useAssignedMentors,
} from "@/lib/mentors/mentor-data";

export interface MentorDirectoryModalProps {
  open: boolean;
  onClose: () => void;
  scopeKey: string;
  scopeTitle: string;
  scopeKind: "project" | "group";
  defaultActionCode?: ActionCode;
  onAssigned?: (record: AssignedMentorRecord) => void;
}

type SortOption = "score" | "approval" | "fee";

const COUNTRY_NAME_TR: Record<string, string> = {
  TR: "Türkiye",
  DE: "Almanya",
  IT: "İtalya",
  ES: "İspanya",
  NL: "Hollanda",
  PL: "Polonya",
  PT: "Portekiz",
  FI: "Finlandiya",
};

const AVAILABILITY_META: Record<
  MentorProfile["availability"],
  { label: string; dotClass: string; badgeClass: string }
> = {
  available: {
    label: "Müsait",
    dotClass: "bg-emerald-500",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  limited: {
    label: "Sınırlı",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  booked: {
    label: "Dolu",
    dotClass: "bg-rose-500",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Dr\.|Prof\.)\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getCountryLabel(iso2: string): string {
  return COUNTRY_NAME_TR[iso2] ?? iso2;
}

export function MentorDirectoryModal({
  open,
  onClose,
  scopeKey,
  scopeTitle,
  scopeKind,
  defaultActionCode,
  onAssigned,
}: MentorDirectoryModalProps) {
  const titleId = useId();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<"ALL" | ActionCode>(
    defaultActionCode ?? "ALL"
  );
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("score");

  const [selectedMentorId, setSelectedMentorId] = useState<string>(
    MENTOR_DIRECTORY[0]?.id ?? ""
  );
  const [engagementType, setEngagementType] = useState<MentorEngagementType>("package");
  const [scopeNote, setScopeNote] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [ratingMentorId, setRatingMentorId] = useState<string | null>(null);
  const [draftRating, setDraftRating] = useState<number>(5);
  const [draftReview, setDraftReview] = useState<string>("");

  const { assigned, assign, remove, rate } = useAssignedMentors(scopeKey);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setActionFilter(defaultActionCode ?? "ALL");
      setToastMessage(null);
      setRatingMentorId(null);
    }
  }, [open, defaultActionCode]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const filteredMentors = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    const list = MENTOR_DIRECTORY.filter((mentor) => {
      if (onlyAvailable && mentor.availability !== "available") return false;
      if (actionFilter !== "ALL" && !mentor.specialties.includes(actionFilter)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        mentor.name,
        mentor.title,
        mentor.city,
        getCountryLabel(mentor.countryIso2),
        mentor.countryIso2,
        ...mentor.specialties,
        ...mentor.focusTags,
        ...mentor.languages,
      ]
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === "approval") {
        if (b.approvalRatePct !== a.approvalRatePct) {
          return b.approvalRatePct - a.approvalRatePct;
        }
        return b.satisfactionScore - a.satisfactionScore;
      }
      if (sortBy === "fee") {
        if (a.hourlyFeeEur !== b.hourlyFeeEur) {
          return a.hourlyFeeEur - b.hourlyFeeEur;
        }
        return a.fullProjectFeeEur - b.fullProjectFeeEur;
      }
      if (b.satisfactionScore !== a.satisfactionScore) {
        return b.satisfactionScore - a.satisfactionScore;
      }
      return b.reviewCount - a.reviewCount;
    });
  }, [searchQuery, actionFilter, onlyAvailable, sortBy]);

  const selectedMentor = useMemo(() => {
    const found = filteredMentors.find((m) => m.id === selectedMentorId);
    return found ?? filteredMentors[0] ?? MENTOR_DIRECTORY[0];
  }, [filteredMentors, selectedMentorId]);

  const selectedAssignment = useMemo(() => {
    return assigned.find((item) => item.mentorId === selectedMentor.id) ?? null;
  }, [assigned, selectedMentor.id]);

  useEffect(() => {
    if (selectedAssignment) {
      setEngagementType(selectedAssignment.engagementType);
      setScopeNote(selectedAssignment.scopeNote);
    } else {
      setEngagementType("package");
      setScopeNote("");
    }
  }, [selectedMentor.id, selectedAssignment]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  if (!open || !mounted) return null;

  const isGroup = scopeKind === "group";
  const ctaAssignLabel = isGroup ? "Mentörü Gruba Dahil Et" : "Mentörü Projeye Dahil Et";
  const alreadyAssignedLabel = isGroup ? "Gruba Dahil ✓" : "Projeye Dahil ✓";

  const handleGoToPayment = () => {
    const agreedFeeEur =
      engagementType === "hourly"
        ? selectedMentor.hourlyFeeEur
        : selectedMentor.fullProjectFeeEur;
    const returnTo =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : scopeKind === "group"
        ? `/gruplar/${encodeURIComponent(scopeKey.replace(/^group:/, ""))}`
        : "/gelistirme?mode=manual";
    const qs = new URLSearchParams({
      mentorId: selectedMentor.id,
      scopeKey,
      scopeTitle,
      scopeKind,
      type: engagementType,
      fee: String(agreedFeeEur),
      note: scopeNote.trim(),
      returnTo,
    });
    onClose();
    router.push(`/odeme?${qs.toString()}`);
  };

  const handleAssign = () => {
    if (selectedMentor.availability === "booked" && !selectedAssignment) return;
    const agreedFeeEur =
      engagementType === "hourly"
        ? selectedMentor.hourlyFeeEur
        : selectedMentor.fullProjectFeeEur;
    const saved = assign({
      scopeKey,
      mentorId: selectedMentor.id,
      mentorName: selectedMentor.name,
      mentorTitle: selectedMentor.title,
      mentorCountryIso2: selectedMentor.countryIso2,
      engagementType,
      agreedFeeEur,
      scopeNote: scopeNote.trim(),
      status: "active",
    });
    setToastMessage(
      selectedAssignment
        ? `${selectedMentor.name} için hizmet paketi güncellendi.`
        : `${selectedMentor.name} başarıyla ${isGroup ? "gruba" : "projeye"} dahil edildi.`
    );
    onAssigned?.(saved);
  };

  const handleOpenRating = (record: AssignedMentorRecord) => {
    setRatingMentorId(record.mentorId);
    setDraftRating(record.userRating ?? 5);
    setDraftReview(record.userReview ?? "");
  };

  const handleSaveRating = (mentorId: string, mentorName: string) => {
    rate(mentorId, draftRating, draftReview);
    setRatingMentorId(null);
    setToastMessage(`${mentorName} değerlendirmeniz kaydedildi.`);
  };

  const availabilityMeta = AVAILABILITY_META[selectedMentor.availability];

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/55 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="relative flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id={titleId}
                className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
              >
                {isGroup ? "Gruba Mentör Dahil Et" : "Projeye Mentör Dahil Et"}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                <Sparkles className="h-3 w-3" />
                Örnek Mentör Dizini · Ücretler ve puanlar bilgilendirme amaçlıdır
              </span>
            </div>
            <p className="mt-1 truncate text-xs text-slate-600 sm:text-sm">
              Kapsam:{" "}
              <span className="font-semibold text-slate-800">
                {scopeTitle || (isGroup ? "Çalışma Grubu" : "Erasmus+ Projesi")}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Mentör dizinini kapat"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Toast banner */}
        {toastMessage && (
          <div className="shrink-0 border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-medium text-emerald-800">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {toastMessage}
            </span>
          </div>
        )}

        {/* Assigned Mentors Strip */}
        {assigned.length > 0 && (
          <section className="shrink-0 border-b border-blue-100 bg-blue-50/70 px-5 py-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-blue-900">
              <UserCheck className="h-3.5 w-3.5" />
              Bu {isGroup ? "Gruba" : "Projeye"} Dahil Edilen Mentörler ({assigned.length})
            </div>
            <div className="space-y-2">
              {assigned.map((item) => {
                const profile = MENTOR_DIRECTORY.find((m) => m.id === item.mentorId);
                const isRatingOpen = ratingMentorId === item.mentorId;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-blue-200/80 bg-white px-3.5 py-2.5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedMentorId(item.mentorId)}
                          className="truncate text-sm font-semibold text-slate-900 hover:text-blue-700"
                        >
                          {item.mentorName}
                        </button>
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Aktif
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {item.engagementType === "hourly" ? "Saatlik" : "Tam Proje Paketi"} ·{" "}
                          {formatFeeEur(item.agreedFeeEur)}
                          {item.engagementType === "hourly" ? "/saat" : "/proje"}
                        </span>
                        {(item.userRating || profile?.satisfactionScore) && (
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {item.userRating
                              ? `${item.userRating.toFixed(1)} (Sizin puanınız)`
                              : profile?.satisfactionScore.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            isRatingOpen ? setRatingMentorId(null) : handleOpenRating(item)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                        >
                          <Star className="h-3 w-3" />
                          {item.userRating ? "Puanı Güncelle" : "Puan Ver & Değerlendir"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            remove(item.mentorId);
                            setToastMessage(`${item.mentorName} listeden çıkarıldı.`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Çıkar
                        </button>
                      </div>
                    </div>

                    {isRatingOpen && (
                      <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-slate-700">
                            Memnuniyet Puanınız:
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((starValue) => (
                              <button
                                key={starValue}
                                type="button"
                                onClick={() => setDraftRating(starValue)}
                                aria-label={`${starValue} yıldız`}
                                className="rounded p-0.5 transition hover:scale-110"
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    starValue <= draftRating
                                      ? "fill-amber-400 text-amber-400"
                                      : "text-slate-300"
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                          <span className="text-xs font-semibold text-slate-700">
                            {draftRating}/5
                          </span>
                        </div>
                        <textarea
                          value={draftReview}
                          onChange={(e) => setDraftReview(e.target.value)}
                          rows={2}
                          placeholder="Mentörün geri dönüş hızı, uzmanlığı ve proje katkısı hakkında kısa yorumunuz..."
                          className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                        <div className="mt-2 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setRatingMentorId(null)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                          >
                            Vazgeç
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveRating(item.mentorId, item.mentorName)}
                            className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            Değerlendirmeyi Kaydet
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter Bar */}
        <section className="shrink-0 space-y-2.5 border-b border-slate-200 bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="İsim, uzmanlık, ülke veya eylem kodu ara..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Sadece Müsait
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Mentörleri sırala"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="score">Sırala: En Yüksek Puan</option>
              <option value="approval">Sırala: En Çok Onaylanan</option>
              <option value="fee">Sırala: En Uygun Ücret</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActionFilter("ALL")}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                actionFilter === "ALL"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              Tümü ({MENTOR_DIRECTORY.length})
            </button>
            {ACTION_CODE_COLOR_LIST.map((item) => {
              const active = actionFilter === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setActionFilter(item.code)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {item.code}
                </button>
              );
            })}
          </div>
        </section>

        {/* Main 2-Pane Marketplace Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left Pane: Mentor List */}
          <aside className="flex min-h-0 flex-col overflow-y-auto border-b border-slate-200 bg-slate-50/70 p-3 lg:col-span-5 lg:border-b-0 lg:border-r">
            {filteredMentors.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  Arama kriterlerine uygun mentör bulunamadı.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActionFilter("ALL");
                    setOnlyAvailable(false);
                  }}
                  className="mt-3 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Filtreleri Temizle
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredMentors.map((mentor) => {
                  const isSelected = mentor.id === selectedMentor.id;
                  const isAssignedHere = assigned.some((a) => a.mentorId === mentor.id);
                  const avail = AVAILABILITY_META[mentor.availability];
                  return (
                    <button
                      key={mentor.id}
                      type="button"
                      onClick={() => setSelectedMentorId(mentor.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition ${
                        isSelected
                          ? "border-blue-500 bg-white shadow-md ring-2 ring-blue-500/15"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm"
                          style={{ backgroundColor: mentor.avatarColor }}
                        >
                          {getInitials(mentor.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate text-sm font-bold text-slate-900">
                                {mentor.name}
                              </span>
                              {mentor.verified && (
                                <ShieldCheck
                                  className="h-4 w-4 shrink-0 text-blue-600"
                                  aria-label="Doğrulanmış Mentör"
                                />
                              )}
                            </div>
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${avail.badgeClass}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${avail.dotClass}`} />
                              {avail.label}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {mentor.city}, {getCountryLabel(mentor.countryIso2)} ·{" "}
                            {mentor.yearsExperience} yıl deneyim
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {mentor.satisfactionScore.toFixed(1)}
                              <span className="font-normal text-slate-400">
                                ({mentor.reviewCount})
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              %{mentor.approvalRatePct} Kabul
                            </span>
                            {isAssignedHere && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">
                                <Check className="h-3 w-3" />
                                Dahil
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1">
                            {mentor.specialties.map((code) => {
                              const style = getActionCodeColor(code);
                              return (
                                <span
                                  key={code}
                                  className="rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: style.softBg,
                                    borderColor: style.border,
                                    color: style.text,
                                  }}
                                >
                                  {code}
                                </span>
                              );
                            })}
                          </div>

                          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px]">
                            <span className="text-slate-600">
                              Saatlik:{" "}
                              <strong className="text-slate-900">
                                {formatFeeEur(mentor.hourlyFeeEur)}
                              </strong>
                            </span>
                            <span className="text-slate-600">
                              Paket:{" "}
                              <strong className="text-blue-700">
                                {formatFeeEur(mentor.fullProjectFeeEur)}
                              </strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Pane: Selected Mentor Details & Booking */}
          <main className="flex min-h-0 flex-col overflow-y-auto bg-white p-5 lg:col-span-7">
            {/* Profile Hero */}
            <div className="flex flex-wrap items-start gap-4 border-b border-slate-200 pb-4">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-xl font-bold text-white shadow-md"
                style={{ backgroundColor: selectedMentor.avatarColor }}
              >
                {getInitials(selectedMentor.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">
                    {selectedMentor.name}
                  </h3>
                  {selectedMentor.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Doğrulanmış Uzman
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${availabilityMeta.badgeClass}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${availabilityMeta.dotClass}`}
                    />
                    {availabilityMeta.label}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{selectedMentor.title}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Globe2 className="h-3.5 w-3.5 text-slate-400" />
                    {selectedMentor.city}, {getCountryLabel(selectedMentor.countryIso2)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    Ort. yanıt: {selectedMentor.responseTimeLabel}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-slate-400" />
                    {selectedMentor.yearsExperience} yıl deneyim
                  </span>
                </div>
              </div>
            </div>

            {/* Key Stats */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="flex items-center justify-center gap-1 text-lg font-bold text-slate-900">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {selectedMentor.satisfactionScore.toFixed(1)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {selectedMentor.reviewCount} değerlendirme
                </div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-center">
                <div className="text-lg font-bold text-emerald-700">
                  %{selectedMentor.approvalRatePct}
                </div>
                <div className="text-[11px] text-emerald-800">Onay Oranı</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="text-lg font-bold text-slate-900">
                  {selectedMentor.completedProjectsCount}
                </div>
                <div className="text-[11px] text-slate-500">Tamamlanan Proje</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="truncate text-sm font-bold text-slate-900">
                  {selectedMentor.languages.slice(0, 2).join(", ")}
                </div>
                <div className="text-[11px] text-slate-500">
                  {selectedMentor.languages.length > 2
                    ? `+${selectedMentor.languages.length - 2} dil daha`
                    : "Çalışma Dilleri"}
                </div>
              </div>
            </div>

            {/* Bio & Focus Tags */}
            <div className="mt-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Hakkında
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {selectedMentor.bioTr}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {selectedMentor.focusTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Included Deliverables */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Hizmet Kapsamı & Teslimatlar
              </h4>
              <ul className="mt-2 space-y-1.5">
                {selectedMentor.servicesIncluded.map((service) => (
                  <li
                    key={service}
                    className="flex items-start gap-2 text-xs text-slate-700 sm:text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{service}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Pricing & Engagement Selection */}
            <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-blue-900">
                Ücret & Hizmet Seçimi
              </h4>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer flex-col rounded-xl border p-3.5 transition ${
                    engagementType === "hourly"
                      ? "border-blue-600 bg-white shadow-sm ring-2 ring-blue-500/20"
                      : "border-slate-200 bg-white/80 hover:border-blue-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Saatlik Danışmanlık
                    </span>
                    <input
                      type="radio"
                      name="mentor-engagement-type"
                      checked={engagementType === "hourly"}
                      onChange={() => setEngagementType("hourly")}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-slate-900">
                    {formatFeeEur(selectedMentor.hourlyFeeEur)}
                    <span className="text-xs font-medium text-slate-500">/saat</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Esnek online görüşme, bölüm kontrolü ve soru-cevap için ideal.
                  </p>
                </label>

                <label
                  className={`flex cursor-pointer flex-col rounded-xl border p-3.5 transition ${
                    engagementType === "package"
                      ? "border-blue-600 bg-white shadow-sm ring-2 ring-blue-500/20"
                      : "border-slate-200 bg-white/80 hover:border-blue-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Tam Proje Paketi
                    </span>
                    <input
                      type="radio"
                      name="mentor-engagement-type"
                      checked={engagementType === "package"}
                      onChange={() => setEngagementType("package")}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-blue-700">
                    {formatFeeEur(selectedMentor.fullProjectFeeEur)}
                    <span className="text-xs font-medium text-slate-500">/proje</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Başvurudan son okuma ve ön puanlamaya kadar uçtan uca mentörlük.
                  </p>
                </label>
              </div>

              <div className="mt-3">
                <label
                  htmlFor="mentor-scope-note"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Kapsam Notu (İsteğe bağlı)
                </label>
                <textarea
                  id="mentor-scope-note"
                  rows={2}
                  value={scopeNote}
                  onChange={(e) => setScopeNote(e.target.value)}
                  placeholder="Hangi aşamalarda destek istiyorsunuz? (Örn: Bütçe kontrolü, iş paketleri, yaygınlaştırma planı...)"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {selectedAssignment ? (
                  <>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      {alreadyAssignedLabel}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          remove(selectedMentor.id);
                          setToastMessage(`${selectedMentor.name} listeden çıkarıldı.`);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Çıkar
                      </button>
                      <button
                        type="button"
                        onClick={handleAssign}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-300 bg-white px-3.5 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
                      >
                        <Check className="h-4 w-4" />
                        Paketi Güncelle
                      </button>
                      <button
                        type="button"
                        onClick={handleGoToPayment}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                      >
                        <CreditCard className="h-4 w-4" />
                        Ödeme Yap
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="text-xs text-slate-600">
                      Seçilen ücret:{" "}
                      <strong className="text-slate-900">
                        {formatFeeEur(
                          engagementType === "hourly"
                            ? selectedMentor.hourlyFeeEur
                            : selectedMentor.fullProjectFeeEur
                        )}
                        {engagementType === "hourly" ? "/saat" : "/proje"}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleGoToPayment}
                      disabled={selectedMentor.availability === "booked"}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold shadow-sm transition ${
                        selectedMentor.availability === "booked"
                          ? "cursor-not-allowed bg-slate-200 text-slate-500"
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      <CreditCard className="h-4 w-4" />
                      {selectedMentor.availability === "booked"
                        ? "Şu An Dolu"
                        : `Ödeme Yap ve ${ctaAssignLabel.replace(/^Mentörü /, "")}`}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Reviews */}
            <div className="mt-5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <MessageSquare className="h-3.5 w-3.5" />
                Değerlendirmeler
              </div>
              <div className="mt-2.5 space-y-2.5">
                {selectedAssignment?.userRating && (
                  <article className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-slate-900">
                          Sizin Değerlendirmeniz
                        </span>
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Yeni
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {selectedAssignment.userRating.toFixed(1)}
                      </span>
                    </div>
                    {selectedAssignment.userReview && (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {selectedAssignment.userReview}
                      </p>
                    )}
                  </article>
                )}

                {selectedMentor.sampleReviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900">
                          {review.reviewerName}
                        </span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-xs text-slate-500">
                          {review.institution} ({review.countryIso2})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {review.rating.toFixed(1)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {review.dateLabel}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {review.comment}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>,
    document.body
  );
}
