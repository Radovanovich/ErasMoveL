"use client";

import React, { useMemo, useRef, useState } from "react";
import { geoAzimuthalEqualArea, geoPath } from "d3-geo";
import * as topojson from "topojson-client";
import worldTopology from "world-atlas/countries-50m.json";
import { Crosshair, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import {
  ActionCode,
  CallYear,
  CountryEligibilityCategory,
  ERASMUS_COUNTRIES,
  evaluateCountryEligibility,
} from "@/lib/erasmus/rules";
import { PartnerAnnouncement } from "@/lib/erasmus/demo-data";
import {
  ACTION_CODE_COLOR_LIST,
  getActionCodeColor,
} from "@/lib/erasmus/action-colors";
import { ActionPinIcon } from "@/components/map/ActionPinIcon";
import { healLocationCoordinates } from "@/lib/geo/locations";

interface GeoFeature {
  type: "Feature";
  id?: string;
  properties?: { name?: string };
  geometry: unknown;
}

interface EuropeVectorMapProps {
  mode: "mini" | "full";
  actionCode: ActionCode;
  callYear: CallYear;
  announcements: PartnerAnnouncement[];
  userCoordinates: [number, number]; // [lon, lat]
  userCityLabel: string;
  userDistrictLabel?: string;
  userCountryIso2: string;
  selectedPinId?: string | null;
  selectedCountryIso2?: string | null;
  onSelectPin?: (pinId: string) => void;
  onSelectCountry?: (countryIso2: string) => void;
  showConnectionArcs?: boolean;
  pickLocationMode?: boolean;
  pickedCoordinates?: [number, number] | null;
  pickedLocationLabel?: string;
  onPickCoordinates?: (coordinates: [number, number]) => void;
  activeActionFilter?: string;
  onToggleActionFilter?: (actionCode: string) => void;
  legendAnnouncements?: PartnerAnnouncement[];
}

const VIEW_W = 820;
const VIEW_H = 560;

// Avrupa + Türkiye + İzlanda + İskandinavya + İber yarımadasını net kapsayan projeksiyon
const BASE_PROJECTION = geoAzimuthalEqualArea()
  .rotate([-15, -52, 0])
  .scale(920)
  .translate([VIEW_W * 0.48, VIEW_H * 0.53]);

const PATH_GENERATOR = geoPath().projection(BASE_PROJECTION);

// Haritada bağlamsal komşu ülkeleri çizmek için ek sayısal ülke kodları (Kuzey Afrika vb. arka plan silüeti)
const CONTEXT_LAND_NUMERIC_IDS = new Set([
  "012", // Cezayir
  "504", // Fas
  "788", // Tunus
  "112", // Belarus
  "643", // Rusya
  "051", // Ermenistan
  "031", // Azerbaycan
]);

function getCategoryColors(
  cat: CountryEligibilityCategory | "context_other",
  isSelected: boolean
) {
  if (cat === "eu_member_state") {
    return {
      fill: isSelected ? "#DDD1FF" : "#F3EDFF",
      stroke: isSelected ? "#5B3DF5" : "#9E8CE8",
      strokeWidth: isSelected ? 1.8 : 0.9,
    };
  }
  if (cat === "third_country_associated") {
    return {
      fill: isSelected ? "#C7EBF0" : "#E3F6F8",
      stroke: isSelected ? "#00838F" : "#4FB3BF",
      strokeWidth: isSelected ? 1.8 : 1.0,
    };
  }
  if (cat === "third_country_non_associated_conditional") {
    return {
      fill: isSelected ? "#FCE5D2" : "#F4EFEA",
      stroke: isSelected ? "#C25E00" : "#C9BEB4",
      strokeWidth: isSelected ? 1.6 : 0.85,
    };
  }
  return {
    fill: "#ECECF2",
    stroke: "#D4D4DF",
    strokeWidth: 0.6,
  };
}

export function EuropeVectorMap({
  mode,
  actionCode,
  callYear,
  announcements,
  userCoordinates,
  userCityLabel,
  userDistrictLabel,
  userCountryIso2,
  selectedPinId,
  selectedCountryIso2,
  onSelectPin,
  onSelectCountry,
  showConnectionArcs = true,
  pickLocationMode = false,
  pickedCoordinates = null,
  pickedLocationLabel,
  onPickCoordinates,
  activeActionFilter = "all",
  onToggleActionFilter,
  legendAnnouncements,
}: EuropeVectorMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    movedPx: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    movedPx: 0,
  });

  // TopoJSON ülke geometrilerini tek seferde çöz
  const renderedCountries = useMemo(() => {
    const topo = worldTopology as unknown as Parameters<typeof topojson.feature>[0];
    const objects = (
      worldTopology as unknown as {
        objects: { countries: Parameters<typeof topojson.feature>[1] };
      }
    ).objects;
    const collection = topojson.feature(topo, objects.countries) as unknown as {
      features: GeoFeature[];
    };

    const erasmusByNumeric = new Map(
      ERASMUS_COUNTRIES.map((c) => [c.numericId, c])
    );

    return collection.features
      .filter((f) => {
        const id = f.id ? String(f.id).padStart(3, "0") : "";
        return erasmusByNumeric.has(id) || CONTEXT_LAND_NUMERIC_IDS.has(id);
      })
      .map((f) => {
        const id = f.id ? String(f.id).padStart(3, "0") : "";
        const record = erasmusByNumeric.get(id) || null;
        const d =
          PATH_GENERATOR(f as unknown as Parameters<typeof PATH_GENERATOR>[0]) ||
          "";
        return {
          numericId: id,
          record,
          d,
        };
      })
      .filter((item) => item.d.length > 0);
  }, []);

  const effectiveUserLocation = useMemo(() => {
    return healLocationCoordinates({
      countryIso2: userCountryIso2,
      city: userCityLabel,
      district: userDistrictLabel,
      coordinates: userCoordinates,
    });
  }, [userCountryIso2, userCityLabel, userDistrictLabel, userCoordinates]);

  const projectedUser = useMemo(() => {
    const pt = BASE_PROJECTION(effectiveUserLocation.coordinates);
    return pt ? { x: pt[0], y: pt[1] } : { x: 640, y: 420 };
  }, [effectiveUserLocation]);

  const projectedPicked = useMemo(() => {
    if (!pickedCoordinates) return null;
    const pt = BASE_PROJECTION(pickedCoordinates);
    return pt ? { x: pt[0], y: pt[1] } : null;
  }, [pickedCoordinates]);

  const projectedPins = useMemo(() => {
    const rawProjected = announcements
      .map((ann) => {
        const healed = healLocationCoordinates({
          countryIso2: ann.countryIso2,
          city: ann.city,
          district: ann.district,
          institutionName: ann.institutionName,
          coordinates: ann.coordinates,
        });
        const pt = BASE_PROJECTION(healed.coordinates);
        if (!pt) return null;
        const healedAnn: PartnerAnnouncement = {
          ...ann,
          city: healed.resolvedCity,
          district: ann.district || healed.resolvedDistrict,
          coordinates: healed.coordinates,
        };
        return {
          ann: healedAnn,
          x: pt[0],
          y: pt[1],
        };
      })
      .filter(
        (x): x is { ann: PartnerAnnouncement; x: number; y: number } =>
          Boolean(x)
      );

    // Aynı nokta üzerinde birden fazla duyuru varsa hafif dairesel ayrıştırma uygula
    const bucketCounts = new Map<string, number>();
    return rawProjected.map((item) => {
      const key = `${Math.round(item.x * 2)}:${Math.round(item.y * 2)}`;
      const seen = bucketCounts.get(key) || 0;
      bucketCounts.set(key, seen + 1);
      if (seen === 0) return item;
      const angle = (seen * 2.39996) % (Math.PI * 2);
      const radius = 5.5 * Math.ceil(seen / 3);
      return {
        ...item,
        x: item.x + Math.cos(angle) * radius,
        y: item.y + Math.sin(angle) * radius,
      };
    });
  }, [announcements]);

  const handleZoomIn = () =>
    setZoom((z) => Math.min(6, Number((z + 0.5).toFixed(2))));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.5).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    if (mode === "mini") return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    setZoom((z) => {
      const next = Math.max(1, Math.min(6, Number((z + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (mode === "mini" || e.button !== 0) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      movedPx: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (mode === "mini" || !dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.movedPx = Math.hypot(dx, dy);
    if (dragRef.current.movedPx < 3) return;
    const limit = 340 * zoom;
    setPan({
      x: Math.max(-limit, Math.min(limit, dragRef.current.origX + dx)),
      y: Math.max(-limit, Math.min(limit, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (mode === "mini" || !pickLocationMode || !onPickCoordinates) return;
    if (dragRef.current.movedPx > 5) return;
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const svgX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const svgY = ((e.clientY - rect.top) / rect.height) * VIEW_H;

    // Mevcut pan ve zoom dönüşümünün tersini alarak temel projeksiyon düzlemine dön
    const baseX = (svgX - (VIEW_W / 2 + pan.x)) / zoom + VIEW_W / 2;
    const baseY = (svgY - (VIEW_H / 2 + pan.y)) / zoom + VIEW_H / 2;

    const inverted = BASE_PROJECTION.invert?.([baseX, baseY]);
    if (
      inverted &&
      Number.isFinite(inverted[0]) &&
      Number.isFinite(inverted[1])
    ) {
      const lon = Number(inverted[0].toFixed(5));
      const lat = Number(inverted[1].toFixed(5));
      onPickCoordinates([lon, lat]);
    }
  };

  // Seçili pine veya önizleme konumuna odaklanma
  const focusTargetPoint = (pt: { x: number; y: number }, targetZoom = 2.8) => {
    setZoom(targetZoom);
    setPan({
      x: (VIEW_W / 2 - pt.x) * targetZoom,
      y: (VIEW_H / 2 - pt.y) * targetZoom,
    });
  };

  const focusSelectedPin = () => {
    if (projectedPicked) {
      focusTargetPoint(projectedPicked, 3.2);
      return;
    }
    if (!selectedPinId) return;
    const found = projectedPins.find((p) => p.ann.id === selectedPinId);
    if (!found) return;
    focusTargetPoint(found, 2.8);
  };

  const isMini = mode === "mini";

  const actionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const source = legendAnnouncements ?? announcements;
    for (const ann of source) {
      counts[ann.actionCode] = (counts[ann.actionCode] || 0) + 1;
    }
    return counts;
  }, [legendAnnouncements, announcements]);

  const userBadgeText = `${
    effectiveUserLocation.resolvedDistrict
      ? `${effectiveUserLocation.resolvedDistrict}/`
      : ""
  }${effectiveUserLocation.resolvedCity} · SİZ`;
  const userBadgeWidth = Math.max(84, Math.min(168, userBadgeText.length * 5.4 + 14));

  return (
    <div className="relative w-full h-full select-none bg-[#E9EFFA] rounded-sm overflow-hidden">
      {/* Haritadan Konum Seçim Modu Bilgi Çubuğu */}
      {!isMini && pickLocationMode && (
        <div className="absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-amber-600 text-white font-label text-label-sm shadow-md">
          <Crosshair className="w-3.5 h-3.5 animate-pulse shrink-0" />
          <span>Haritada kurumunuzun bulunduğu gerçek noktaya tıklayın</span>
        </div>
      )}

      {/* Tam harita etkileşim araç çubuğu */}
      {!isMini && (
        <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 bg-light-surface-container-lowest/95 backdrop-blur-sm border border-light-primary-container rounded-sm p-1 shadow-sm">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Haritayı yakınlaştır"
            title="Yakınlaştır"
            className="w-8 h-8 inline-flex items-center justify-center rounded-sm hover:bg-light-surface-container text-light-on-surface"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Haritayı uzaklaştır"
            title="Uzaklaştır"
            className="w-8 h-8 inline-flex items-center justify-center rounded-sm hover:bg-light-surface-container text-light-on-surface"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          {(selectedPinId || projectedPicked) && (
            <button
              type="button"
              onClick={focusSelectedPin}
              className="px-2 h-8 inline-flex items-center justify-center rounded-sm hover:bg-light-surface-container font-mono text-[11px] text-light-primary font-bold"
            >
              Odakla
            </button>
          )}
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Haritayı başlangıç görünümüne döndür"
            title="Başlangıç görünümü"
            className="w-8 h-8 inline-flex items-center justify-center rounded-sm hover:bg-light-surface-container text-light-on-surface"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      )}

      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label={
          isMini
            ? "Avrupa ortak kurumlar ve duyurular mini haritası"
            : `${callYear} ${actionCode} ülke uygunluğu ve ortak kurumlar Avrupa haritası`
        }
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClick={handleSvgClick}
        className={`w-full h-full ${
          !isMini
            ? pickLocationMode
              ? "cursor-crosshair touch-none"
              : "cursor-grab active:cursor-grabbing touch-none"
            : ""
        }`}
      >
        {/* Deniz Koordinat Izgarası */}
        <g stroke="#D5DFEE" strokeWidth="0.7" strokeDasharray="3 5">
          <line x1="0" y1="112" x2={VIEW_W} y2="112" />
          <line x1="0" y1="224" x2={VIEW_W} y2="224" />
          <line x1="0" y1="336" x2={VIEW_W} y2="336" />
          <line x1="0" y1="448" x2={VIEW_W} y2="448" />
          <line x1="164" y1="0" x2="164" y2={VIEW_H} />
          <line x1="328" y1="0" x2="328" y2={VIEW_H} />
          <line x1="492" y1="0" x2="492" y2={VIEW_H} />
          <line x1="656" y1="0" x2="656" y2={VIEW_H} />
        </g>

        <g
          transform={`translate(${VIEW_W / 2 + pan.x}, ${
            VIEW_H / 2 + pan.y
          }) scale(${zoom}) translate(${-VIEW_W / 2}, ${-VIEW_H / 2})`}
        >
          {/* Ülke Poligonları */}
          <g strokeLinejoin="round">
            {renderedCountries.map(({ numericId, record, d }) => {
              const elig = record
                ? evaluateCountryEligibility(record.iso2, actionCode, callYear)
                : null;
              const isSelected = Boolean(
                record && selectedCountryIso2 === record.iso2
              );
              const colors = getCategoryColors(
                elig ? elig.category : "context_other",
                isSelected
              );

              return (
                <path
                  key={numericId}
                  d={d}
                  fill={colors.fill}
                  stroke={colors.stroke}
                  strokeWidth={colors.strokeWidth / Math.sqrt(zoom)}
                  onClick={
                    !isMini && !pickLocationMode && record && onSelectCountry
                      ? (e) => {
                          if (dragRef.current.movedPx > 5) return;
                          e.stopPropagation();
                          onSelectCountry(record.iso2);
                        }
                      : undefined
                  }
                  className={
                    !isMini && !pickLocationMode && record
                      ? "cursor-pointer transition-opacity hover:opacity-85"
                      : ""
                  }
                >
                  {record && (
                    <title>
                      {record.nameTr} ({record.iso2}) —{" "}
                      {elig?.statusLabelTr || "Diğer Ülke"}
                    </title>
                  )}
                </path>
              );
            })}
          </g>

          {/* Bağlantı Yayları (Kullanıcı kurumundan ilan noktalarına, eylem kodu renginde) */}
          {showConnectionArcs && projectedPins.length > 0 && (
            <g fill="none" strokeDasharray="4 4" opacity="0.35">
              {projectedPins.map(({ ann, x, y }) => {
                if (
                  Math.hypot(projectedUser.x - x, projectedUser.y - y) < 2
                ) {
                  return null;
                }
                const arcColor = getActionCodeColor(ann.actionCode).color;
                const midX = (projectedUser.x + x) / 2;
                const midY = Math.min(projectedUser.y, y) - 28;
                return (
                  <path
                    key={`arc-${ann.id}`}
                    stroke={arcColor}
                    strokeWidth={1.25 / Math.sqrt(zoom)}
                    d={`M ${projectedUser.x} ${projectedUser.y} Q ${midX} ${midY} ${x} ${y}`}
                  />
                );
              })}
            </g>
          )}

          {/* Kullanıcının / Koordinatör Kurumun Konumu */}
          <g
            transform={`translate(${projectedUser.x}, ${projectedUser.y})`}
            aria-label={`Kurumunuzun konumu: ${effectiveUserLocation.resolvedCity}, ${userCountryIso2}`}
          >
            <circle
              r={isMini ? 9 : 11 / Math.sqrt(zoom)}
              fill="#B40A56"
              opacity="0.22"
            />
            <rect
              x={isMini ? -5 : -6 / Math.sqrt(zoom)}
              y={isMini ? -5 : -6 / Math.sqrt(zoom)}
              width={isMini ? 10 : 12 / Math.sqrt(zoom)}
              height={isMini ? 10 : 12 / Math.sqrt(zoom)}
              rx={2 / Math.sqrt(zoom)}
              fill="#B40A56"
              stroke="#FFFFFF"
              strokeWidth={2 / Math.sqrt(zoom)}
            />
            {!isMini && (
              <g
                transform={`translate(0, ${17 / Math.sqrt(zoom)}) scale(${
                  1 / Math.sqrt(zoom)
                })`}
              >
                <rect
                  x={-userBadgeWidth / 2}
                  y="-10"
                  width={userBadgeWidth}
                  height="15"
                  rx="2"
                  fill="#FFFFFF"
                  fillOpacity="0.94"
                  stroke="#B40A56"
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="1"
                  textAnchor="middle"
                  fontSize="8.8"
                  fontFamily="var(--font-space-mono), monospace"
                  fontWeight="700"
                  fill="#900043"
                >
                  {userBadgeText}
                </text>
              </g>
            )}
          </g>

          {/* Ortak Kurum ve Etkin Duyuru Pinleri (Eylem Koduna Göre Renkli Damla Pin) */}
          {projectedPins.map(({ ann, x, y }) => {
            const isSelected = selectedPinId === ann.id;
            const isOpenBroadcast = ann.partnerSearchStatus === "open";
            const catStyle = getActionCodeColor(ann.actionCode);
            const pinColor = catStyle.color;
            const pinScale =
              (isMini ? 0.72 : isSelected ? 1.18 : 0.96) / Math.sqrt(zoom);

            const locPart = ann.district
              ? `${ann.district}/${ann.city}`
              : ann.city;
            const trimmedLoc =
              locPart.length > 20 ? `${locPart.slice(0, 19)}…` : locPart;
            const fullLabel = `${trimmedLoc} · ${ann.countryIso2}`;
            const labelBoxWidth = Math.max(
              88,
              Math.min(184, fullLabel.length * 5.3 + 16)
            );

            return (
              <g
                key={ann.id}
                transform={`translate(${x}, ${y})`}
                role={!pickLocationMode && onSelectPin ? "button" : undefined}
                tabIndex={!pickLocationMode && onSelectPin ? 0 : undefined}
                aria-label={`${ann.institutionName} (${
                  ann.district ? `${ann.district}, ` : ""
                }${ann.city}, ${ann.countryIso2}) - ${ann.actionCode} (${catStyle.shortLabelTr})`}
                onClick={
                  !pickLocationMode && onSelectPin
                    ? (e) => {
                        if (dragRef.current.movedPx > 5) return;
                        e.stopPropagation();
                        onSelectPin(ann.id);
                      }
                    : undefined
                }
                onKeyDown={
                  !pickLocationMode && onSelectPin
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectPin(ann.id);
                        }
                      }
                    : undefined
                }
                className={
                  !pickLocationMode && onSelectPin
                    ? "cursor-pointer focus:outline-none"
                    : ""
                }
              >
                {isOpenBroadcast && (
                  <circle
                    cy={-14 * pinScale}
                    r={(isMini ? 11 : 14) / Math.sqrt(zoom)}
                    fill={pinColor}
                    opacity="0.26"
                    className="broadcast-ring"
                  />
                )}
                <g transform={`scale(${pinScale})`}>
                  {isSelected && (
                    <circle
                      cx="0"
                      cy="-16"
                      r="13.5"
                      fill="none"
                      stroke={pinColor}
                      strokeWidth="2.6"
                      opacity="0.92"
                    />
                  )}
                  <path
                    d="M 0 0 C -4 -5.5 -9.5 -10.5 -9.5 -16 A 9.5 9.5 0 1 1 9.5 -16 C 9.5 -10.5 4 -5.5 0 0 Z"
                    fill={pinColor}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="0"
                    cy="-16"
                    r="3"
                    fill="#FFFFFF"
                    fillOpacity="0.92"
                  />
                </g>

                {isMini ? (
                  <text
                    x="0"
                    y="12"
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="var(--font-space-mono), monospace"
                    fontWeight="700"
                    fill="#1E1A2B"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    paintOrder="stroke"
                  >
                    {ann.countryIso2}
                  </text>
                ) : (
                  <g
                    transform={`translate(0, ${17 / Math.sqrt(zoom)}) scale(${
                      1 / Math.sqrt(zoom)
                    })`}
                  >
                    <rect
                      x={-labelBoxWidth / 2}
                      y="-11"
                      width={labelBoxWidth}
                      height="15"
                      rx="3"
                      fill={isSelected ? pinColor : "#FFFFFF"}
                      fillOpacity="0.96"
                      stroke={pinColor}
                      strokeWidth={isSelected ? "1.6" : "1"}
                    />
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      fontSize="8.6"
                      fontFamily="var(--font-space-mono), monospace"
                      fontWeight="700"
                      fill={isSelected ? "#FFFFFF" : "#1E1A2B"}
                    >
                      {fullLabel}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Duyuru Oluştururken Seçilen / Tıklanan Canlı Konum Önizleme İğnesi */}
          {!isMini && projectedPicked && (
            <g
              transform={`translate(${projectedPicked.x}, ${projectedPicked.y})`}
              aria-label="Seçilen yeni duyuru konumu"
            >
              <circle
                r={18 / Math.sqrt(zoom)}
                fill="#D97706"
                opacity="0.26"
                className="broadcast-ring"
              />
              <circle
                r={8.5 / Math.sqrt(zoom)}
                fill="#D97706"
                stroke="#FFFFFF"
                strokeWidth={2.4 / Math.sqrt(zoom)}
              />
              <g
                transform={`translate(0, ${-18 / Math.sqrt(zoom)}) scale(${
                  1 / Math.sqrt(zoom)
                })`}
              >
                {(() => {
                  const previewText = pickedLocationLabel
                    ? `YENİ KONUM: ${pickedLocationLabel}`
                    : "SEÇİLEN DUYURU KONUMU";
                  const boxW = Math.max(
                    126,
                    Math.min(230, previewText.length * 5.4 + 14)
                  );
                  return (
                    <>
                      <rect
                        x={-boxW / 2}
                        y="-11"
                        width={boxW}
                        height="16"
                        rx="2"
                        fill="#D97706"
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        fontSize="8.6"
                        fontFamily="var(--font-space-mono), monospace"
                        fontWeight="700"
                        fill="#FFFFFF"
                      >
                        {previewText}
                      </text>
                    </>
                  );
                })()}
              </g>
            </g>
          )}
        </g>
      </svg>

      {/* Proje Kodlarına Göre Renk Göstergesi (Etkileşimli Lejant) */}
      {!isMini && (
        <div
          onClick={(e) => e.stopPropagation()}
          aria-label="Proje kodlarına göre harita renk göstergesi"
          className="hidden sm:flex flex-col gap-1 absolute bottom-2.5 left-2.5 z-20 bg-white/95 backdrop-blur-sm border border-light-outline-variant/80 rounded-sm p-2 shadow-md max-w-[218px]"
        >
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-light-outline-variant/60">
            <span className="font-label text-[11px] font-bold text-light-on-surface uppercase tracking-wide">
              Proje Kodları
            </span>
            {activeActionFilter !== "all" && onToggleActionFilter && (
              <button
                type="button"
                onClick={() => onToggleActionFilter(activeActionFilter)}
                className="font-label text-[10px] font-semibold text-light-primary hover:underline"
              >
                Tümü
              </button>
            )}
          </div>
          <div className="flex flex-col gap-0.5">
            {ACTION_CODE_COLOR_LIST.map((item) => {
              const count = actionCounts[item.code] || 0;
              const isActive = activeActionFilter === item.code;
              const isDimmed = activeActionFilter !== "all" && !isActive;

              const inner = (
                <>
                  <ActionPinIcon color={item.color} size={13} />
                  <span className="flex flex-col items-start min-w-0 leading-tight flex-1">
                    <span className="font-mono text-[10.5px] font-bold text-light-on-surface">
                      {item.code}
                    </span>
                    <span className="text-[9.5px] text-light-on-surface-variant truncate w-full text-left">
                      {item.shortLabelTr}
                    </span>
                  </span>
                  <span
                    className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums shrink-0"
                    style={{
                      backgroundColor: item.softBg,
                      color: item.text,
                    }}
                  >
                    {count}
                  </span>
                </>
              );

              return onToggleActionFilter ? (
                <button
                  key={item.code}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onToggleActionFilter(item.code)}
                  style={
                    isActive
                      ? {
                          backgroundColor: item.softBg,
                          borderColor: item.border,
                        }
                      : undefined
                  }
                  className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded-sm border transition-all ${
                    isActive
                      ? ""
                      : "border-transparent hover:bg-light-surface-container-low"
                  } ${isDimmed ? "opacity-45 hover:opacity-100" : ""}`}
                >
                  {inner}
                </button>
              ) : (
                <div
                  key={item.code}
                  className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-sm"
                >
                  {inner}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
