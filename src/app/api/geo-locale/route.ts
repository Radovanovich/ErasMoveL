import { NextRequest, NextResponse } from "next/server";
import {
  resolveCountryAndLocaleFromCountryIso2,
  resolveCountryAndLocaleFromSignals,
} from "@/lib/i18n/translations";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const vercelCountry = req.headers.get("x-vercel-ip-country")?.trim() || "";
  const cfCountry = req.headers.get("cf-ipcountry")?.trim() || "";
  const genericCountry = req.headers.get("x-country-code")?.trim() || "";
  const rawIpCountryIso2 = (vercelCountry || cfCountry || genericCountry).toUpperCase();
  const ipCountryIso2 =
    rawIpCountryIso2 && rawIpCountryIso2 !== "XX" ? rawIpCountryIso2 : undefined;

  const fromIp = resolveCountryAndLocaleFromCountryIso2(ipCountryIso2);

  const acceptLang = req.headers.get("accept-language") || "";
  const browserLanguages = acceptLang
    .split(",")
    .map((part) => part.split(";")[0]?.trim())
    .filter(Boolean);

  const resolved = fromIp
    ? fromIp
    : resolveCountryAndLocaleFromSignals({
        browserLanguages,
      });

  const source = fromIp
    ? "ip_header"
    : browserLanguages.length > 0
    ? "accept_language"
    : "default";

  return NextResponse.json(
    {
      countryIso2: resolved.countryIso2,
      locale: resolved.locale,
      source,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
