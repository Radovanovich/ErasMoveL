"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  Handshake,
  Mail,
  MapPin,
  Phone,
  Plus,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useErasMoveL } from "@/context/ErasMoveLContext";
import { evaluateCountryEligibility } from "@/lib/erasmus/rules";

function PartnersPageContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id");

  const {
    announcements,
    partnershipRequests,
    sendPartnershipRequest,
    draft,
    updateDraft,
  } = useErasMoveL();

  const selectedId = initialId || announcements[0]?.id || "barcelona";
  const [reqNote, setReqNote] = useState("");
  const [addedToDraftNote, setAddedToDraftNote] = useState<string | null>(null);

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

  return (
    <AppShell pageBadge="KURUM PROFİLLERİ & İŞ BİRLİĞİ AĞI">
      <main className="w-full max-w-[1280px] mx-auto px-gutter-sm sm:px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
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
