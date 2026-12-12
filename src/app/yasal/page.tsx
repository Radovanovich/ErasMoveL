import React from "react";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function LegalAndPrivacyPage() {
  return (
    <AppShell pageBadge="GİZLİLİK, KOŞULLAR & GÖRSEL KAYNAKÇASI">
      <main className="w-full max-w-[920px] mx-auto px-gutter-sm sm:px-gutter-md py-gutter-lg flex flex-col gap-gutter-md">
        <header className="bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-gutter-lg flex flex-col gap-1">
          <div className="flex items-center gap-2 text-light-primary">
            <ShieldCheck className="w-5 h-5" />
            <span className="font-mono text-mono-sm uppercase">
              Şeffaflık, KVKK / GDPR ve Telif Notları
            </span>
          </div>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Gizlilik İlkeleri, Kullanım Koşulları ve Kaynak Beyanı
          </h1>
        </header>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-gutter-lg flex flex-col gap-4 text-body-md text-light-on-surface">
          <section className="flex flex-col gap-1">
            <h2 className="font-headline text-title-lg text-light-primary">
              1. Resmî Kurumlarla İlişki ve Sorumluluk Sınırı
            </h2>
            <p className="text-body-sm text-light-on-surface-variant">
              <strong>ErasMoveL</strong>, eğitim kurumlarının ve gençlik kuruluşlarının proje taslaklarını yapılandırmasını kolaylaştıran bağımsız bir hazırlık yazılımıdır. Avrupa Komisyonu, Avrupa Eğitim ve Kültür Yürütme Ajansı (EACEA) veya Türkiye Ulusal Ajansı ile resmî bir bağlılığı yoktur. Sistemdeki otomatik tutarlılık kontrolleri ve bütçe hesaplamaları yardımcı niteliktedir; hiçbir koşulda uygunluk onayı veya hibe kazanımı garantisi teşkil etmez.
            </p>
          </section>

          <section className="flex flex-col gap-1 pt-3 border-t border-light-outline-variant">
            <h2 className="font-headline text-title-lg text-light-primary">
              2. Konum Gizliliği ve Kişisel Verilerin Korunması (KVKK &amp; GDPR)
            </h2>
            <p className="text-body-sm text-light-on-surface-variant">
              Uygulama, tarayıcı Geolocation API üzerinden <strong>izinsiz anlık konum toplamaz</strong>. Harita üzerindeki kurum işaretçisi yalnızca Kurum Profili ekranında kullanıcının kendi beyan ettiği şehir koordinatını kullanır. Harita ve kurum rehberindeki örnek kayıtlar gerçek kişi veya kurumlara ait canlı iletişim verisiymiş gibi sunulmaz; açıkça <em>Örnek Demo Verisi</em> etiketiyle işaretlenir.
            </p>
          </section>

          <section className="flex flex-col gap-1 pt-3 border-t border-light-outline-variant">
            <h2 className="font-headline text-title-lg text-light-primary">
              3. Harita Verisi ve Giriş Ekranı Görsel Kaynakçası
            </h2>
            <ul className="list-disc pl-5 text-body-sm text-light-on-surface-variant flex flex-col gap-1">
              <li>
                <strong>Harita Sınır Verisi:</strong> Harita poligonları, izleme çerezi veya ücretli harita API anahtarı gerektirmeyen kamu malı <em>Natural Earth (1:50m) / world-atlas TopoJSON</em> coğrafi veri kümesinden istemci tarafında üretilmektedir.
              </li>
              <li>
                <strong>Giriş Ekranı Fotoğraf Şeridi Lisans Notu:</strong> Karşılama ekranındaki dikey fotoğraf şeridinde yer alan 8 görsel (<code>/public/cascade/*.jpg</code>), tasarım referans paketinden (Stitch AIDA prototip çıktısı) birebir korunarak yerel önbelleğe alınmıştır. Bu görsellerin orijinal üretim/stok lisansı haricî referans paketinde açıkça belirtilmediğinden, ticari veya kamuya açık yayına geçmeden önce kurumun kendi telif-onaylı Erasmus+ etkinlik fotoğraflarıyla veya açık lisanslı (CC0 / kurumsal arşiv) görsellerle lisans doğrulamasının yapılması gerekir.
              </li>
            </ul>
          </section>
        </article>
      </main>
    </AppShell>
  );
}
