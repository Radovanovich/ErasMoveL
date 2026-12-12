import React from "react";
import Link from "next/link";
import { HelpCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

const FAQS = [
  {
    q: "ErasMoveL üzerinden yapılan çalışma resmî Erasmus+ başvurusu yerine geçer mi?",
    a: "Hayır. ErasMoveL, kurumların proje kurgusunu geliştirmesine, iç tutarlılığı denetlemesine ve ortak bulmasına yardımcı olan bağımsız bir çalışma ortamıdır. Resmî başvurular yalnızca Avrupa Komisyonu'nun Erasmus+ and European Solidarity Corps portalı üzerinden yetkili yasal temsilci onayıyla teslim edilir.",
  },
  {
    q: "KA122-SCH ile KA210 / KA220 projelerinin bütçe ve ortaklık farkı nedir?",
    a: "KA122-SCH tek bir okulun kendi Ulusal Ajansına başvurduğu, katılımcı sayısı ve mesafe bandına dayalı birim maliyetli (unit cost) kısa dönemli hareketlilik projesidir. KA210 (en az 2 Program Ülkesinden 2 kurum; 30.000 € veya 60.000 €) ve KA220 (en az 3 Program Ülkesinden 3 kurum; 120.000 €, 250.000 € veya 400.000 €) ise sabit götürü hibeli (lump sum) ortaklık projeleridir.",
  },
  {
    q: "Haritadaki AB Üyesi Ülkeler ile Programa İlişkili Üçüncü Ülkeler arasındaki fark nedir?",
    a: "27 AB Üyesi Ülke ile 6 Programa İlişkili Üçüncü Ülke (Türkiye, Norveç, İzlanda, Lihtenştayn, Kuzey Makedonya ve Sırbistan) temel Erasmus+ eylemlerinde eşit tam katılımcı statüsündedir. Programa ilişkili olmayan üçüncü ülkeler ise başvuru sahibi olamaz ve yalnızca rehberde açıkça izin verilen eylemlerde koşullu olarak yer alabilir.",
  },
  {
    q: "OID (Organisation ID) kodumu nereden alabilirim?",
    a: "Kurumunuz daha önce OID almadıysa Avrupa Komisyonu'nun EU Login hesabıyla giriş yapılan Erasmus+ and European Solidarity Corps (ORS) sisteminden ücretsiz olarak 'E' harfi ve 8 rakamdan oluşan OID kodunuzu oluşturabilirsiniz.",
  },
  {
    q: "2026 İşbaşı Gözlem (Job Shadowing) kuralında nelere dikkat edilmeli?",
    a: "2026 Program Rehberi kurallarına göre KA122-SCH işbaşı gözlem faaliyetlerinde aynı ev sahibi kurumda aynı mentoru aynı anda en fazla 2 katılımcı gözlemleyebilir. Proje Stüdyosu tutarlılık denetleyicisi bu sınırı otomatik kontrol eder.",
  },
];

export default function HelpAndGuidePage() {
  return (
    <AppShell pageBadge="YARDIM, SSS & KULLANIM REHBERİ">
      <main className="w-full max-w-[920px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-lg flex flex-col gap-gutter-lg">
        <header className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-lg flex flex-col gap-1">
          <div className="flex items-center gap-2 text-light-primary">
            <HelpCircle className="w-5 h-5" />
            <span className="font-mono text-mono-sm uppercase">
              Kullanıcı Rehberi &amp; Destek
            </span>
          </div>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            ErasMoveL Çalışma Rehberi ve Sıkça Sorulan Sorular
          </h1>
          <p className="text-body-sm text-light-on-surface-variant">
            İlk kurum kurulumundan başvuru hazırlık taslağının indirilmesine kadar temel iş akışı ve teknik açıklamalar.
          </p>
        </header>

        {/* Adım Adım Kullanıcı Yolculuğu */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3 text-body-sm">
          <div className="p-4 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-1">
            <span className="font-mono text-mono-sm text-light-primary font-bold">
              01 · Kurum &amp; Ortak Keşfi
            </span>
            <strong className="text-title-md font-title">
              Profil ve Harita Eşleşmesi
            </strong>
            <p className="text-light-on-surface-variant">
              <Link href="/kurulum" className="text-light-primary underline">
                Kurum Profili
              </Link>{" "}
              sayfasından OID ve şehrinizi kaydedin; ardından{" "}
              <Link href="/harita" className="text-light-primary underline">
                Avrupa Haritası
              </Link>{" "}
              üzerinden eylem türüne uygun ortak okulları filtreleyin.
            </p>
          </div>
          <div className="p-4 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-1">
            <span className="font-mono text-mono-sm text-light-secondary font-bold">
              02 · Kural Duyarlı Tasarım
            </span>
            <strong className="text-title-md font-title">
              Proje Stüdyosu Sihirbazı
            </strong>
            <p className="text-light-on-surface-variant">
              <Link href="/studyo" className="text-light-primary underline">
                Proje Stüdyosu
              </Link>{" "}
              içinde eylem kodunu seçin; iş paketlerini, göstergeleri ve bütçe modelini (birim maliyet / sabit hibe) doldurun.
            </p>
          </div>
          <div className="p-4 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-1">
            <span className="font-mono text-mono-sm text-light-tertiary font-bold">
              03 · Ortak İnceleme &amp; Çıktı
            </span>
            <strong className="text-title-md font-title">
              Tutarlılık Denetimi ve Taslak
            </strong>
            <p className="text-light-on-surface-variant">
              <Link href="/gelistirme" className="text-light-primary underline">
                Ortak Geliştirme
              </Link>{" "}
              ekranında görev ve sürüm takibi yapın; kural hatalarını giderip sürümlü başvuru hazırlık taslağını indirin.
            </p>
          </div>
        </section>

        {/* Sıkça Sorulan Sorular */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-headline text-title-lg text-light-on-surface">
            Sıkça Sorulan Sorular
          </h2>
          {FAQS.map((item, idx) => (
            <details
              key={idx}
              open={idx === 0}
              className="group bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-md"
            >
              <summary className="cursor-pointer font-title text-title-md text-light-on-surface list-none flex items-center justify-between gap-2">
                <span>{item.q}</span>
                <span className="font-mono text-mono-sm text-light-primary">
                  +
                </span>
              </summary>
              <p className="pt-2 mt-2 border-t border-light-outline-variant text-body-sm text-light-on-surface-variant">
                {item.a}
              </p>
            </details>
          ))}
        </section>
      </main>
    </AppShell>
  );
}
