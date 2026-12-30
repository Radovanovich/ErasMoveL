import { NextRequest, NextResponse } from "next/server";
import {
  findNearestKnownLocation,
  LocalSearchSuggestion,
  normalizePlaceKey,
  searchLocalLocations,
} from "@/lib/geo/locations";

export const dynamic = "force-dynamic";

const GEOCODE_CACHE = new Map<string, LocalSearchSuggestion[]>();
const MAX_GEOCODE_CACHE_SIZE = 500;

interface NominatimSearchItem {
  place_id?: number | string;
  lat?: string;
  lon?: string;
  display_name?: string;
  address?: {
    country_code?: string;
    province?: string;
    state?: string;
    city?: string;
    town?: string;
    county?: string;
    municipality?: string;
    suburb?: string;
    village?: string;
  };
}

interface NominatimReverseItem {
  lat?: string;
  lon?: string;
  display_name?: string;
  address?: NominatimSearchItem["address"];
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const latParam = searchParams.get("lat");
  const lonParam = searchParams.get("lon");

  // 1. Ters Coğrafi Kodlama (Haritadan tıklanan [lon, lat] noktası için)
  if (latParam !== null || lonParam !== null) {
    if (
      latParam === null ||
      lonParam === null ||
      latParam.trim() === "" ||
      lonParam.trim() === ""
    ) {
      return NextResponse.json({ error: "INVALID_COORDINATES" }, { status: 400 });
    }
    const lat = Number(latParam);
    const lon = Number(lonParam);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return NextResponse.json({ error: "INVALID_COORDINATES" }, { status: 400 });
    }

    const nearest = findNearestKnownLocation([lon, lat]);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat.toFixed(5)
      )}&lon=${encodeURIComponent(lon.toFixed(5))}&accept-language=tr,en`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": "ErasMoveL-ErasmusPlatform/1.0",
        },
        signal: ctrl.signal,
      });

      if (res.ok) {
        const data = (await res.json()) as NominatimReverseItem;
        const addr = data.address;
        if (addr) {
          const countryIso2 = (
            addr.country_code || nearest.countryIso2
          ).toUpperCase();
          const city =
            countryIso2 === "TR"
              ? addr.province || addr.state || addr.city || nearest.city
              : addr.city || addr.town || addr.state || addr.province || nearest.city;
          const district =
            countryIso2 === "TR"
              ? addr.town || addr.county || addr.municipality || addr.suburb || addr.village
              : addr.municipality || addr.suburb || addr.county;

          return NextResponse.json({
            location: {
              countryIso2,
              city,
              district:
                district && normalizePlaceKey(district) !== normalizePlaceKey(city)
                  ? district
                  : undefined,
              displayName: data.display_name || `${district ? `${district}, ` : ""}${city}`,
              coordinates: [Number(lon.toFixed(5)), Number(lat.toFixed(5))] as [
                number,
                number,
              ],
              source: "osm",
            },
          });
        }
      }
    } catch {
      // Çevrimdışı veya zaman aşımında yerel en yakın yerleşimi döndür
    } finally {
      clearTimeout(timer);
    }

    return NextResponse.json({
      location: {
        countryIso2: nearest.countryIso2,
        city: nearest.city,
        district: nearest.district,
        displayName: `${nearest.district ? `${nearest.district}, ` : ""}${nearest.city} (${nearest.countryIso2})`,
        coordinates: [Number(lon.toFixed(5)), Number(lat.toFixed(5))] as [
          number,
          number,
        ],
        source: "local",
      },
    });
  }

  // 2. İleri Coğrafi Kodlama (İl / İlçe / Mahalle / Okul Konumu Araması)
  const q = (searchParams.get("q") || "").trim().slice(0, 120);
  const country = (searchParams.get("country") || "").trim().toUpperCase().slice(0, 2);

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const cacheKey = `${country}::${normalizePlaceKey(q)}`;
  const cached = GEOCODE_CACHE.get(cacheKey);
  if (cached) {
    return NextResponse.json({ results: cached });
  }

  const localMatches = searchLocalLocations(q, country || undefined, 8);
  const combined: LocalSearchSuggestion[] = [...localMatches];
  let upstreamOk = false;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2800);
  try {
    const countryParam =
      country && country.length === 2
        ? `&countrycodes=${encodeURIComponent(country.toLowerCase())}`
        : "";
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&accept-language=tr,en${countryParam}&q=${encodeURIComponent(
      q
    )}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "ErasMoveL-ErasmusPlatform/1.0",
      },
      signal: ctrl.signal,
    });

    if (res.ok) {
      const items = (await res.json()) as NominatimSearchItem[];
      upstreamOk = true;
      if (Array.isArray(items)) {
        for (const item of items) {
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const addr = item.address || {};
          const iso = (addr.country_code || country || "TR").toUpperCase();
          const city =
            iso === "TR"
              ? addr.province || addr.state || addr.city || q
              : addr.city || addr.town || addr.municipality || addr.state || q;
          const rawDist =
            iso === "TR"
              ? addr.town || addr.county || addr.municipality || addr.suburb || addr.village
              : addr.suburb || addr.village;
          const district =
            rawDist && normalizePlaceKey(rawDist) !== normalizePlaceKey(city)
              ? rawDist
              : undefined;

          const alreadyNear = combined.some(
            (existing) =>
              Math.abs(existing.coordinates[0] - lon) < 0.03 &&
              Math.abs(existing.coordinates[1] - lat) < 0.03
          );
          if (!alreadyNear) {
            combined.push({
              id: `osm-${item.place_id || `${lon}-${lat}`}`,
              countryIso2: iso,
              city,
              district,
              displayName:
                item.display_name ||
                `${district ? `${district}, ` : ""}${city} (${iso})`,
              coordinates: [Number(lon.toFixed(5)), Number(lat.toFixed(5))],
              source: "osm",
            });
          }
        }
      }
    }
  } catch {
    // Çevrimdışıysa yerel gazetteer sonuçlarıyla kesintisiz devam et
  } finally {
    clearTimeout(timer);
  }

  const finalResults = combined.slice(0, 10);
  if (upstreamOk) {
    if (GEOCODE_CACHE.size >= MAX_GEOCODE_CACHE_SIZE) {
      const oldestKey = GEOCODE_CACHE.keys().next().value;
      if (oldestKey !== undefined) {
        GEOCODE_CACHE.delete(oldestKey);
      }
    }
    GEOCODE_CACHE.set(cacheKey, finalResults);
  }
  return NextResponse.json({ results: finalResults });
}
