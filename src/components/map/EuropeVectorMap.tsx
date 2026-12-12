"use client";

import React, { useMemo, useRef, useState } from "react";
import { geoAzimuthalEqualArea, geoPath } from "d3-geo";
import * as topojson from "topojson-client";
import worldTopology from "world-atlas/countries-50m.json";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import {
  ActionCode,
  CallYear,
  CountryEligibilityCategory,
  ERASMUS_COUNTRIES,
  evaluateCountryEligibility,
} from "@/lib/erasmus/rules";
import { PartnerAnnouncement } from "@/lib/erasmus/demo-data";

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
  userCountryIso2: string;
  selectedPinId?: string | null;
  selectedCountryIso2?: string | null;
  onSelectPin?: (pinId: string) => void;
  onSelectCountry?: (countryIso2: string) => void;
  showConnectionArcs?: boolean;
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
  userCountryIso2,
  selectedPinId,
  selectedCountryIso2,
  onSelectPin,
  onSelectCountry,
  showConnectionArcs = true,
}: EuropeVectorMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // TopoJSON ülke geometrilerini tek seferde çöz
  const renderedCountries = useMemo(() => {
    const topo = worldTopology as unknown as Parameters<typeof topojson.feature>[0];
    const objects = (worldTopology as unknown as { objects: { countries: Parameters<typeof topojson.feature>[1] } }).objects;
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
        const d = PATH_GENERATOR(f as unknown as Parameters<typeof PATH_GENERATOR>[0]) || "";
        return {
          numericId: id,
          record,
          d,
        };
      })
      .filter((item) => item.d.length > 0);
  }, []);

  const projectedUser = useMemo(() => {
    const pt = BASE_PROJECTION(userCoordinates);
    return pt ? { x: pt[0], y: pt[1] } : { x: 640, y: 420 };
  }, [userCoordinates]);

  const projectedPins = useMemo(() => {
    return announcements
      .map((ann) => {
        const pt = BASE_PROJECTION(ann.coordinates);
        if (!pt) return null;
        return {
          ann,
          x: pt[0],
          y: pt[1],
        };
      })
      .filter((x): x is { ann: PartnerAnnouncement; x: number; y: number } => Boolean(x));
  }, [announcements]);

  const handleZoomIn = () => setZoom((z) => Math.min(2.8, Number((z + 0.35).toFixed(2))));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.35).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (mode === "mini") return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (mode === "mini" || !dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const limit = 260 * zoom;
    setPan({
      x: Math.max(-limit, Math.min(limit, dragRef.current.origX + dx)),
      y: Math.max(-limit, Math.min(limit, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  // Seçili pine odaklanma düğmesi (tam harita için)
  const focusSelectedPin = () => {
    if (!selectedPinId) return;
    const found = projectedPins.find((p) => p.ann.id === selectedPinId);
    if (!found) return;
    const targetZoom = 1.75;
    setZoom(targetZoom);
    setPan({
      x: (VIEW_W / 2 - found.x) * targetZoom * 0.55,
      y: (VIEW_H / 2 - found.y) * targetZoom * 0.55,
    });
  };

  const isMini = mode === "mini";

  return (
    <div className="relative w-full h-full select-none bg-[#E9EFFA] rounded-sm overflow-hidden">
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
          {selectedPinId && (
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
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label={
          isMini
            ? "Avrupa ortak kurumlar ve duyurular mini haritası"
            : `${callYear} ${actionCode} ülke uygunluğu ve ortak kurumlar Avrupa haritası`
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`w-full h-full ${
          !isMini ? "cursor-grab active:cursor-grabbing touch-none" : ""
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
                    !isMini && record && onSelectCountry
                      ? (e) => {
                          e.stopPropagation();
                          onSelectCountry(record.iso2);
                        }
                      : undefined
                  }
                  className={
                    !isMini && record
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

          {/* Bağlantı Yayları (Kullanıcı kurumundan ilan noktalarına) */}
          {showConnectionArcs && projectedPins.length > 0 && (
            <g
              fill="none"
              stroke="#7033D5"
              strokeWidth={1.2 / Math.sqrt(zoom)}
              strokeDasharray="4 4"
              opacity="0.38"
            >
              {projectedPins.map(({ ann, x, y }) => {
                if (ann.countryIso2 === userCountryIso2 && ann.city === userCityLabel) {
                  return null;
                }
                const midX = (projectedUser.x + x) / 2;
                const midY = Math.min(projectedUser.y, y) - 28;
                return (
                  <path
                    key={`arc-${ann.id}`}
                    d={`M ${projectedUser.x} ${projectedUser.y} Q ${midX} ${midY} ${x} ${y}`}
                  />
                );
              })}
            </g>
          )}

          {/* Kullanıcının / Koordinatör Kurumun Konumu (Açıkça ayırt edilir) */}
          <g
            transform={`translate(${projectedUser.x}, ${projectedUser.y})`}
            aria-label={`Kurumunuzun konumu: ${userCityLabel}, ${userCountryIso2}`}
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
              <g transform={`translate(0, ${17 / Math.sqrt(zoom)}) scale(${1 / Math.sqrt(zoom)})`}>
                <rect
                  x="-42"
                  y="-10"
                  width="84"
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
                  fontSize="9"
                  fontFamily="var(--font-space-mono), monospace"
                  fontWeight="700"
                  fill="#900043"
                >
                  {userCityLabel} · SİZ
                </text>
              </g>
            )}
          </g>

          {/* Ortak Kurum ve Etkin Duyuru Pinleri */}
          {projectedPins.map(({ ann, x, y }) => {
            const isSelected = selectedPinId === ann.id;
            const isOpenBroadcast = ann.partnerSearchStatus === "open";
            // Görsel ayrım: Açık etkin duyuru (yeşil/zümrüt), incelemede/kurum kaydı (çivit mavi), seçili (mor vurgu)
            const pinColor = isSelected
              ? "#7033D5"
              : isOpenBroadcast
              ? "#15803D"
              : "#1C4DD7";

            return (
              <g
                key={ann.id}
                transform={`translate(${x}, ${y})`}
                role={!isMini ? "button" : undefined}
                tabIndex={!isMini ? 0 : undefined}
                aria-label={`${ann.institutionName} (${ann.city}, ${ann.countryIso2}) - ${ann.actionCode}`}
                onClick={
                  onSelectPin
                    ? (e) => {
                        e.stopPropagation();
                        onSelectPin(ann.id);
                      }
                    : undefined
                }
                onKeyDown={
                  !isMini && onSelectPin
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectPin(ann.id);
                        }
                      }
                    : undefined
                }
                className={onSelectPin ? "cursor-pointer focus:outline-none" : ""}
              >
                {isOpenBroadcast && (
                  <>
                    <circle
                      r={(isMini ? 11 : 15) / Math.sqrt(zoom)}
                      fill="#22C55E"
                      opacity="0.28"
                      className="broadcast-ring"
                    />
                    {/* Yanıp sönen yeşil alarm / duyuru simgesi (aktif iş birliği duyurusu) */}
                    <g
                      className="broadcast-alarm-beacon"
                      transform={`translate(0, ${
                        (isMini ? -9 : -12) / Math.sqrt(zoom)
                      }) scale(${(isMini ? 0.65 : 0.85) / Math.sqrt(zoom)})`}
                    >
                      <path
                        d="M 0 0 L -8 -13 L -3 -13 L -3 -24 L 3 -24 L 3 -13 L 8 -13 Z"
                        fill="#22C55E"
                        stroke="#FFFFFF"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                      <circle cx="0" cy="-19" r="2.2" fill="#FFFFFF" />
                    </g>
                  </>
                )}
                {isSelected && (
                  <circle
                    r={14 / Math.sqrt(zoom)}
                    fill="none"
                    stroke="#7033D5"
                    strokeWidth={2.2 / Math.sqrt(zoom)}
                  />
                )}
                <circle
                  r={(isMini ? 5.5 : isSelected ? 7.5 : 6.2) / Math.sqrt(zoom)}
                  fill={pinColor}
                  stroke="#FFFFFF"
                  strokeWidth={2 / Math.sqrt(zoom)}
                />

                {/* Küçük haritada üst üste binmeyi önlemek için yalnızca ülke kodu; tam haritada şehir + ülke etiketi */}
                {isMini ? (
                  <text
                    x="0"
                    y="15"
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
                    transform={`translate(0, ${20 / Math.sqrt(zoom)}) scale(${
                      1 / Math.sqrt(zoom)
                    })`}
                  >
                    <rect
                      x="-44"
                      y="-11"
                      width="88"
                      height="15"
                      rx="2"
                      fill={isSelected ? "#7033D5" : "#FFFFFF"}
                      fillOpacity="0.95"
                      stroke={pinColor}
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      fontSize="8.8"
                      fontFamily="var(--font-space-mono), monospace"
                      fontWeight="700"
                      fill={isSelected ? "#FFFFFF" : "#1E1A2B"}
                    >
                      {ann.city.slice(0, 10)} · {ann.countryIso2}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
