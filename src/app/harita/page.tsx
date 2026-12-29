"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Crosshair,
  Filter,
  Handshake,
  Info,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Megaphone,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EuropeVectorMap } from "@/components/map/EuropeVectorMap";
import { ActionPinIcon } from "@/components/map/ActionPinIcon";
import { getActionCodeColor } from "@/lib/erasmus/action-colors";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import {
  ActionCode,
  CALL_SOURCES,
  CallYear,
  ERASMUS_COUNTRIES,
  evaluateCountryEligibility,
} from "@/lib/erasmus/rules";
import { PartnerAnnouncement } from "@/lib/erasmus/demo-data";
import {
  findNearestKnownLocation,
  getCitiesForCountry,
  getDistrictsForCountryCity,
  healLocationCoordinates,
  LocalSearchSuggestion,
  normalizePlaceKey,
  resolveRealCoordinates,
  searchLocalLocations,
  TR_PROVINCES_SORTED,
} from "@/lib/geo/locations";

function formatLocationDisplay(item: {
  city: string;
  district?: string;
  countryIso2?: string;
}): string {
  const base = item.district ? `${item.district} / ${item.city}` : item.city;
  return item.countryIso2 ? `${base}, ${item.countryIso2}` : base;
}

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

  const mapSectionRef = useRef<HTMLDivElement | null>(null);
  const pickRequestRef = useRef<{
    seq: number;
    controller: AbortController | null;
  }>({ seq: 0, controller: null });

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

  // Görünüm Modu: Harita + Liste veya Erişilebilir Tablo Görünümü
  const [viewMode, setViewMode] = useState<"split_map" | "accessible_list">(
    "split_map"
  );

  // Seçili Pin ve Seçili Ülke
  const [selectedPinId, setSelectedPinId] = useState<string | null>(
    initialPin || null
  );
  const [pinModalOpen, setPinModalOpen] = useState<boolean>(Boolean(initialPin));
  const [mapExpanded, setMapExpanded] = useState<boolean>(false);
  const [selectedCountryIso2, setSelectedCountryIso2] = useState<string | null>(
    "TR"
  );

  useEffect(() => {
    if (!pinModalOpen && !mapExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pinModalOpen) setPinModalOpen(false);
        else if (mapExpanded) setMapExpanded(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pinModalOpen, mapExpanded]);

  // Ortaklık İsteği ve Yeni Kurumsal Duyuru Durumları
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

  // Kurumsal Duyuru Konum Seçimi (Ülke + 81 İl + İlçe + Canlı Arama + Haritadan Tıklama + Hassas Koordinat)
  const initialResolvedProfile = useMemo(
    () =>
      resolveRealCoordinates({
        countryIso2: profile.countryIso2,
        city: profile.city,
        district: profile.district,
        institutionName: profile.institutionName,
        explicitCoordinates: profile.coordinates,
      }),
    [
      profile.countryIso2,
      profile.city,
      profile.district,
      profile.institutionName,
      profile.coordinates,
    ]
  );

  const [annInstitutionName, setAnnInstitutionName] = useState(
    profile.institutionName
  );
  const [annCountryIso2, setAnnCountryIso2] = useState(
    initialResolvedProfile.countryIso2
  );
  const [annCity, setAnnCity] = useState(initialResolvedProfile.city);
  const [annDistrict, setAnnDistrict] = useState(
    initialResolvedProfile.district || ""
  );
  const [annCoordinates, setAnnCoordinates] = useState<[number, number]>(
    initialResolvedProfile.coordinates
  );
  const [hasCustomPinCoords, setHasCustomPinCoords] = useState(false);
  const [syncLocationToProfile, setSyncLocationToProfile] = useState(true);
  const [pickLocationMode, setPickLocationMode] = useState(false);

  // Canlı konum arama durumu
  const [locationQuery, setLocationQuery] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<
    LocalSearchSuggestion[]
  >([]);
  const [locationSearching, setLocationSearching] = useState(false);
  const [geoStatusNote, setGeoStatusNote] = useState<string | null>(null);

  // Profil güncellendiğinde (henüz kullanıcı manuel değiştirmediyse) varsayılan form konumunu senkronla
  useEffect(() => {
    if (!composerOpen) {
      setAnnInstitutionName(profile.institutionName);
      setAnnCountryIso2(initialResolvedProfile.countryIso2);
      setAnnCity(initialResolvedProfile.city);
      setAnnDistrict(initialResolvedProfile.district || "");
      setAnnCoordinates(initialResolvedProfile.coordinates);
      setHasCustomPinCoords(false);
      setPickLocationMode(false);
    }
  }, [composerOpen, profile.institutionName, initialResolvedProfile]);

  const availableDistricts = useMemo(
    () => getDistrictsForCountryCity(annCountryIso2, annCity),
    [annCountryIso2, annCity]
  );
  const availableEuCities = useMemo(
    () => getCitiesForCountry(annCountryIso2),
    [annCountryIso2]
  );

  // İl, ilçe veya kurum adı değiştiğinde (özel harita tıklaması yoksa) gerçek koordinatı otomatik güncelle
  useEffect(() => {
    if (hasCustomPinCoords) return;
    const resolved = resolveRealCoordinates({
      countryIso2: annCountryIso2,
      city: annCity,
      district: annDistrict || undefined,
      institutionName: annInstitutionName,
    });
    setAnnCoordinates(resolved.coordinates);
  }, [
    annCountryIso2,
    annCity,
    annDistrict,
    annInstitutionName,
    hasCustomPinCoords,
  ]);

  // Konum arama otomatik tamamlama (hem anlık yerel hem /api/geocode)
  useEffect(() => {
    const q = locationQuery.trim();
    if (q.length < 2) {
      setLocationSuggestions([]);
      setLocationSearching(false);
      return;
    }

    const instantLocal = searchLocalLocations(q, undefined, 8);
    setLocationSuggestions(instantLocal);

    const ctrl = new AbortController();
    setLocationSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/geocode?q=${encodeURIComponent(q)}&country=${encodeURIComponent(
            annCountryIso2
          )}`,
          { signal: ctrl.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            results?: LocalSearchSuggestion[];
          };
          if (Array.isArray(data.results) && data.results.length > 0) {
            setLocationSuggestions(data.results);
          }
        }
      } catch {
        // Anlık yerel sonuçlar zaten gösteriliyor
      } finally {
        setLocationSearching(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [locationQuery, annCountryIso2]);

  const handleApplySuggestion = (item: LocalSearchSuggestion) => {
    setAnnCountryIso2(item.countryIso2);
    setAnnCity(item.city);
    setAnnDistrict(item.district || "");
    setAnnCoordinates(item.coordinates);
    setHasCustomPinCoords(true);
    setLocationQuery("");
    setLocationSuggestions([]);
    setGeoStatusNote(
      `Konum seçildi: ${item.displayName} (${item.coordinates[1].toFixed(
        4
      )}°K, ${item.coordinates[0].toFixed(4)}°D)`
    );
  };

  const handleMapPickCoordinates = async (coords: [number, number]) => {
    pickRequestRef.current.controller?.abort();
    const seq = ++pickRequestRef.current.seq;
    const ctrl = new AbortController();
    pickRequestRef.current.controller = ctrl;

    setAnnCoordinates(coords);
    setHasCustomPinCoords(true);
    setPickLocationMode(false);

    const nearest = findNearestKnownLocation(coords, annCountryIso2);
    setAnnCountryIso2(nearest.countryIso2);
    setAnnCity(nearest.city);
    setAnnDistrict(nearest.district || "");
    setGeoStatusNote(
      `Haritadan nokta seçildi: ${
        nearest.district ? `${nearest.district} / ` : ""
      }${nearest.city} (${coords[1].toFixed(4)}°K, ${coords[0].toFixed(4)}°D)`
    );

    try {
      const res = await fetch(
        `/api/geocode?lat=${encodeURIComponent(
          coords[1]
        )}&lon=${encodeURIComponent(coords[0])}`,
        { signal: ctrl.signal }
      );
      if (pickRequestRef.current.seq !== seq) return;
      if (res.ok) {
        const data = (await res.json()) as {
          location?: {
            countryIso2: string;
            city: string;
            district?: string;
            displayName: string;
          };
        };
        if (pickRequestRef.current.seq !== seq) return;
        if (data.location) {
          setAnnCountryIso2(data.location.countryIso2);
          setAnnCity(data.location.city);
          setAnnDistrict(data.location.district || "");
          setGeoStatusNote(
            `Haritadan gerçek konum doğrulandı: ${
              data.location.district ? `${data.location.district} / ` : ""
            }${data.location.city} (${coords[1].toFixed(4)}°K, ${coords[0].toFixed(
              4
            )}°D)`
          );
        }
      }
    } catch {
      // Yerel en yakın il/ilçe zaten atandı
    }
  };

  const handleUseDeviceGeolocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatusNote("Tarayıcınız konum servisini desteklemiyor.");
      return;
    }
    setGeoStatusNote("Cihaz konumu alınıyor...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lon = Number(pos.coords.longitude.toFixed(5));
        const lat = Number(pos.coords.latitude.toFixed(5));
        void handleMapPickCoordinates([lon, lat]);
      },
      () => {
        setGeoStatusNote(
          "Konum izni verilmedi veya alınamadı. İl/ilçe seçebilir ya da haritadan doğrudan tıklayabilirsiniz."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Tüm duyuruları görüntülemeden önce gerçek koordinatlarıyla iyileştir
  const healedAnnouncements = useMemo(() => {
    return announcements.map((ann) => {
      const healed = healLocationCoordinates({
        countryIso2: ann.countryIso2,
        city: ann.city,
        district: ann.district,
        institutionName: ann.institutionName,
        coordinates: ann.coordinates,
      });
      return {
        ...ann,
        city: healed.resolvedCity,
        district: ann.district || healed.resolvedDistrict,
        coordinates: healed.coordinates,
      };
    });
  }, [announcements]);

  const filteredAnnouncements = useMemo(() => {
    return healedAnnouncements.filter((item) => {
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
    healedAnnouncements,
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
      healedAnnouncements.find((a) => a.id === selectedPinId) ||
      filteredAnnouncements[0] ||
      null
    );
  }, [filteredAnnouncements, healedAnnouncements, selectedPinId]);

  const callSource = CALL_SOURCES[selectedCallYear];

  const handleSelectPinFromMap = (pinId: string) => {
    setSelectedPinId(pinId);
    const found = healedAnnouncements.find((a) => a.id === pinId);
    if (found) {
      setSelectedCountryIso2(found.countryIso2);
    }
    setPinModalOpen(true);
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
      institutionName: annInstitutionName.trim() || profile.institutionName,
      countryIso2: annCountryIso2,
      city: annCity.trim() || profile.city,
      district: annDistrict.trim() || undefined,
      coordinates: annCoordinates,
      syncToProfile: syncLocationToProfile,
    });
    setSelectedPinId(created.id);
    setSelectedCountryIso2(created.countryIso2);
    setNewTitle("");
    setNewSummary("");
    setPickLocationMode(false);
    setComposerOpen(false);
  };

  const alreadyRequested = activeAnnouncement
    ? partnershipRequests.some((r) => r.announcementId === activeAnnouncement.id)
    : false;

  const pickedPreviewLabel = `${
    annDistrict.trim() ? `${annDistrict.trim()} / ` : ""
  }${annCity.trim() || annCountryIso2}`;

  return (
    <AppShell pageBadge="AVRUPA ORTAK HARİTASI">
      <main className="w-full max-w-[1440px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-md flex flex-col gap-gutter-md">
        {/* Üst Başlık ve Görünüm Anahtarı */}
        <section className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  Avrupa Erasmus+ Ortaklık ve Gerçek Konum Haritası
                </h1>
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
                  81 İL · İLÇE · GERÇEK KOORDİNAT
                </span>
              </div>
              <p className="text-body-sm text-light-on-surface-variant">
                Kurumsal iş birliği duyurularında{" "}
                <strong className="text-light-on-surface">
                  il, ilçe, adres araması veya haritadan doğrudan nokta seçimi
                </strong>{" "}
                ile gerçek coğrafi konum gösterilir. Mevcut kurum konumunuz:{" "}
                <strong className="text-light-primary">
                  {formatLocationDisplay({
                    city: initialResolvedProfile.city,
                    district: initialResolvedProfile.district,
                    countryIso2: initialResolvedProfile.countryIso2,
                  })}
                </strong>
                .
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
                onClick={() => {
                  setComposerOpen((v) => !v);
                  if (composerOpen) setPickLocationMode(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-sm transition-colors"
              >
                <Megaphone className="w-4 h-4" />
                <span>
                  {composerOpen ? "Formu Kapat" : "Yeni Ortaklık İlanı Yayınla"}
                </span>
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
                <option value="KA122-ADU">KA122-ADU (Yetişkin Eğitimi Hareketliliği)</option>
                <option value="KA122-SCH">KA122-SCH (Kısa Dönemli Hareketlilik)</option>
                <option value="KA121-VET">KA121-VET (Akredite Mesleki Eğitim)</option>
                <option value="KA210-ADU">KA210-ADU (Küçük Ölçekli Ortaklık · Yetişkin)</option>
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

        {/* Yeni Kurumsal Ortaklık İlanı Oluşturucu (İl, İlçe, Konum Arama ve Haritadan Seçim Destekli) */}
        {composerOpen && (
          <section
            aria-label="Yeni Ortaklık İlanı Oluştur"
            className="bg-light-surface-container-lowest border-2 border-light-primary rounded-sm p-gutter-md flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
              <div className="flex flex-col">
                <h2 className="font-headline text-title-md text-light-primary">
                  Kurumsal İş Birliği Duyurusu ve Gerçek Harita Konumu Yayınla
                </h2>
                <span className="text-body-sm text-light-on-surface-variant">
                  İl ve ilçe seçebilir, konum aratabilir veya doğrudan aşağıdaki harita üzerinden nokta işaretleyebilirsiniz.
                </span>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                OID: {profile.oid}
              </span>
            </div>

            <form onSubmit={handlePublish} className="flex flex-col gap-4">
              {/* 1. Kutu: Kurum Adı + Ülke + İl + İlçe + Konum Arama + Haritadan Seç */}
              <div className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-primary-container flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface">
                    <MapPin className="w-4 h-4 text-light-primary" />
                    <span>1. Kurum ve Duyuru Konumu (İl / İlçe / Harita Noktası)</span>
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode("split_map");
                        setPickLocationMode((v) => !v);
                        setTimeout(() => {
                          mapSectionRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                        }, 80);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm border transition-colors ${
                        pickLocationMode
                          ? "bg-amber-600 text-white border-amber-700"
                          : "bg-light-surface-container-lowest text-light-primary border-light-primary hover:bg-light-primary hover:text-light-on-primary"
                      }`}
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>
                        {pickLocationMode
                          ? "Haritadan Tıklama Aktif (İptal)"
                          : "Haritadan Konum Seç"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleUseDeviceGeolocation}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:border-light-primary font-label text-label-sm transition-colors"
                    >
                      <LocateFixed className="w-3.5 h-3.5 text-light-secondary" />
                      <span>Mevcut Konumumu Kullan</span>
                    </button>
                  </div>
                </div>

                {/* Hızlı Konum Arama Kutusu */}
                <div className="relative">
                  <div className="relative flex items-center">
                    <Search
                      className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      placeholder="Hızlı konum ara: il, ilçe, mahalle veya Avrupa şehri (örn: Çerkezköy, Tekirdağ, Çorlu, Edirne, Köln)..."
                      aria-label="Konum veya ilçe ara"
                      className="w-full pl-9 pr-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm focus:border-light-primary outline-none"
                    />
                  </div>
                  {(locationSuggestions.length > 0 || locationSearching) && (
                    <div
                      role="listbox"
                      aria-label="Konum önerileri"
                      className="absolute left-0 right-0 mt-1 z-30 bg-light-surface-container-lowest border-2 border-light-primary rounded-sm shadow-xl max-h-56 overflow-y-auto p-1 flex flex-col gap-0.5"
                    >
                      {locationSuggestions.map((sug) => (
                        <button
                          key={sug.id}
                          type="button"
                          onClick={() => handleApplySuggestion(sug)}
                          className="w-full text-left px-2.5 py-1.5 rounded-sm hover:bg-light-surface-container flex items-center justify-between gap-2 text-body-sm"
                        >
                          <span className="truncate font-medium text-light-on-surface">
                            {sug.displayName}
                          </span>
                          <span className="font-mono text-[11px] text-light-primary shrink-0">
                            {sug.coordinates[1].toFixed(3)}°K,{" "}
                            {sug.coordinates[0].toFixed(3)}°D
                          </span>
                        </button>
                      ))}
                      {locationSearching && (
                        <span className="px-2.5 py-1 text-[11px] text-light-on-surface-variant">
                          Ek adres sonuçları aranıyor...
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Kurum Adı</span>
                    <input
                      type="text"
                      required
                      value={annInstitutionName}
                      onChange={(e) => setAnnInstitutionName(e.target.value)}
                      placeholder="Örn. Çerkezköy Halk Eğitimi Merkezi"
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Ülke</span>
                    <select
                      value={annCountryIso2}
                      onChange={(e) => {
                        const nextIso = e.target.value;
                        setAnnCountryIso2(nextIso);
                        const defaultCity =
                          nextIso === "TR"
                            ? "Tekirdağ"
                            : getCitiesForCountry(nextIso)[0]?.name || nextIso;
                        setAnnCity(defaultCity);
                        setAnnDistrict("");
                        setHasCustomPinCoords(false);
                      }}
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                    >
                      {ERASMUS_COUNTRIES.map((c) => (
                        <option key={c.iso2} value={c.iso2}>
                          {c.nameTr} ({c.iso2})
                        </option>
                      ))}
                    </select>
                  </label>

                  {annCountryIso2 === "TR" ? (
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm">İl (81 İl)</span>
                      <select
                        aria-label="Duyuru ili"
                        value={
                          TR_PROVINCES_SORTED.find(
                            (p) =>
                              normalizePlaceKey(p.name) ===
                              normalizePlaceKey(annCity)
                          )?.name || annCity
                        }
                        onChange={(e) => {
                          setAnnCity(e.target.value);
                          setAnnDistrict("");
                          setHasCustomPinCoords(false);
                        }}
                        className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                      >
                        {!TR_PROVINCES_SORTED.some(
                          (p) =>
                            normalizePlaceKey(p.name) ===
                            normalizePlaceKey(annCity)
                        ) &&
                          annCity && <option value={annCity}>{annCity}</option>}
                        {TR_PROVINCES_SORTED.map((prov) => (
                          <option key={prov.plate} value={prov.name}>
                            {prov.name} ({prov.plate})
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm">Şehir</span>
                      <input
                        type="text"
                        required
                        list="ann-eu-cities"
                        value={annCity}
                        onChange={(e) => {
                          setAnnCity(e.target.value);
                          setHasCustomPinCoords(false);
                        }}
                        placeholder="Şehir yazın veya seçin..."
                        className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                      />
                      <datalist id="ann-eu-cities">
                        {availableEuCities.map((c) => (
                          <option key={c.name} value={c.name} />
                        ))}
                      </datalist>
                    </label>
                  )}

                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      İlçe / Alt Bölge
                    </span>
                    {annCountryIso2 === "TR" && availableDistricts.length > 1 ? (
                      <div className="flex gap-1.5">
                        <select
                          aria-label="Duyuru ilçesi"
                          value={
                            availableDistricts.some(
                              (d) =>
                                normalizePlaceKey(d.name) ===
                                normalizePlaceKey(annDistrict)
                            )
                              ? availableDistricts.find(
                                  (d) =>
                                    normalizePlaceKey(d.name) ===
                                    normalizePlaceKey(annDistrict)
                                )!.name
                              : annDistrict
                              ? "__custom__"
                              : ""
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "__custom__") return;
                            setAnnDistrict(val);
                            setHasCustomPinCoords(false);
                          }}
                          className="w-1/2 px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                        >
                          <option value="">İl Merkezi ({annCity})</option>
                          {availableDistricts.map((d) => (
                            <option key={d.name} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                          {annDistrict &&
                            !availableDistricts.some(
                              (d) =>
                                normalizePlaceKey(d.name) ===
                                normalizePlaceKey(annDistrict)
                            ) && (
                              <option value="__custom__">
                                Özel: {annDistrict}
                              </option>
                            )}
                        </select>
                        <input
                          type="text"
                          value={annDistrict}
                          onChange={(e) => {
                            setAnnDistrict(e.target.value);
                            setHasCustomPinCoords(false);
                          }}
                          placeholder="Veya ilçe yazın..."
                          aria-label="Özel ilçe adı"
                          className="w-1/2 px-2 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                        />
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={annDistrict}
                        onChange={(e) => {
                          setAnnDistrict(e.target.value);
                          setHasCustomPinCoords(false);
                        }}
                        placeholder="İlçe / mahalle (isteğe bağlı)"
                        className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                      />
                    )}
                  </div>
                </div>

                {/* Hassas Koordinat Göstergesi & Düzenleme + Profil Senkron Seçeneği */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-light-outline-variant/60 text-body-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] px-2 py-0.5 rounded-sm bg-amber-100 text-amber-950 border border-amber-400">
                      Harita İğnesi: {pickedPreviewLabel} ({annCountryIso2}) ·{" "}
                      {annCoordinates[1].toFixed(4)}°K,{" "}
                      {annCoordinates[0].toFixed(4)}°D
                    </span>
                    <label className="inline-flex items-center gap-1 font-mono text-[11px] text-light-on-surface-variant">
                      <span>Enlem:</span>
                      <input
                        type="number"
                        step="0.0001"
                        min={25}
                        max={72}
                        value={annCoordinates[1]}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            setAnnCoordinates([annCoordinates[0], v]);
                            setHasCustomPinCoords(true);
                          }
                        }}
                        className="w-20 px-1.5 py-0.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1 font-mono text-[11px] text-light-on-surface-variant">
                      <span>Boylam:</span>
                      <input
                        type="number"
                        step="0.0001"
                        min={-30}
                        max={50}
                        value={annCoordinates[0]}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            setAnnCoordinates([v, annCoordinates[1]]);
                            setHasCustomPinCoords(true);
                          }
                        }}
                        className="w-20 px-1.5 py-0.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest"
                      />
                    </label>
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-body-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncLocationToProfile}
                      onChange={(e) => setSyncLocationToProfile(e.target.checked)}
                      className="w-4 h-4 accent-light-primary"
                    />
                    <span>Bu konumu kurum profilime de kaydet</span>
                  </label>
                </div>

                {geoStatusNote && (
                  <div className="text-[12px] text-light-primary font-medium">
                    {geoStatusNote}
                  </div>
                )}
              </div>

              {/* 2. Kutu: Duyuru Detayları */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Eylem Türü</span>
                  <select
                    value={newAction}
                    onChange={(e) => setNewAction(e.target.value as ActionCode)}
                    className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
                  >
                    <option value="KA122-ADU">KA122-ADU</option>
                    <option value="KA122-SCH">KA122-SCH</option>
                    <option value="KA121-VET">KA121-VET</option>
                    <option value="KA210-ADU">KA210-ADU</option>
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
                      setNewTopic(
                        e.target.value as PartnerAnnouncement["topicTag"]
                      )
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
                    placeholder="Örn. Yeşil STEM ve Yetişkin Öğrenimi İçin 2 Avrupa Kurumu Aranıyor"
                    className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                </label>

                <label className="flex flex-col gap-1 md:col-span-2">
                  <span className="font-label text-label-sm">
                    Kısa Açıklama &amp; Beklenen Rol
                  </span>
                  <input
                    type="text"
                    required
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                    placeholder="Hedef kitle, hareketlilik/iş paketi kapsamı ve beklenen ortak uzmanlığı..."
                    className="px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"
                  />
                </label>

                <div className="md:col-span-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPickLocationMode(false);
                      setComposerOpen(false);
                    }}
                    className="px-4 py-1.5 rounded-sm border border-light-outline-variant text-label-md font-label"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    Gerçek Konumda Yayınla ({pickedPreviewLabel})
                  </button>
                </div>
              </div>
            </form>
          </section>
        )}

        {/* Kapsamlı Filtre Çubuğu */}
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
                (c) =>
                  c.baseCategory2026 !==
                  "third_country_non_associated_conditional"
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
              <option value="KA122-ADU">KA122-ADU</option>
              <option value="KA122-SCH">KA122-SCH</option>
              <option value="KA121-VET">KA121-VET</option>
              <option value="KA210-ADU">KA210-ADU</option>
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

        {/* GÖRÜNÜM 1: Sade, Tam Genişlik Avrupa Haritası */}
        {viewMode === "split_map" ? (
          <section ref={mapSectionRef} className="flex flex-col gap-gutter-sm">
            <article className="em-glass-panel rounded-md p-gutter-sm sm:p-gutter-md flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-body-sm text-light-on-surface-variant">
                  Duyuru özetini görmek için haritadaki renkli pinlere tıklayın. ({filteredAnnouncements.length} duyuru)
                </span>
                <button
                  type="button"
                  onClick={() => setMapExpanded(true)}
                  className="em-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-sm"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Haritayı Büyüt</span>
                </button>
              </div>
              <div className="w-full aspect-[820/520] border border-light-outline-variant rounded-sm overflow-hidden">
                <EuropeVectorMap
                  mode="full"
                  actionCode={selectedAction}
                  callYear={selectedCallYear}
                  announcements={filteredAnnouncements}
                  userCoordinates={profile.coordinates}
                  userCityLabel={profile.city}
                  userDistrictLabel={profile.district}
                  userCountryIso2={profile.countryIso2}
                  selectedPinId={pinModalOpen ? activeAnnouncement?.id || null : null}
                  selectedCountryIso2={selectedCountryIso2}
                  onSelectPin={handleSelectPinFromMap}
                  onSelectCountry={(iso2) => setSelectedCountryIso2(iso2)}
                  pickLocationMode={pickLocationMode}
                  pickedCoordinates={composerOpen ? annCoordinates : null}
                  pickedLocationLabel={pickedPreviewLabel}
                  onPickCoordinates={(coords) => {
                    void handleMapPickCoordinates(coords);
                  }}
                  isExpanded={mapExpanded}
                  onToggleExpand={() => setMapExpanded((v) => !v)}
                />
              </div>
            </article>

            {/* Tam Ekran / Büyütülmüş Harita Penceresi */}
            {mapExpanded && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Büyütülmüş Avrupa Duyuru Haritası"
                className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setMapExpanded(false);
                }}
              >
                <div className="w-full h-full max-w-[1440px] max-h-[92vh] bg-white rounded-md border-2 border-light-primary-container shadow-2xl overflow-hidden flex flex-col">
                  <div className="px-4 py-2.5 border-b border-light-outline-variant flex items-center justify-between gap-2 bg-light-surface-container-low">
                    <span className="font-headline text-title-md text-light-on-surface">
                      Avrupa Ortaklık Duyuru Haritası ({filteredAnnouncements.length} duyuru)
                    </span>
                    <button
                      type="button"
                      onClick={() => setMapExpanded(false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-white hover:border-light-primary font-label text-label-sm"
                    >
                      <X className="w-4 h-4" />
                      <span>Kapat</span>
                    </button>
                  </div>
                  <div className="flex-1 min-h-0">
                    <EuropeVectorMap
                      mode="full"
                      actionCode={selectedAction}
                      callYear={selectedCallYear}
                      announcements={filteredAnnouncements}
                      userCoordinates={profile.coordinates}
                      userCityLabel={profile.city}
                      userDistrictLabel={profile.district}
                      userCountryIso2={profile.countryIso2}
                      selectedPinId={pinModalOpen ? activeAnnouncement?.id || null : null}
                      selectedCountryIso2={selectedCountryIso2}
                      onSelectPin={handleSelectPinFromMap}
                      onSelectCountry={(iso2) => setSelectedCountryIso2(iso2)}
                      pickLocationMode={pickLocationMode}
                      pickedCoordinates={composerOpen ? annCoordinates : null}
                      pickedLocationLabel={pickedPreviewLabel}
                      onPickCoordinates={(coords) => {
                        void handleMapPickCoordinates(coords);
                      }}
                      isExpanded={true}
                      onToggleExpand={() => setMapExpanded(false)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Pin Tıklandığında Açılan Duyuru Özeti Ara Paneli */}
            {pinModalOpen && activeAnnouncement && (() => {
              const activeCat = getActionCodeColor(activeAnnouncement.actionCode);
              return (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${activeAnnouncement.institutionName} duyuru özeti`}
                  className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setPinModalOpen(false);
                  }}
                >
                  <article
                    style={{ borderTopWidth: 5, borderTopColor: activeCat.color }}
                    className="w-full max-w-[560px] bg-white rounded-md border border-light-outline-variant shadow-2xl p-gutter-lg flex flex-col gap-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          style={{ backgroundColor: activeCat.color, color: "#FFFFFF" }}
                          className="inline-flex items-center gap-1 font-mono text-mono-sm px-2.5 py-0.5 rounded-sm font-bold"
                        >
                          <ActionPinIcon color="#FFFFFF" size={12} />
                          <span>{activeAnnouncement.actionCode}</span>
                        </span>
                        <span
                          style={{
                            backgroundColor: activeCat.softBg,
                            borderColor: activeCat.border,
                            color: activeCat.text,
                          }}
                          className="font-label text-[11px] font-semibold px-2 py-0.5 rounded-sm border"
                        >
                          {activeCat.shortLabelTr}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPinModalOpen(false)}
                        aria-label="Özeti kapat"
                        className="p-1.5 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <h2 className="font-headline text-title-lg text-light-on-surface">
                        {activeAnnouncement.institutionName}
                      </h2>
                      <span className="text-body-sm text-light-on-surface-variant">
                        {formatLocationDisplay(activeAnnouncement)} · {activeAnnouncement.topicTag}
                      </span>
                    </div>

                    <div className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1.5">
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

                    {!alreadyRequested ? (
                      <div className="flex flex-col gap-2">
                        <input
                          type="text"
                          value={requestNote}
                          onChange={(e) => setRequestNote(e.target.value)}
                          placeholder="Kısa ortaklık notunuz (isteğe bağlı)..."
                          aria-label="Ortaklık isteği mesajı"
                          className="w-full px-3 py-2 rounded-sm border border-light-outline-variant bg-white text-body-sm"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              sendPartnershipRequest(activeAnnouncement, requestNote);
                              setRequestNote("");
                            }}
                            className="em-btn-primary inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm font-label text-label-sm"
                          >
                            <Handshake className="w-4 h-4" />
                            <span>Ortaklık İsteği Gönder</span>
                          </button>
                          <Link
                            href={`/duyurular/${encodeURIComponent(activeAnnouncement.id)}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm border border-light-primary text-light-primary hover:bg-light-primary/5 font-label text-label-sm"
                          >
                            <span>Duyuru Sayfasına Git</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <div className="p-2.5 rounded-sm bg-green-50 border border-green-700/40 text-green-900 text-body-sm">
                          Ortaklık isteği gönderildi ve mesaj kutusuna eklendi.
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <Link
                            href="/mesajlar"
                            className="em-btn-primary text-center px-3 py-2 rounded-sm font-label text-label-sm"
                          >
                            Mesajı Gör
                          </Link>
                          <Link
                            href={`/duyurular/${encodeURIComponent(activeAnnouncement.id)}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm border border-light-primary text-light-primary font-label text-label-sm"
                          >
                            <span>Duyuru Sayfasına Git</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    )}
                  </article>
                </div>
              );
            })()}
          </section>
        ) : (
          /* GÖRÜNÜM 2: Erişilebilir Tablo Görünümü */
          <section
            aria-label="Erişilebilir Ortaklık İlanları Tablosu"
            className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-md overflow-x-auto"
          >
            <div className="flex items-center gap-2 pb-3 mb-3 border-b border-light-outline-variant text-body-sm text-light-on-surface-variant">
              <Info className="w-4 h-4 text-light-primary shrink-0" />
              <span>
                Klavye ve ekran okuyucu kullanıcıları için tüm harita verileri, il/ilçe konumları ve ülke uygunluk durumları aşağıdaki yapılandırılmış tabloda sunulmaktadır.
              </span>
            </div>

            <table className="w-full text-left border-collapse text-body-sm">
              <thead>
                <tr className="border-b-2 border-light-outline-variant font-label text-label-sm text-light-on-surface-variant uppercase">
                  <th className="py-2 pr-3">Kurum &amp; OID</th>
                  <th className="py-2 px-3">Gerçek Konum &amp; {selectedCallYear} Statüsü</th>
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
                    <tr
                      key={item.id}
                      className="hover:bg-light-surface-container-low/60"
                    >
                      <td className="py-3 pr-3">
                        <div className="font-label text-label-md text-light-on-surface">
                          {item.institutionName}
                        </div>
                        <div className="font-mono text-mono-sm text-light-on-surface-variant">
                          {item.oid} ·{" "}
                          {item.isDemoData ? "Demo Verisi" : "Kullanıcı İlanı"}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium">
                          {formatLocationDisplay(item)}
                        </div>
                        <div className="font-mono text-[11px] text-light-primary">
                          {item.coordinates[1].toFixed(4)}°K,{" "}
                          {item.coordinates[0].toFixed(4)}°D
                        </div>
                        <div className="text-[11px] text-light-on-surface-variant">
                          {elig?.statusLabelTr}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {(() => {
                          const cat = getActionCodeColor(item.actionCode);
                          return (
                            <span
                              style={{
                                backgroundColor: cat.softBg,
                                borderColor: cat.border,
                                color: cat.text,
                              }}
                              className="inline-flex items-center gap-1 font-mono text-mono-sm font-bold px-2 py-0.5 rounded-sm border"
                            >
                              <ActionPinIcon color={cat.color} size={12} />
                              <span>{item.actionCode}</span>
                            </span>
                          );
                        })()}
                        <div className="text-[11px] text-light-on-surface-variant mt-1">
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
