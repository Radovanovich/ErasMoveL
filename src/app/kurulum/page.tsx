"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2, MapPin } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { ActionCode, ERASMUS_COUNTRIES } from "@/lib/erasmus/rules";
import {
  getCitiesForCountry,
  getDistrictsForCountryCity,
  resolveRealCoordinates,
  TR_PROVINCES_SORTED,
} from "@/lib/geo/locations";

export default function InstitutionSetupPage() {
  const router = useRouter();
  const { profile, updateProfile } = useErasMoveL();

  const [orgName, setOrgName] = useState(profile.institutionName);
  const [oid, setOid] = useState(profile.oid);
  const [countryIso2, setCountryIso2] = useState(profile.countryIso2);
  const [city, setCity] = useState(profile.city);
  const [district, setDistrict] = useState(profile.district || "");
  const [orgType, setOrgType] = useState(profile.institutionType);
  const [coordName, setCoordName] = useState(profile.coordinatorName);
  const [coordTitle, setCoordTitle] = useState(profile.coordinatorTitle);
  const [coordEmail, setCoordEmail] = useState(profile.coordinatorEmail);
  const [accredited, setAccredited] = useState(profile.accredited);
  const [actions, setActions] = useState<ActionCode[]>(profile.targetActions);
  const [savedBanner, setSavedBanner] = useState(false);

  const availableDistricts = useMemo(
    () => getDistrictsForCountryCity(countryIso2, city),
    [countryIso2, city]
  );
  const availableEuCities = useMemo(
    () => getCitiesForCountry(countryIso2),
    [countryIso2]
  );

  const liveResolved = useMemo(
    () =>
      resolveRealCoordinates({
        countryIso2,
        city,
        district,
        institutionName: orgName,
      }),
    [countryIso2, city, district, orgName]
  );

  const toggleAction = (code: ActionCode) => {
    setActions((prev) =>
      prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const resolved = resolveRealCoordinates({
      countryIso2,
      city: city.trim(),
      district: district.trim() || undefined,
      institutionName: orgName.trim(),
    });

    updateProfile({
      institutionName: orgName.trim(),
      oid: oid.trim().toUpperCase(),
      countryIso2: resolved.countryIso2,
      city: resolved.city,
      district: resolved.district,
      coordinates: resolved.coordinates,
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
    <AppShell pageBadge="KULLANICI & KURUM BİLGİLERİNİ DÜZENLE">
      <main className="w-full max-w-[860px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-lg flex flex-col gap-gutter-md">
        <header className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-lg flex flex-col gap-1">
          <div className="flex items-center gap-2 text-light-primary">
            <Building2 className="w-5 h-5" />
            <span className="font-mono text-mono-sm uppercase">
              Kullanıcı &amp; Kurum Profili
            </span>
          </div>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Kullanıcı ve Kurum Bilgilerini Düzenle
          </h1>
          <p className="text-body-sm text-light-on-surface-variant">
            Adınız, e-posta adresiniz ve kurum bilgilerinizi güncelleyin; diğer kullanıcılar sizi arama bölümünden ve arkadaş ekleme ekranından bu bilgilerle bulur.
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
                onChange={(e) => {
                  const nextIso = e.target.value;
                  setCountryIso2(nextIso);
                  const firstCity = getCitiesForCountry(nextIso)[0]?.name || "";
                  setCity(nextIso === "TR" ? "Ankara" : firstCity);
                  setDistrict("");
                }}
                className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
              >
                {ERASMUS_COUNTRIES.slice(0, 33).map((c) => (
                  <option key={c.iso2} value={c.iso2}>
                    {c.nameTr} ({c.iso2})
                  </option>
                ))}
              </select>
            </label>

            {countryIso2 === "TR" ? (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">İl (81 İl)</span>
                <select
                  value={
                    TR_PROVINCES_SORTED.find(
                      (p) => p.name.toLowerCase() === city.trim().toLowerCase()
                    )?.name || liveResolved.city
                  }
                  onChange={(e) => {
                    setCity(e.target.value);
                    setDistrict("");
                  }}
                  className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
                >
                  {TR_PROVINCES_SORTED.map((prov) => (
                    <option key={prov.plate} value={prov.name}>
                      {prov.name} ({prov.plate})
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Şehir</span>
                <input
                  type="text"
                  required
                  list="profile-eu-cities"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Berlin, Bologna, Barcelona..."
                  className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
                />
                <datalist id="profile-eu-cities">
                  {availableEuCities.map((c) => (
                    <option key={c.name} value={c.name} />
                  ))}
                </datalist>
              </label>
            )}

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">
                İlçe / Alt Bölge (İsteğe Bağlı)
              </span>
              <input
                type="text"
                list="profile-tr-districts"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder={
                  countryIso2 === "TR"
                    ? "Örn. Çerkezköy, Çorlu, Çankaya, Kadıköy..."
                    : "İlçe / belediye (isteğe bağlı)"
                }
                className="px-3 py-2 rounded-sm border border-light-outline-variant text-body-sm"
              />
              {availableDistricts.length > 0 && (
                <datalist id="profile-tr-districts">
                  {availableDistricts.map((d) => (
                    <option key={d.name} value={d.name} />
                  ))}
                </datalist>
              )}
            </label>

            <div className="flex flex-col justify-end">
              <div className="px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-primary/30 text-body-sm flex items-center gap-2">
                <MapPin className="w-4 h-4 text-light-primary shrink-0" />
                <span className="font-mono text-[12px] text-light-on-surface truncate">
                  {liveResolved.displayLabel} ·{" "}
                  {liveResolved.coordinates[1].toFixed(4)}°K,{" "}
                  {liveResolved.coordinates[0].toFixed(4)}°D
                </span>
              </div>
            </div>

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
                <option value="Halk Eğitimi Merkezi / Yetişkin Eğitimi">
                  Halk Eğitimi Merkezi / Yetişkin Eğitimi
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
                [
                  "KA122-ADU",
                  "KA122-SCH",
                  "KA121-VET",
                  "KA210-ADU",
                  "KA210-SCH",
                  "KA220-SCH",
                  "KA210-YOU",
                ] as ActionCode[]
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
              Kurumumuz geçerli bir Erasmus+ Okul / Mesleki Eğitim Akreditasyonuna (KA120) sahiptir.
            </span>
          </label>

          {savedBanner && (
            <div className="p-3 rounded-sm bg-green-50 border border-green-700/40 text-green-900 text-body-sm flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Kurum profiliniz ve gerçek harita konumunuz ({liveResolved.displayLabel}) güncellendi.
              </span>
              <button
                type="button"
                onClick={() => router.push("/harita")}
                className="font-label underline"
              >
                Ortaklık Haritasına Geç →
              </button>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-lg transition-colors"
            >
              Kurum Profilini Kaydet
            </button>
          </div>
        </form>
      </main>
    </AppShell>
  );
}
