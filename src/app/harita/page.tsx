"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Filter,
  Handshake,
  Info,
  List,
  Map as MapIcon,
  Megaphone,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EuropeVectorMap } from "@/components/map/EuropeVectorMap";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  ActionCode,
  CALL_SOURCES,
  CallYear,
  ERASMUS_COUNTRIES,
  evaluateCountryEligibility,
} from "@/lib/erasmus/rules";
import { getNationalAgencyByCountry } from "@/lib/erasmus/national-agencies";
import { PartnerAnnouncement } from "@/lib/erasmus/demo-data";

function FullMapPageContent() {
  const searchParams = useSearchParams();
  const initialPin = searchParams.get("pin");

  const {
    announcements,
    publishAnnouncement,
    partnershipRequests,
    sendPartnershipRequest,
    profile,
  } = useErasMoveL();

  // Sürümlü ülke uygunluk bağlamı (Eylem türü + Çağrı yılı)
  const [selectedAction, setSelectedAction] = useState<ActionCode>("KA122-SCH");
  const [selectedCallYear, setSelectedCallYear] = useState<CallYear>(2026);

  // Harita ve Liste Filtreleri
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  // Görünüm Modu: Harita + Liste veya Klavye/Ekran Okuyucu erişilebilir Tablo/Liste Görünümü
  const [viewMode, setViewMode] = useState<"split_map" | "accessible_list">(
    "split_map"
  );

  // Seçili Pin ve Seçili Ülke
  const [selectedPinId, setSelectedPinId] = useState<string | null>(
    initialPin || announcements[0]?.id || null
  );
  const [selectedCountryIso2, setSelectedCountryIso2] = useState<string | null>(
    "TR"
  );

  // Ortaklık İsteği ve Yeni Duyuru Durumları
  const [requestNote, setRequestNote] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newAction, setNewAction] = useState<ActionCode>("KA122-SCH");
  const [newType, setNewType] =
    useState<PartnerAnnouncement["announcementType"]>("partner_search");
  const [newTopic, setNewTopic] =
    useState<PartnerAnnouncement["topicTag"]>("Yeşil Dönüşüm & İklim");
  const [newPartnersNeeded, setNewPartnersNeeded] = useState(2);
  const [newDuration, setNewDuration] = useState(12);

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((item) => {
      const countryRec = ERASMUS_COUNTRIES.find(
        (c) => c.iso2 === item.countryIso2
      );
      if (regionFilter !== "all" && countryRec?.regionTr !== regionFilter) {
        return false;
      }
      if (countryFilter !== "all" && item.countryIso2 !== countryFilter) {
        return false;
      }
      if (actionFilter !== "all" && item.actionCode !== actionFilter) {
        return false;
      }
      if (topicFilter !== "all" && item.topicTag !== topicFilter) {
        return false;
      }
      if (statusFilter !== "all" && item.partnerSearchStatus !== statusFilter) {
        return false;
      }
      if (typeFilter !== "all" && item.announcementType !== typeFilter) {
        return false;
      }
      return true;
    });
  }, [
    announcements,
    regionFilter,
    countryFilter,
    actionFilter,
    topicFilter,
    statusFilter,
    typeFilter,
  ]);

  const activeAnnouncement = useMemo(() => {
    return (
      filteredAnnouncements.find((a) => a.id === selectedPinId) ||
      announcements.find((a) => a.id === selectedPinId) ||
      filteredAnnouncements[0] ||
      null
    );
  }, [filteredAnnouncements, announcements, selectedPinId]);

  const activeCountryEligibility = useMemo(() => {
    if (!selectedCountryIso2) return null;
    return evaluateCountryEligibility(
      selectedCountryIso2,
      selectedAction,
      selectedCallYear
    );
  }, [selectedCountryIso2, selectedAction, selectedCallYear]);

  const callSource = CALL_SOURCES[selectedCallYear];

  const handleSelectFromList = (item: PartnerAnnouncement) => {
    setSelectedPinId(item.id);
    setSelectedCountryIso2(item.countryIso2);
  };

  const handleSelectPinFromMap = (pinId: string) => {
    setSelectedPinId(pinId);
    const found = announcements.find((a) => a.id === pinId);
    if (found) {
      setSelectedCountryIso2(found.countryIso2);
    }
  };

  const resetFilters = () => {
    setRegionFilter("all");
    setCountryFilter("all");
    setActionFilter("all");
    setTopicFilter("all");
    setStatusFilter("all");
    setTypeFilter("all");
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) return;
    const created = publishAnnouncement({
      actionCode: newAction,
      callYear: selectedCallYear,
      announcementType: newType,
      topicTag: newTopic,
      title: newTitle,
      summary: newSummary,
      seekingPartnersCount: newPartnersNeeded,
      durationMonths: newDuration,
    });
    setSelectedPinId(created.id);
    setSelectedCountryIso2(created.countryIso2);
    setNewTitle("");
    setNewSummary("");
    setComposerOpen(false);
  };

  const alreadyRequested = activeAnnouncement
    ? partnershipRequests.some((r) => r.announcementId === activeAnnouncement.id)
    : false;

  return (
    <AppShell pageBadge="AVRUPA ORTAK HARİTASI">
      <main className="w-full max-w-[1440px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-md flex flex-col gap-gutter-md">
        {/* Üst Başlık, Demo Veri Bildirimi ve Erişilebilir Görünüm Anahtarı */}
        <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  Avrupa Erasmus+ Ortaklık ve Uygunluk Haritası
                </h1>
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
                  DEMO VERİ SETİ ETİKETLİ
                </span>
              </div>
              <p className="text-body-sm text-light-on-surface-variant">
                Ülke kategorileri sabit bir liste yerine seçtiğiniz{" "}
                <strong className="text-light-on-surface">
                  Eylem Türü ({selectedAction})
                </strong>{" "}
                ve{" "}
                <strong className="text-light-on-surface">
                  Çağrı Yılı ({selectedCallYear})
                </strong>{" "}
                kurallarına göre hesaplanır. İzinsiz konum toplanmaz; kurumunuzun profil şehri ({profile.city}) referans alınır.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                role="group"
                aria-label="Harita veya Erişilebilir Liste Görünümü"
                className="inline-flex rounded-sm border border-light-outline-variant bg-light-surface-container-low p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("split_map")}
                  aria-pressed={viewMode === "split_map"}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm font-label text-label-sm ${
                    viewMode === "split_map"
                      ? "bg-light-primary text-light-on-primary"
                      : "text-light-on-surface"
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Harita + Liste</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("accessible_list")}
                  aria-pressed={viewMode === "accessible_list"}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm font-label text-label-sm ${
                    viewMode === "accessible_list"
                      ? "bg-light-primary text-light-on-primary"
                      : "text-light-on-surface"
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Erişilebilir Tablo Görünümü</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setComposerOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm transition-colors"
              >
                <Megaphone className="w-4 h-4" />
                <span>{composerOpen ? "Formu Kapat" : "Yeni Ortaklık İlanı Yayınla"}</span>
              </button>
            </div>
          </div>

          {/* Sürümlü Çağrı Uygunluk Seçicisi */}
          <div className="pt-2.5 border-t border-light-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-2 text-body-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-label-sm text-light-on-surface uppercase tracking-wider">
                Harita Uygunluk Merceği:
              </span>
              <select
                aria-label="Uygunluk kontrolü için eylem türü"
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value as ActionCode)}
                className="px-2.5 py-1 rounded-sm border border-light-primary bg-light-surface-container-low font-mono text-mono-sm text-light-primary font-bold"
              >
                <option value="KA122-SCH">KA122-SCH (Kısa Dönemli Hareketlilik)</option>
                <option value="KA210-SCH">KA210-SCH (Küçük Ölçekli Ortaklık · Okul)</option>
                <option value="KA220-SCH">KA220-SCH (İş Birliği Ortaklıkları · Okul)</option>
                <option value="KA210-YOU">KA210-YOU (Küçük Ölçekli Ortaklık · Gençlik)</option>
              </select>
              <select
                aria-label="Uygunluk kontrolü için çağrı yılı"
                value={selectedCallYear}
                onChange={(e) =>
                  setSelectedCallYear(Number(e.target.value) as CallYear)
                }
                className="px-2.5 py-1 rounded-sm border border-light-outline-variant bg-light-surface-container-low font-mono text-mono-sm text-light-on-surface"
              >
                <option value={2026}>2026 Çağrısı (Doğrulanmış Rehber)</option>
                <option value={2027}>2027 Ön Hazırlık (Resmî Doğrulama Bekliyor)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-body-sm">
              {callSource.verificationState === "verified" ? (
                <span className="inline-flex items-center gap-1 text-green-800 font-mono text-mono-sm">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Kaynak: {callSource.versionLabel}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-light-secondary font-mono text-mono-sm">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  2027 kuralları resmî rehber yayınlandığında doğrulanmalıdır
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Yeni Ortaklık İlanı Oluşturucu (Açılır Panel) */}
        {composerOpen && (
          <section
            aria-label="Yeni Ortaklık İlanı Oluştur"
            className="bg-light-surface-container-lowest border-2 border-light-primary rounded-sm p-gutter-md flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-md text-light-primary">
                Kurumunuz Adına Haritada Ortaklık İlanı Yayınlayın ({profile.institutionName} · {profile.city})
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                OID: {profile.oid}
              </span>
            </div>
            <form onSubmit={handlePublish} className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Eylem Türü</span>
                <select
                  value={newAction}
                  onChange={(e) => setNewAction(e.target.value as ActionCode)}
                  className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
                >
                  <option value="KA122-SCH">KA122-SCH</option>
                  <option value="KA210-SCH">KA210-SCH</option>
                  <option value="KA220-SCH">KA220-SCH</option>
                  <option value="KA210-YOU">KA210-YOU</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">İlan Türü</span>
                <select
                  value={newType}
                  onChange={(e) =>
                    setNewType(
                      e.target.value as PartnerAnnouncement["announcementType"]
                    )
                  }
                  className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
                >
                  <option value="partner_search">Ortak Arama</option>
                  <option value="hosting_offer">Ev Sahipliği (Hosting) Teklifi</option>
                  <option value="consortium_invite">KA2 Konsorsiyum Daveti</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Öncelikli Konu</span>
                <select
                  value={newTopic}
                  onChange={(e) =>
                    setNewTopic(e.target.value as PartnerAnnouncement["topicTag"])
                  }
                  className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
                >
                  <option value="Yeşil Dönüşüm & İklim">Yeşil Dönüşüm &amp; İklim</option>
                  <option value="Dijital Dönüşüm & YZ">Dijital Dönüşüm &amp; YZ</option>
                  <option value="Kapsayıcılık & Eşitlik">Kapsayıcılık &amp; Eşitlik</option>
                  <option value="STEM & Laboratuvar">STEM &amp; Laboratuvar</option>
                  <option value="Demokratik Katılım">Demokratik Katılım</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Aranan Ortak</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={newPartnersNeeded}
                    onChange={(e) => setNewPartnersNeeded(Number(e.target.value))}
                    className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low font-mono text-mono-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Süre (Ay)</span>
                  <input
                    type="number"
                    min={6}
                    max={36}
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low font-mono text-mono-sm"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 md:col-span-2">
                <span className="font-label text-label-sm">İlan Başlığı</span>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Örn. Yeşil STEM Atölyeleri için 2 Avrupa Okulu Aranıyor"
                  className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                />
              </label>

              <label className="flex flex-col gap-1 md:col-span-2">
                <span className="font-label text-label-sm">Kısa Açıklama &amp; Beklenen Rol</span>
                <input
                  type="text"
                  required
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Hedef yaş grubu, hareketlilik/iş paketi kapsamı ve beklenen ortak uzmanlığı..."
                  className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                />
              </label>

              <div className="md:col-span-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-1.5 rounded-sm border border-light-outline-variant text-label-md font-label"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  Haritada Yayınla
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Kapsamlı Filtre Çubuğu (Ülke/Bölge, Eylem Türü, Konu, Ortak Arama Durumu, İlan Türü) */}
        <section
          aria-label="Harita ve İlan Filtreleri"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-sm sm:p-gutter-md flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface uppercase tracking-wider">
              <Filter className="w-3.5 h-3.5 text-light-primary" />
              <span>İlan Filtreleri ({filteredAnnouncements.length} Kayıt)</span>
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-label text-label-sm text-light-tertiary hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Filtreleri Sıfırla</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
            <select
              aria-label="Bölge filtresi"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
            >
              <option value="all">Tüm Bölgeler</option>
              <option value="Batı Avrupa">Batı Avrupa</option>
              <option value="Güney Avrupa">Güney Avrupa</option>
              <option value="Kuzey Avrupa">Kuzey Avrupa</option>
              <option value="Orta ve Doğu Avrupa">Orta ve Doğu Avrupa</option>
              <option value="Güneydoğu Avrupa & Anadolu">Güneydoğu Avrupa &amp; Anadolu</option>
            </select>

            <select
              aria-label="Ülke filtresi"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
            >
              <option value="all">Tüm Ülkeler</option>
              {ERASMUS_COUNTRIES.filter(
                (c) => c.baseCategory2026 !== "third_country_non_associated_conditional"
              ).map((c) => (
                <option key={c.iso2} value={c.iso2}>
                  {c.nameTr} ({c.iso2})
                </option>
              ))}
            </select>

            <select
              aria-label="Eylem türü filtresi"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
            >
              <option value="all">Tüm Eylem Türleri</option>
              <option value="KA122-SCH">KA122-SCH</option>
              <option value="KA210-SCH">KA210-SCH</option>
              <option value="KA220-SCH">KA220-SCH</option>
              <option value="KA210-YOU">KA210-YOU</option>
            </select>

            <select
              aria-label="Konu filtresi"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
            >
              <option value="all">Tüm Konular</option>
              <option value="Yeşil Dönüşüm & İklim">Yeşil Dönüşüm &amp; İklim</option>
              <option value="Dijital Dönüşüm & YZ">Dijital Dönüşüm &amp; YZ</option>
              <option value="Kapsayıcılık & Eşitlik">Kapsayıcılık &amp; Eşitlik</option>
              <option value="STEM & Laboratuvar">STEM &amp; Laboratuvar</option>
              <option value="Demokratik Katılım">Demokratik Katılım</option>
            </select>

            <select
              aria-label="Ortak arama durumu filtresi"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
            >
              <option value="all">Tüm Arama Durumları</option>
              <option value="open">Açık Ortak Arıyor</option>
              <option value="reviewing">Ön Görüşmede</option>
              <option value="closed">Kapandı</option>
            </select>

            <select
              aria-label="İlan türü filtresi"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
            >
              <option value="all">Tüm İlan Türleri</option>
              <option value="partner_search">Ortak Arama</option>
              <option value="hosting_offer">Ev Sahipliği Teklifi</option>
              <option value="consortium_invite">Konsorsiyum Daveti</option>
            </select>
          </div>
        </section>

        {/* GÖRÜNÜM 1: Harita + Eş Zamanlı Liste & Ayrıntı Paneli */}
        {viewMode === "split_map" ? (
          <section className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-gutter-md items-start">
            {/* Sol: Etkileşimli Avrupa Vektör Haritası ve Ülke Kategori Açıklaması */}
            <div className="flex flex-col gap-gutter-sm">
              <article className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-sm sm:p-gutter-md flex flex-col gap-3">
                <div className="w-full aspect-[820/560] border border-light-outline-variant rounded-sm overflow-hidden">
                  <EuropeVectorMap
                    mode="full"
                    actionCode={selectedAction}
                    callYear={selectedCallYear}
                    announcements={filteredAnnouncements}
                    userCoordinates={profile.coordinates}
                    userCityLabel={profile.city}
                    userCountryIso2={profile.countryIso2}
                    selectedPinId={activeAnnouncement?.id || null}
                    selectedCountryIso2={selectedCountryIso2}
                    onSelectPin={handleSelectPinFromMap}
                    onSelectCountry={(iso2) => setSelectedCountryIso2(iso2)}
                  />
                </div>

                {/* Ülke Kategorisi Ayrımı (AB Üyesi vs İlişkili Üçüncü Ülke vs İlişkili Olmayan / Koşullu) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-body-sm">
                  <div className="p-2 rounded-sm bg-[#F3EDFF] border border-[#9E8CE8] flex flex-col gap-0.5">
                    <span className="font-label text-label-sm text-[#2E006B]">
                      1. AB Üyesi Ülkeler (27 Ülke)
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant">
                      Tüm Erasmus+ eylemlerinde tam başvuru sahibi ve ortak statüsü.
                    </span>
                  </div>
                  <div className="p-2 rounded-sm bg-[#E3F6F8] border border-[#4FB3BF] flex flex-col gap-0.5">
                    <span className="font-label text-label-sm text-[#004D56]">
                      2. Programa İlişkili Üçüncü Ülkeler
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant">
                      Türkiye (TR), Norveç, İzlanda, Lihtenştayn, K. Makedonya, Sırbistan — tam katılımcı.
                    </span>
                  </div>
                  <div className="p-2 rounded-sm bg-[#F4EFEA] border border-[#C9BEB4] flex flex-col gap-0.5">
                    <span className="font-label text-label-sm text-[#6E3900]">
                      3. İlişkili Olmayan Üçüncü Ülkeler
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant">
                      Başvuru sahibi olamaz; yalnızca belirli eylemlerde (örn. KA220 katma değer şartıyla) koşullu uygunluk.
                    </span>
                  </div>
                </div>

                {/* Tıklanan Ülkenin Seçili Eylem/Çağrı Yılı Uygunluk Kartı ve Resmî Ulusal Ajans Bağlantısı */}
                {activeCountryEligibility && (() => {
                  const na = getNationalAgencyByCountry(activeCountryEligibility.country.iso2);
                  return (
                    <div className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-headline text-title-md text-light-on-surface">
                              {activeCountryEligibility.country.nameTr} (
                              {activeCountryEligibility.country.iso2})
                            </span>
                            <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">
                              {activeCountryEligibility.statusLabelTr}
                            </span>
                          </div>
                          <p className="text-body-sm text-light-on-surface-variant">
                            {activeCountryEligibility.explanationTr}
                          </p>
                        </div>
                        {activeCountryEligibility.country.individualSupportTier && (
                          <span className="font-mono text-mono-sm px-2 py-1 rounded-sm bg-light-primary/10 text-light-primary shrink-0">
                            KA1 Ülke Grubu {activeCountryEligibility.country.individualSupportTier}
                          </span>
                        )}
                      </div>
                      {na && (
                        <div className="pt-2 border-t border-light-outline-variant/70 flex flex-wrap items-center justify-between gap-2 text-body-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm bg-light-primary text-light-on-primary">
                              ULUSAL AJANS · {na.agencyCode}
                            </span>
                            <span className="font-medium text-light-on-surface">
                              {na.agencyName}
                            </span>
                          </div>
                          <a
                            href={na.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-label text-label-sm text-light-tertiary hover:underline"
                          >
                            <span>Resmî Ajans Sitesini Aç</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </article>
            </div>

            {/* Sağ: Seçili Pin Özeti + Eş Zamanlı İlan Listesi */}
            <div className="flex flex-col gap-gutter-md">
              {/* Seçili Kurum / İlan Özeti */}
              {activeAnnouncement ? (
                <article className="bg-light-surface-container-lowest border-2 border-light-primary rounded-sm p-gutter-md flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary font-bold">
                        {activeAnnouncement.actionCode}
                      </span>
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface">
                        {activeAnnouncement.oid}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
                      {activeAnnouncement.isDemoData
                        ? "Örnek Demo Verisi"
                        : "Sizin İlanınız"}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-headline text-title-lg text-light-on-surface">
                      {activeAnnouncement.institutionName}
                    </h2>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {activeAnnouncement.city}, {activeAnnouncement.countryIso2} ·{" "}
                      {activeAnnouncement.topicTag}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-primary">
                      {activeAnnouncement.title}
                    </span>
                    <p className="text-body-sm text-light-on-surface">
                      {activeAnnouncement.summary}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px] text-light-on-surface-variant">
                      <span>Süre: {activeAnnouncement.durationMonths} Ay</span>
                      <span>·</span>
                      <span>Aranan Ortak: {activeAnnouncement.seekingPartnersCount}</span>
                      <span>·</span>
                      <span>Hedef: {activeAnnouncement.targetAgeRange}</span>
                    </div>
                  </div>

                  {/* Ortaklık İsteği Akışı */}
                  <div className="flex flex-col gap-2 pt-1 border-t border-light-outline-variant">
                    {!alreadyRequested ? (
                      <>
                        <input
                          type="text"
                          value={requestNote}
                          onChange={(e) => setRequestNote(e.target.value)}
                          placeholder="Kısa ortaklık notunuz (isteğe bağlı)..."
                          aria-label="Ortaklık isteği mesajı"
                          className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              sendPartnershipRequest(activeAnnouncement, requestNote);
                              setRequestNote("");
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm transition-colors"
                          >
                            <Handshake className="w-4 h-4" />
                            <span>Ortaklık İsteği Gönder</span>
                          </button>
                          <Link
                            href={`/ortaklar?id=${activeAnnouncement.id}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm border border-light-primary text-light-primary hover:bg-light-surface-container-low font-label text-label-sm transition-colors"
                          >
                            <span>Kurum Ayrıntı Sayfası</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between gap-2 p-2 rounded-sm bg-green-50 border border-green-700/40 text-green-900 text-body-sm">
                        <span className="font-medium">
                          Ortaklık isteği gönderildi ve mesaj kutusuna eklendi.
                        </span>
                        <Link
                          href="/mesajlar"
                          className="font-label text-label-sm underline shrink-0"
                        >
                          Mesajı Gör
                        </Link>
                      </div>
                    )}
                  </div>
                </article>
              ) : (
                <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-lg text-center flex flex-col gap-2">
                  <span className="font-title text-title-md text-light-on-surface">
                    Seçili filtrelerle eşleşen ilan bulunamadı
                  </span>
                  <p className="text-body-sm text-light-on-surface-variant">
                    Filtreleri sıfırlayarak tüm Avrupa ortaklık ilanlarını görüntüleyebilirsiniz.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mx-auto px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                  >
                    Filtreleri Sıfırla
                  </button>
                </article>
              )}

              {/* Haritayla Eş Zamanlı İlan Listesi */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-md flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                    Eş Zamanlı İlan Listesi
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary">
                    {filteredAnnouncements.length} İlan
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 max-h-[360px] overflow-y-auto pr-1">
                  {filteredAnnouncements.map((item) => {
                    const selected = activeAnnouncement?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectFromList(item)}
                        aria-pressed={selected}
                        className={`text-left p-2.5 rounded-sm border transition-colors flex flex-col gap-1 ${
                          selected
                            ? "bg-light-surface-container border-2 border-light-primary"
                            : "bg-light-surface-container-low/70 border-light-outline-variant hover:bg-light-surface-container"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-label-md text-light-on-surface truncate">
                            {item.institutionName} ({item.countryIso2})
                          </span>
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant shrink-0">
                            {item.actionCode}
                          </span>
                        </div>
                        <span className="text-body-sm text-light-on-surface-variant line-clamp-1">
                          {item.city} · {item.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            </div>
          </section>
        ) : (
          /* GÖRÜNÜM 2: Klavye ve Ekran Okuyucu Dostu Erişilebilir Alternatif Liste / Tablo Görünümü */
          <section
            aria-label="Erişilebilir Ortaklık İlanları Tablosu"
            className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md overflow-x-auto"
          >
            <div className="flex items-center gap-2 pb-3 mb-3 border-b border-light-outline-variant text-body-sm text-light-on-surface-variant">
              <Info className="w-4 h-4 text-light-primary shrink-0" />
              <span>
                Klavye ve ekran okuyucu kullanıcıları için tüm harita verileri ve ülke uygunluk durumları aşağıdaki yapılandırılmış tabloda sunulmaktadır.
              </span>
            </div>

            <table className="w-full text-left border-collapse text-body-sm">
              <thead>
                <tr className="border-b-2 border-light-outline-variant font-label text-label-sm text-light-on-surface-variant uppercase">
                  <th className="py-2 pr-3">Kurum &amp; OID</th>
                  <th className="py-2 px-3">Ülke &amp; {selectedCallYear} Statüsü</th>
                  <th className="py-2 px-3">Eylem &amp; Konu</th>
                  <th className="py-2 px-3">İlan Başlığı</th>
                  <th className="py-2 pl-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredAnnouncements.map((item) => {
                  const elig = evaluateCountryEligibility(
                    item.countryIso2,
                    selectedAction,
                    selectedCallYear
                  );
                  return (
                    <tr key={item.id} className="hover:bg-light-surface-container-low/60">
                      <td className="py-3 pr-3">
                        <div className="font-label text-label-md text-light-on-surface">
                          {item.institutionName}
                        </div>
                        <div className="font-mono text-mono-sm text-light-on-surface-variant">
                          {item.oid} · {item.isDemoData ? "Demo Verisi" : "Kullanıcı İlanı"}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium">
                          {item.city}, {item.countryIso2}
                        </div>
                        <div className="text-[11px] text-light-on-surface-variant">
                          {elig?.statusLabelTr}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-mono text-mono-sm text-light-primary font-bold">
                          {item.actionCode}
                        </span>
                        <div className="text-[11px] text-light-on-surface-variant">
                          {item.topicTag}
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-sm">
                        <div className="font-medium text-light-on-surface">
                          {item.title}
                        </div>
                        <div className="text-light-on-surface-variant">
                          {item.summary}
                        </div>
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <Link
                          href={`/ortaklar?id=${item.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                        >
                          <span>İncele &amp; Başvur</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
      </main>
    </AppShell>
  );
}

export default function FullMapPage() {
  return (
    <Suspense
      fallback={
        <AppShell pageBadge="AVRUPA ORTAK HARİTASI">
          <div className="max-w-[1440px] mx-auto p-gutter-lg text-body-md text-light-on-surface-variant">
            Avrupa ortaklık haritası yükleniyor...
          </div>
        </AppShell>
      }
    >
      <FullMapPageContent />
    </Suspense>
  );
}
