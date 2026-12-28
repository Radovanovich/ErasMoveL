"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  Check,
  Handshake,
  Mail,
  MapPin,
  Phone,
  Plus,
  UserPlus,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { ERASMUS_COUNTRIES, evaluateCountryEligibility } from "@/lib/erasmus/rules";

function PartnersPageContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id");

  const {
    announcements,
    partnershipRequests,
    sendPartnershipRequest,
    colleagues,
    acceptColleagueInvite,
    declineOrRemoveColleague,
    inviteColleague,
    draft,
    updateDraft,
  } = useErasMoveL();
  const [inviteStatusMsg, setInviteStatusMsg] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string>(
    initialId || announcements[0]?.id || "barcelona"
  );
  const [reqNote, setReqNote] = useState("");
  const [addedToDraftNote, setAddedToDraftNote] = useState<string | null>(null);

  // Yeni ekip/meslektaş daveti alanları
  const [invName, setInvName] = useState("");
  const [invOrg, setInvOrg] = useState("");
  const [invCountry, setInvCountry] = useState("DE");
  const [invCity, setInvCity] = useState("");

  const activeSchool = useMemo(() => {
    return (
      announcements.find((a) => a.id === selectedId) || announcements[0] || null
    );
  }, [announcements, selectedId]);

  const eligibility = useMemo(() => {
    if (!activeSchool) return null;
    return evaluateCountryEligibility(
      activeSchool.countryIso2,
      draft.actionCode,
      draft.callYear
    );
  }, [activeSchool, draft.actionCode, draft.callYear]);

  const alreadySent = activeSchool
    ? partnershipRequests.some((r) => r.announcementId === activeSchool.id)
    : false;

  const handleAddSchoolToActiveDraft = () => {
    if (!activeSchool) return;
    const exists = draft.partners.some((p) => p.oid === activeSchool.oid);
    if (exists) {
      setAddedToDraftNote(
        `${activeSchool.institutionName} zaten aktif proje taslağınızda yer alıyor.`
      );
      return;
    }
    updateDraft({
      partners: [
        ...draft.partners,
        {
          id: `p-${Date.now()}`,
          orgName: activeSchool.institutionName,
          oid: activeSchool.oid,
          countryIso2: activeSchool.countryIso2,
          city: activeSchool.city,
          role:
            draft.actionCode === "KA122-SCH"
              ? "hosting_partner"
              : "full_partner",
          assignedResponsibility: `${activeSchool.topicTag} kapsamında ortak iş paketi/hareketlilik uygulaması ve yerel yaygınlaştırma.`,
        },
      ],
    });
    setAddedToDraftNote(
      `${activeSchool.institutionName} (${activeSchool.oid}), "${draft.title}" hazırlık taslağına eklendi.`
    );
  };

  const handleInviteColleague = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invName.trim() || !invOrg.trim()) return;
    const res = inviteColleague(invName, invOrg, invCountry, invCity);
    if (!res.ok && res.reason) {
      setInviteStatusMsg(res.reason);
      return;
    }
    setInviteStatusMsg(`${invName.trim()} (${invOrg.trim()}) için davet gönderildi.`);
    setInvName("");
    setInvOrg("");
    setInvCity("");
  };

  return (
    <AppShell pageBadge="KURUM PROFİLLERİ & İŞ BİRLİĞİ AĞI">
      <main className="w-full max-w-[1280px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Kurum Seçici Şeridi */}
        <section
          aria-label="Ortak Kurum Seçici"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-sm flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {announcements.length === 0 ? (
              <p className="text-body-sm text-light-on-surface-variant px-2 py-1">
                Henüz yayınlanmış bir ortaklık duyurusu bulunmuyor.
              </p>
            ) : (
              announcements.map((item) => {
                const active = activeSchool?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setAddedToDraftNote(null);
                    }}
                    className={`px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors ${
                      active
                        ? "bg-light-primary text-light-on-primary"
                        : "bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container"
                    }`}
                  >
                    {item.institutionName} ({item.countryIso2})
                  </button>
                );
              })
            )}
          </div>
          <Link
            href="/harita"
            className="font-label text-label-sm text-light-primary hover:underline px-2"
          >
            Haritada Gör →
          </Link>
        </section>

        {/* Seçili Kurum Ayrıntısı + İletişim / Davet Akışı */}
        {!activeSchool && (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-xl text-center flex flex-col items-center gap-2">
            <Building2 className="w-8 h-8 text-light-primary" />
            <h2 className="font-title text-title-md text-light-on-surface">
              Henüz gösterilecek ortak kurum duyurusu yok
            </h2>
            <p className="text-body-sm text-light-on-surface-variant max-w-md">
              Avrupa haritasından yeni bir ortaklık duyurusu yayınladığınızda veya filtreleri temizlediğinizde kurum profilleri burada listelenir.
            </p>
            <Link
              href="/harita"
              className="mt-1 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              Haritaya Git
            </Link>
          </section>
        )}
        {activeSchool && (
          <section className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-gutter-md items-start">
            <div className="flex flex-col gap-gutter-md">
              <article className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-primary/10 text-light-primary font-bold">
                        {activeSchool.actionCode}
                      </span>
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface">
                        OID: {activeSchool.oid}
                      </span>
                      {activeSchool.accredited && (
                        <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
                          Akredite Kurum
                        </span>
                      )}
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm border border-light-outline-variant text-light-on-surface-variant">
                        {activeSchool.isDemoData
                          ? "Örnek Demo Profili"
                          : "Kullanıcı Kaydı"}
                      </span>
                    </div>
                    <h1 className="font-headline text-headline-md text-light-on-surface mt-1">
                      {activeSchool.institutionName}
                    </h1>
                    <span className="text-body-md text-light-on-surface-variant">
                      {activeSchool.district
                        ? `${activeSchool.district} / ${activeSchool.city}`
                        : activeSchool.city}
                      , {activeSchool.countryIso2} · {eligibility?.statusLabelTr}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddSchoolToActiveDraft}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-light-primary text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Aktif Taslağıma Ekle</span>
                  </button>
                </div>

                {addedToDraftNote && (
                  <div className="p-2.5 rounded-sm bg-light-surface-container border border-light-primary text-body-sm">
                    {addedToDraftNote}
                  </div>
                )}

                <p className="text-body-md text-light-on-surface">
                  {activeSchool.summary}
                </p>

                {/* Kurumsal Göstergeler */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-light-outline-variant">
                  <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant">
                    <span className="block font-label text-label-sm text-light-on-surface-variant">
                      Yaş Grubu
                    </span>
                    <span className="font-title text-title-md">
                      {activeSchool.targetAgeRange}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant">
                    <span className="block font-label text-label-sm text-light-on-surface-variant">
                      Kapasite
                    </span>
                    <span className="font-title text-body-md font-semibold">
                      {activeSchool.studentStaffRatio}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant">
                    <span className="block font-label text-label-sm text-light-on-surface-variant">
                      Çalışma Dilleri
                    </span>
                    <span className="font-mono text-title-md">
                      {activeSchool.languages.join(", ")}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant">
                    <span className="block font-label text-label-sm text-light-on-surface-variant">
                      Erasmus+ Deneyimi
                    </span>
                    <span className="font-title text-title-md text-light-primary">
                      {activeSchool.completedErasmusCount} Proje
                    </span>
                  </div>
                </div>
              </article>

              {/* Açık Proje Teklifleri */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-3">
                <h2 className="font-headline text-title-lg text-light-on-surface">
                  Açık Erasmus+ Ortaklık Teklifleri ({activeSchool.callYear})
                </h2>
                {activeSchool.openProposals.map((prop, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-sm bg-light-surface-container-low border border-light-primary/30 flex flex-col gap-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-title text-title-md text-light-primary">
                        {prop.title}
                      </span>
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-primary/10 text-light-primary">
                        {prop.meta}
                      </span>
                    </div>
                    <p className="text-body-sm text-light-on-surface-variant">
                      {prop.description}
                    </p>
                  </div>
                ))}
              </article>
            </div>

            {/* Sağ: İrtibat Kişisi ve Ortaklık Başvurusu */}
            <div className="flex flex-col gap-gutter-md">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-3">
                <h2 className="font-title text-title-md text-light-on-surface pb-2 border-b border-light-outline-variant">
                  Koordinatör &amp; İletişim Bilgileri
                </h2>
                <div className="flex flex-col gap-2.5 text-body-sm">
                  <div className="flex items-start gap-2.5">
                    <Building2 className="w-4 h-4 text-light-primary mt-0.5 shrink-0" />
                    <div>
                      <span className="block font-label text-label-sm text-light-on-surface-variant">
                        İrtibat Kişisi
                      </span>
                      <span className="font-medium">
                        {activeSchool.contactPerson} · {activeSchool.contactRole}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-light-primary mt-0.5 shrink-0" />
                    <div>
                      <span className="block font-label text-label-sm text-light-on-surface-variant">
                        Kurumsal E-posta
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary">
                        {activeSchool.contactEmail}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="w-4 h-4 text-light-primary mt-0.5 shrink-0" />
                    <div>
                      <span className="block font-label text-label-sm text-light-on-surface-variant">
                        Telefon
                      </span>
                      <span className="font-mono text-mono-sm">
                        {activeSchool.contactPhone}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-light-primary mt-0.5 shrink-0" />
                    <div>
                      <span className="block font-label text-label-sm text-light-on-surface-variant">
                        Adres &amp; Kaynak Notu
                      </span>
                      <span>{activeSchool.addressAndWeb}</span>
                    </div>
                  </div>
                </div>

                {/* Doğrudan Ortaklık Başvurusu */}
                <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-2">
                  {!alreadySent ? (
                    <>
                      <textarea
                        rows={2}
                        value={reqNote}
                        onChange={(e) => setReqNote(e.target.value)}
                        placeholder="Kurumunuzun katkısını ve ortaklık teklifinizi yazın..."
                        className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low text-body-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          sendPartnershipRequest(activeSchool, reqNote);
                          setReqNote("");
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-tertiary font-label text-label-md"
                      >
                        <Handshake className="w-4 h-4" />
                        <span>Ortaklık Teklifi Gönder</span>
                      </button>
                    </>
                  ) : (
                    <div className="p-2.5 rounded-sm bg-green-50 border border-green-700/40 text-green-900 text-body-sm flex items-center justify-between">
                      <span>Teklif gönderildi.</span>
                      <Link href="/mesajlar" className="font-label underline">
                        Konuşmaya Git
                      </Link>
                    </div>
                  )}
                </div>
              </article>

              {/* Meslektaş, Arkadaşlık ve Ekip Davetleri Yönetimi */}
              <article className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-lg flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Meslektaş &amp; Ekip Davetleri
                  </h2>
                  <span className="font-mono text-mono-sm text-light-primary">
                    {colleagues.length} Bağlantı
                  </span>
                </div>

                <div className="flex flex-col gap-2 max-h-[240px] overflow-y-auto pr-1">
                  {colleagues.length === 0 ? (
                    <p className="p-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface-variant text-center">
                      Henüz kayıtlı meslektaş veya bekleyen davet bulunmuyor. Aşağıdaki formdan yeni ekip üyesi davet edebilirsiniz.
                    </p>
                  ) : (
                    colleagues.map((col) => (
                      <div
                        key={col.id}
                        className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-2 text-body-sm"
                      >
                        <div className="min-w-0">
                          <div className="font-label text-label-md truncate">
                            {col.name} ({col.countryIso2})
                          </div>
                          <div className="text-[11px] text-light-on-surface-variant truncate">
                            {col.institution} · {col.city}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {col.relationStatus === "pending_incoming" ? (
                            <button
                              type="button"
                              onClick={() => acceptColleagueInvite(col.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Kabul Et</span>
                            </button>
                          ) : (
                            <span className="font-mono text-[11px] text-light-on-surface-variant">
                              {col.relationStatus === "pending_outgoing"
                                ? "Davet Gönderildi"
                                : "Bağlı"}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => declineOrRemoveColleague(col.id)}
                            aria-label={`${col.name} bağlantısını kaldır veya reddet`}
                            title="Kaldır / Reddet"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-sm border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={handleInviteColleague}
                  className="pt-2 border-t border-light-outline-variant flex flex-col gap-2"
                >
                  <span className="font-label text-label-sm text-light-on-surface">
                    Yeni Koordinatör / Ekip Üyesi Davet Et
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      required
                      value={invName}
                      onChange={(e) => setInvName(e.target.value)}
                      placeholder="Ad Soyad"
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-body-sm"
                    />
                    <input
                      type="text"
                      required
                      value={invOrg}
                      onChange={(e) => setInvOrg(e.target.value)}
                      placeholder="Kurum Adı"
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-body-sm"
                    />
                    <select
                      value={invCountry}
                      onChange={(e) => setInvCountry(e.target.value)}
                      aria-label="Ülke"
                      className="px-2 py-1.5 rounded-sm border border-light-outline-variant text-body-sm"
                    >
                      {ERASMUS_COUNTRIES.slice(0, 33).map((c) => (
                        <option key={c.iso2} value={c.iso2}>
                          {c.nameTr} ({c.iso2})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={invCity}
                      onChange={(e) => setInvCity(e.target.value)}
                      placeholder="Şehir"
                      className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-body-sm"
                    />
                  </div>
                  {inviteStatusMsg && (
                    <div className="p-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-[12px] text-light-on-surface">
                      {inviteStatusMsg}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-primary text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Ağa Davet Gönder</span>
                  </button>
                </form>
              </article>
            </div>
          </section>
        )}
      </main>
    </AppShell>
  );
}

export default function PartnersPage() {
  return (
    <Suspense
      fallback={
        <AppShell pageBadge="KURUM PROFİLLERİ">
          <div className="max-w-[1280px] mx-auto p-gutter-lg text-body-md text-light-on-surface-variant">
            Kurum profilleri yükleniyor...
          </div>
        </AppShell>
      }
    >
      <PartnersPageContent />
    </Suspense>
  );
}
