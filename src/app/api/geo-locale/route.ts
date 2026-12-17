import { NextRequest, NextResponse } from "next/server";
import { resolveCountryAndLocaleFromSignals } from "@/lib/i18n/translations";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const vercelCountry = req.headers.get("x-vercel-ip-country")?.trim() || "";
  const cfCountry = req.headers.get("cf-ipcountry")?.trim() || "";
  const genericCountry = req.headers.get("x-country-code")?.trim() || "";
  const ipCountryIso2 = (vercelCountry || cfCountry || genericCountry).toUpperCase();

  const acceptLang = req.headers.get("accept-language") || "";
  const browserLanguages = acceptLang
    .split(",")
    .map((part) => part.split(";")[0]?.trim())
    .filter(Boolean);

  const resolved = resolveCountryAndLocaleFromSignals({
    ipCountryIso2:
      ipCountryIso2 && ipCountryIso2 !== "XX" ? ipCountryIso2 : undefined,
    browserLanguages,
  });

  return NextResponse.json({
    countryIso2: resolved.countryIso2,
    locale: resolved.locale,
    source:
      ipCountryIso2 && ipCountryIso2 !== "XX"
        ? "ip_header"
        : browserLanguages.length > 0
        ? "accept_language"
        : "default",
  });
}
