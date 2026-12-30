import { NextRequest, NextResponse } from "next/server";

/**
 * ErasMoveL API güvenlik katmanı (defense-in-depth):
 *  1. Siteler arası (cross-origin) tarayıcı isteklerini değiştirici API uçlarında reddeder
 *     → başka sitelerin kullanıcının tarayıcısı üzerinden Gemini kotamızı tüketmesini / veri yazmasını engeller.
 *  2. İstek gövdesi boyut sınırı (Content-Length) → bellek/disk tüketme (DoS) saldırılarını engeller.
 *  3. IP başına kayan pencere hız sınırı (rate limit) → YZ maliyet istismarını ve kaba kuvvet
 *     (paylaşım kimliği / davet anahtarı tahmini) denemelerini yavaşlatır.
 *
 * Not: Bellek içi sayaç her sunucu örneği (instance) için ayrıdır; çok örnekli üretimde
 * Upstash Redis / Vercel Firewall rate-limit kuralları ile desteklenmesi önerilir.
 */

type LimitRule = {
  prefix: string;
  windowMs: number;
  max: number;
  maxBodyBytes: number;
};

const RULES: LimitRule[] = [
  // Yapay zekâ uçları (ücretli Gemini çağrıları)
  { prefix: "/api/ai/import-project", windowMs: 60_000, max: 8, maxBodyBytes: 16 * 1024 * 1024 },
  { prefix: "/api/ai/generate-project", windowMs: 60_000, max: 10, maxBodyBytes: 2 * 1024 * 1024 },
  { prefix: "/api/ai/review-project", windowMs: 60_000, max: 10, maxBodyBytes: 2 * 1024 * 1024 },
  { prefix: "/api/i18n/translate", windowMs: 60_000, max: 60, maxBodyBytes: 512 * 1024 },
  // Ortak düzenleme (paylaşım kimliği/davet anahtarı tahmini ve disk doldurma koruması)
  { prefix: "/api/collab/", windowMs: 60_000, max: 90, maxBodyBytes: 2 * 1024 * 1024 },
  // Coğrafi kodlama (üçüncü taraf Nominatim kullanım politikası koruması)
  { prefix: "/api/geocode", windowMs: 60_000, max: 60, maxBodyBytes: 16 * 1024 },
  { prefix: "/api/", windowMs: 60_000, max: 120, maxBodyBytes: 1024 * 1024 },
];

const buckets = new Map<string, number[]>();
const MAX_BUCKETS = 10_000;

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function hitRateLimit(key: string, rule: LimitRule, now: number): { limited: boolean; retryAfterSec: number } {
  const windowStart = now - rule.windowMs;
  const hits = (buckets.get(key) || []).filter((t) => t > windowStart);
  if (hits.length >= rule.max) {
    buckets.set(key, hits);
    const retryAfterSec = Math.max(1, Math.ceil((hits[0] + rule.windowMs - now) / 1000));
    return { limited: true, retryAfterSec };
  }
  hits.push(now);
  if (!buckets.has(key) && buckets.size >= MAX_BUCKETS) {
    const oldest = buckets.keys().next().value;
    if (oldest !== undefined) buckets.delete(oldest);
  }
  buckets.set(key, hits);
  return { limited: false, retryAfterSec: 0 };
}

function isCrossSiteMutation(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return false;
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return true;
  }
  const origin = req.headers.get("origin");
  if (!origin) return false; // tarayıcı dışı (sunucu/cURL) istemciler hız sınırına tabidir
  try {
    const originHost = new URL(origin).host;
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host;
    return originHost !== host;
  } catch {
    return true;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const rule = RULES.find((r) => pathname.startsWith(r.prefix));
  if (!rule) return NextResponse.next();

  if (isCrossSiteMutation(req)) {
    return NextResponse.json(
      { ok: false, error: "CROSS_SITE_FORBIDDEN", messageTr: "Siteler arası istek reddedildi." },
      { status: 403 }
    );
  }

  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > rule.maxBodyBytes) {
    return NextResponse.json(
      { ok: false, error: "PAYLOAD_TOO_LARGE", messageTr: "İstek gövdesi izin verilen boyutu aşıyor." },
      { status: 413 }
    );
  }

  const now = Date.now();
  const { limited, retryAfterSec } = hitRateLimit(`${rule.prefix}|${clientIp(req)}`, rule, now);
  if (limited) {
    return NextResponse.json(
      {
        ok: false,
        error: "RATE_LIMITED",
        messageTr: `Çok fazla istek gönderildi. Lütfen ${retryAfterSec} saniye sonra tekrar deneyin.`,
      },
      { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
