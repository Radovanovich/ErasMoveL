"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { ActionCode, ERASMUS_COUNTRIES } from "@/lib/erasmus/rules";

const CITY_COORDINATES: Record<string, [number, number]> = {
  Ankara: [32.8597, 39.9334],
  İstanbul: [28.9784, 41.0082],
  İzmir: [27.1428, 38.4237],
  Antalya: [30.7133, 36.8969],
  Bursa: [29.061, 40.1885],
};

export default function InstitutionSetupPage() {
  const router = useRouter();
  const { profile, updateProfile } = useErasMoveL();

  const [orgName, setOrgName] = useState(profile.institutionName);
  const [oid, setOid] = useState(profile.oid);
  const [countryIso2, setCountryIso2] = useState(profile.countryIso2);
  const [city, setCity] = useState(profile.city);
  const [orgType, setOrgType] = useState(profile.institutionType);
  const [coordName, setCoordName] = useState(profile.coordinatorName);
  const [coordTitle, setCoordTitle] = useState(profile.coordinatorTitle);
  const [coordEmail, setCoordEmail] = useState(profile.coordinatorEmail);
  const [accredited, setAccredited] = useState(profile.accredited);
  const [actions, setActions] = useState<ActionCode[]>(profile.targetActions);
  const [savedBanner, setSavedBanner] = useState(false);

  const toggleAction = (code: ActionCode) => {
    setActions((prev) =>
      prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const countryRec = ERASMUS_COUNTRIES.find((c) => c.iso2 === countryIso2);
    const coords =
      CITY_COORDINATES[city.trim()] ||
      countryRec?.coordinates ||
      profile.coordinates;

    updateProfile({
      institutionName: orgName.trim(),
      oid: oid.trim().toUpperCase(),
      countryIso2,
      city: city.trim(),
      coordinates: coords,
      institutionType: orgType,
      coordinatorName: coordName.trim(),
      coordinatorTitle: coordTitle.trim(),
      coordinatorEmail: coordEmail.trim(),
      accredited,
      targetActions: actions.length > 0 ? actions : ["KA122-SCH"],
      onboardingCompleted: true,
    });
    setSavedBanner(true);
  };

  return (
    <AppShell pageBadge="KURUM PROFİLİ & İLK KURULUM">
      <main className="w-full max-w-[860px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-lg flex flex-col gap-gutter-md">
        <header className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-lg flex flex-col gap-1">
          <div className="flex items-center gap-2 text-light-primary">
            <Building2 className="w-5 h-5" />
            <span className="font-mono text-mono-sm uppercase">
              İlk Kullanım &amp; Kurum Kimliği
            </span>
          </div>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Kurum Profili ve OID Yapılandırması
          </h1>
          <p className="text-body-sm text-light-on-surface-variant">
            Buradaki bilgiler ortaklık haritasındaki kurum konumunuzu (izinsiz GPS kullanmadan yalnızca beyan ettiğiniz şehir merkezini) ve hazırlık taslaklarındaki başvuru sahibi kimliğini belirler.
          </p>
        </header>

        <form
          onSubmit={handleSave}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Resmî Kurum Adı</span>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">
                Organisation ID (OID · E + 8 rakam)
              </span>
              <input
                type="text"
                required
                value={oid}
                onChange={(e) => setOid(e.target.value)}
                className="px-3 py-2 rounded-sm border border-light-outline-variant font-mono text-mono-sm"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Ülke</span>
              <select
                value={countryIso2}
                onChange={(e) => setCountryIso2(e.target.value)}
                className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
              >
                {ERASMUS_COUNTRIES.slice(0, 33).map((c) => (
                  <option key={c.iso2} value={c.iso2}>
                    {c.nameTr} ({c.iso2})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Şehir</span>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ankara, İstanbul, İzmir..."
                className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-md">Kurum Türü</span>
              <select
                value={orgType}
                onChange={(e) => setOrgType(e.target.value)}
                className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
              >
                <option value="Genel Ortaöğretim (Devlet Lisesi)">
                  Genel Ortaöğretim (Devlet Lisesi)
                </option>
                <option value="Mesleki ve Teknik Ortaöğretim Kurumu">
                  Mesleki ve Teknik Ortaöğretim Kurumu
                </option>
                <option value="İlkokul / Ortaokul (Temel Eğitim)">
                  İlkokul / Ortaokul (Temel Eğitim)
                </option>
                <option value="İl / İlçe Millî Eğitim Müdürlüğü">
                  İl / İlçe Millî Eğitim Müdürlüğü
                </option>
                <option value="Gençlik STK / Derneği (KA210-YOU)">
                  Gençlik STK / Derneği (KA210-YOU)
                </option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">
                Koordinatör Ad Soyad
              </span>
              <input
                type="text"
                required
                value={coordName}
                onChange={(e) => setCoordName(e.target.value)}
                className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Görev / Ünvan</span>
              <input
                type="text"
                required
                value={coordTitle}
                onChange={(e) => setCoordTitle(e.target.value)}
                className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-md">Kurumsal E-posta</span>
              <input
                type="email"
                required
                value={coordEmail}
                onChange={(e) => setCoordEmail(e.target.value)}
                className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
            <span className="font-label text-label-md">
              Hedeflenen Erasmus+ Eylem Türleri
            </span>
            <div className="flex flex-wrap gap-2">
              {(
                ["KA122-SCH", "KA210-SCH", "KA220-SCH", "KA210-YOU"] as ActionCode[]
              ).map((code) => {
                const active = actions.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleAction(code)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-sm font-mono text-mono-sm border ${
                      active
                        ? "bg-light-primary text-light-on-primary border-light-primary font-bold"
                        : "bg-light-surface-container-low border-light-outline-variant"
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-body-sm cursor-pointer">
            <input
              type="checkbox"
              checked={accredited}
              onChange={(e) => setAccredited(e.target.checked)}
              className="w-4 h-4 accent-light-primary"
            />
            <span>
              Kurumumuz geçerli bir Erasmus+ Okul Eğitimi Akreditasyonuna (KA120) sahiptir.
            </span>
          </label>

          {savedBanner && (
            <div className="p-3 rounded-sm bg-green-50 border border-green-700/40 text-green-900 text-body-sm flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Kurum profiliniz güncellendi.
              </span>
              <button
                type="button"
                onClick={() => router.push("/studyo")}
                className="font-label underline"
              >
                Proje Stüdyosuna Geç →
              </button>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
            <button
              type="submit"
              className="px-5 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-lg"
            >
              Kurum Profilini Kaydet
            </button>
          </div>
        </form>
      </main>
    </AppShell>
  );
}
