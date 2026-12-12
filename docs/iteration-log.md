# ErasMoveL — 50 Geliştirme Döngüsü Kayıt Defteri (`iteration-log.md`)

> **Şeffaflık İlkesi:** Her döngüdeki 10 uzmanlık rolü gerçek insan uzmanlar değil, **yapay zekâ destekli inceleme perspektifleridir**. İlgisiz roller `Uygulanamaz` olarak işaretlenmiştir. Gerçekte tamamlanmayan işler `Tamamlandı` gibi gösterilmemiştir.

---

## Grup 1: Araştırma ve Ürün Temeli (Döngü 1–10)

### Döngü 1 — Kaynak Stratejisi ve 100 Kaynak Seçim Yöntemi
- **Hedef:** Trafik/tıklanma iddiası olmadan otorite, güncellik ve konu ilgisine dayalı kaynak seçim stratejisi belirlemek.
- **Değiştirilen Dosyalar/Kararlar:** `docs/research/source-register.md`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: AB Komisyonu, EACEA ve Ulusal Ajans hiyerarşisi doğrulandı.
  2. Eğitim Projeleri Uzmanı: ESEP, EPALE ve SALTO ağları listeye eklendi.
  3. Ürün Yöneticisi: Doğrulanabilir kaynak önceliği sabitlendi.
  4. UX ve Servis Tasarımcısı: Uygulanamaz — yalnızca araştırma yöntemi tanımlandı.
  5. Erişilebilirlik/i18n Uzmanı: Uygulanamaz — kod/arayüz değişikliği yok.
  6. Next.js/TS Mühendisi: Uygulanamaz — kod değişikliği yok.
  7. Firebase/Veri Mühendisi: Uygulanamaz — veri şeması değişikliği yok.
  8. Güvenlik/Gizlilik Mühendisi: Giriş gerektiren/korumalı sayfalara erişmeme kuralı konuldu.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz — harita değişikliği yok.
  10. Kalite/Performans/Yayınlama Mühendisi: Yöntem şeffaflığı onaylandı.
- **Bulunan Sorunlar:** Web sitelerinin gerçek tıklanma verileri kamuya açık değil.
- **Yapılan Düzeltmeler:** Otorite ve güncellik esaslı 8 katmanlı seçim yöntemi belgelendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#1, #2, #15).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Eylem türü ve çağrı yılı bazında kaynak envanteri oluşturmak.

### Döngü 2 — Eylem Türü ve Çağrı Yılı Bazında Kaynak Envanteri
- **Hedef:** 100 kaynak hedefi için AB Komisyonu, 33 Program Ülkesi Ulusal Ajansı ve sektör portallarını doğrulamak.
- **Değiştirilen Dosyalar/Kararlar:** `docs/research/source-register.md`, `src/lib/erasmus/national-agencies.ts`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: 69 resmî kaynak/kural web aramasıyla doğrulandı; 31 alt PDF `Doğrulama Bekleyen` işaretlendi.
  2. Eğitim Projeleri Uzmanı: Okul, yetişkin ve gençlik portalları kapsandı.
  3. Ürün Yöneticisi: Çekirdek kural seti için yeterli kapsama ulaşıldı.
  4. UX ve Servis Tasarımcısı: Uygulanamaz — envanter çalışması.
  5. Erişilebilirlik/i18n Uzmanı: Uygulanamaz.
  6. Next.js/TS Mühendisi: `NATIONAL_AGENCIES_DIRECTORY` veri yapısı doğrulandı.
  7. Firebase/Veri Mühendisi: Uygulanamaz.
  8. Güvenlik/Gizlilik Mühendisi: Korumalı portallara giriş denenmedi.
  9. Harita/Ortak Çalışma Mühendisi: 33 ülke kodu harita verisiyle eşleştirildi.
  10. Kalite/Performans/Yayınlama Mühendisi: 69/100 dürüstçe raporlandı.
- **Bulunan Sorunlar:** Kalan 31 sektörel PDF şablonu tekil indirilip satır satır okunmadı.
- **Yapılan Düzeltmeler:** 69 doğrulanan + 31 doğrulama bekleyen ayrımı kayıt altına alındı.
- **Kullanılan Kaynaklar:** `source-register.md` (#1–#69).
- **Durum:** Kısmen Tamamlandı (69/100 kaynak doğrulandı, 31 kaynak doğrulama bekliyor)
- **Sonraki Hedef:** ZIP arayüzü ve ürün akışlarını incelemek.

### Döngü 3 — Mevcut ZIP Arayüzü ve Ürün Akışlarının İncelenmesi
- **Hedef:** Stitch ZIP tasarım ekranlarını inceleyip eksik ürün yolculuklarını belirlemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/page.tsx`, `src/app/studyo/page.tsx`, `src/app/harita/page.tsx`, `src/app/gelistirme/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: ZIP'teki basit form alanlarının eylem kurallarıyla genişletilmesi gerektiği saptandı.
  2. Eğitim Projeleri Uzmanı: İhtiyaç, gösterge ve yaygınlaştırma adımları eklendi.
  3. Ürün Yöneticisi: Eksik 7 tamamlayıcı sayfa (`/kurulum`, `/ortaklar`, `/mesajlar`, `/bildirimler`, `/ayarlar`, `/yardim`, `/yasal`) belirlendi.
  4. UX ve Servis Tasarımcısı: Şelale fotoğraf şeridi ve ambient renk bulutu korundu.
  5. Erişilebilirlik/i18n Uzmanı: Sabit yükseklik yalnızca giriş ekranına sınırlandı.
  6. Next.js/TS Mühendisi: ASCII güvenli rotalar (`/studyo`) kurgulandı.
  7. Firebase/Veri Mühendisi: Uygulanamaz — inceleme aşaması.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Harita ve ortak tuval ayrı rotalara bölündü.
  10. Kalite/Performans/Yayınlama Mühendisi: Tasarım referansları kaydedildi.
- **Bulunan Sorunlar:** ZIP dosyasında `ErasMove` ve `EuroCraft` adları vardı.
- **Yapılan Düzeltmeler:** Tüm marka adları `ErasMoveL` olarak planlandı.
- **Kullanılan Kaynaklar:** Stitch ZIP referansı.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Marka ve tasarım ilkelerini sabitlemek.

### Döngü 4 — Marka ve Tasarım İlkelerinin Sabitlenmesi
- **Hedef:** Tüm başlık, tarayıcı sekmesi, logo ve bileşenlerde `ErasMoveL` yazımını ve tutarlı görsel dili sabitlemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/components/brand/BrandLogo.tsx`, `src/app/layout.tsx`, `tailwind.config.ts`, `src/app/globals.css`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Uygulanamaz — görsel kimlik aşaması.
  2. Eğitim Projeleri Uzmanı: Uygulanamaz.
  3. Ürün Yöneticisi: Tek marka kimliği (`ErasMoveL`) onaylandı.
  4. UX ve Servis Tasarımcısı: Mor/macenta/camgöbeği eğitim paleti ve `lucide-react` ikon seti sabitlendi.
  5. Erişilebilirlik/i18n Uzmanı: `prefers-reduced-motion` desteği `globals.css` içine eklendi.
  6. Next.js/TS Mühendisi: `BrandLogo` yeniden kullanılabilir bileşeni yazıldı.
  7. Firebase/Veri Mühendisi: Uygulanamaz.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Eski `EuroCraft`/`ErasMove` metinleri tarandı ve sıfırlandı.
- **Bulunan Sorunlar:** Başlangıçta logo ve alt metinler farklı sayfalarda tutarsızdı.
- **Yapılan Düzeltmeler:** Ortak `BrandLogo` ve `AppShell` ile tekilleştirildi.
- **Kullanılan Kaynaklar:** İç tasarım sistemi.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Kullanıcı türleri, kurumlar ve ana yolculukları belirlemek.

### Döngü 5 — Kullanıcı Türleri, Kurumlar, Roller ve Ana Yolculuklar
- **Hedef:** Koordinatör, ortak kurum temsilcisi ve katılımcı profilleri ile uçtan uca akışları tanımlamak.
- **Değiştirilen Dosyalar/Kararlar:** `src/context/ErasMoveLContext.tsx`, `src/app/kurulum/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Başvuru sahibi koordinatör, tam ortak ve ev sahibi ortak rolleri ayrıldı.
  2. Eğitim Projeleri Uzmanı: Öğretmen, öğrenci, gençlik çalışanı ve yönetici profilleri eklendi.
  3. Ürün Yöneticisi: Giriş → Kurulum → Stüdyo → Harita → Ortak Geliştirme yolculuğu bağlandı.
  4. UX ve Servis Tasarımcısı: İlk kurulum (`/kurulum`) adım adım sadeleştirildi.
  5. Erişilebilirlik/i18n Uzmanı: Form etiketleri `<label>` ile eşlendi.
  6. Next.js/TS Mühendisi: `InstitutionProfile` ve `PartnerRole` tipleri tanımlandı.
  7. Firebase/Veri Mühendisi: Profil verisi Firestore kullanıcı dokümanına bağlandı.
  8. Güvenlik/Gizlilik Mühendisi: Kişisel veri yalnızca gerekli alanlarla sınırlandı.
  9. Harita/Ortak Çalışma Mühendisi: Kurum konumu ortaklık duyurularıyla ilişkilendirildi.
  10. Kalite/Performans/Yayınlama Mühendisi: Varsayılan başlangıç profili sağlandı.
- **Bulunan Sorunlar:** Kurum OID alanı olmayan kullanıcılar için ilk kurulum akışı eksikti.
- **Yapılan Düzeltmeler:** `/kurulum` sayfası eklendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#8, #68, #69).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Gerçek, demo ve doğrulanmamış veri durumlarını ayırmak.

### Döngü 6 — Gerçek, Demo ve Doğrulanmamış Verilerin Ayrılması
- **Hedef:** Uygulamada hiçbir demo verisinin gerçek canlı veri gibi sunulmasını önlemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/lib/erasmus/demo-data.ts`, `src/app/harita/page.tsx`, `src/components/map/MiniEuropeMapCard.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: 2027 kuralları `needs_official_verification` olarak işaretlendi.
  2. Eğitim Projeleri Uzmanı: Örnek duyuruların eğitim amaçlı demo olduğu açıklandı.
  3. Ürün Yöneticisi: Demo ve kullanıcı tarafından eklenen gerçek ilanlar ayrıldı.
  4. UX ve Servis Tasarımcısı: Kartlarda `DEMO` rozeti görünür kılındı.
  5. Erişilebilirlik/i18n Uzmanı: Rozetler renk + metin ile sunuldu.
  6. Next.js/TS Mühendisi: `isDemoData: boolean` alanı veri modeline eklendi.
  7. Firebase/Veri Mühendisi: Kullanıcı ilanları ayrı Firestore/yerel anahtarda tutuldu.
  8. Güvenlik/Gizlilik Mühendisi: Sahte canlı konum veya uydurma kullanıcı konumu gösterilmedi.
  9. Harita/Ortak Çalışma Mühendisi: Harita lejandı ve sayaçları demo etiketini korur.
  10. Kalite/Performans/Yayınlama Mühendisi: Veri dürüstlüğü doğrulandı.
- **Bulunan Sorunlar:** İlk örnek ilanlar kullanıcı tarafından gerçek sanılabilirdi.
- **Yapılan Düzeltmeler:** `isDemoData` bayrağı ve belirgin etiket eklendi.
- **Kullanılan Kaynaklar:** İç ürün gereksinimi.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Ürün kapsamı ve ilk sürüm sınırlarını tanımlamak.

### Döngü 7 — Ürün Kapsamı ve İlk Sürüm Sınırlarının Tanımlanması
- **Hedef:** ErasMoveL'in resmî başvuru otoritesi değil, başvuru hazırlık ve ortaklık çalışma yardımcısı olduğunu sabitlemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/studyo/page.tsx`, `src/app/yardim/page.tsx`, `src/app/yasal/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Nihai başvurunun yalnızca AB komisyonu e-form/TURNA üzerinden yapıldığı belirtildi.
  2. Eğitim Projeleri Uzmanı: Sistemin kalite geliştirici rolü vurgulandı.
  3. Ürün Yöneticisi: İlk sürüm kapsamı 4 ana eylem (`KA122-SCH`, `KA210-SCH`, `KA220-SCH`, `KA210-YOU`) ile sınırlandı.
  4. UX ve Servis Tasarımcısı: Uyarı kutuları abartısız ve net tutuldu.
  5. Erişilebilirlik/i18n Uzmanı: Uygulanamaz — kapsam kararı.
  6. Next.js/TS Mühendisi: Uygulanamaz.
  7. Firebase/Veri Mühendisi: Uygulanamaz.
  8. Güvenlik/Gizlilik Mühendisi: Yasal sorumluluk sınırı eklendi.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Kapsam dışı yükseköğretim/EWP modülleri ayrı tutuldu.
- **Bulunan Sorunlar:** Kullanıcılar çıktıyı doğrudan resmî form sanabilirdi.
- **Yapılan Düzeltmeler:** Her çıktıda ve Adım 05'te açık uyarı şeridi eklendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#8, #16, #65).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Ürün sözlüğü ve Türkçe metin tutarlılığını kurmak.

### Döngü 8 — Ürün Sözlüğü ve Türkçe Metin Tutarlılığı
- **Hedef:** Doğal, kısa, profesyonel Türkçe terimler ve ileride çok dilli çeviriye uygun yapı kurmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/context/ErasMoveLContext.tsx`, `src/components/layout/AppShell.tsx`, `src/app/ayarlar/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: OID, İş Paketi (WP), Sabit Götürü Hibe (Lump Sum), Birim Maliyet terimleri standartlaştırıldı.
  2. Eğitim Projeleri Uzmanı: İhtiyaç analizi, yaygınlaştırma (OER), sürdürülebilirlik terimleri doğrulandı.
  3. Ürün Yöneticisi: TR/EN dil değiştirici aktif edildi.
  4. UX ve Servis Tasarımcısı: Yapay zekâ klişe ifadeleri temizlendi.
  5. Erişilebilirlik/i18n Uzmanı: `locale` bağlamı üzerinden çeviri anahtarı yapısı kuruldu.
  6. Next.js/TS Mühendisi: `Locale = "TR" | "EN"` tipi eklendi.
  7. Firebase/Veri Mühendisi: Uygulanamaz.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Harita filtre etiketleri Türkçeleştirildi.
  10. Kalite/Performans/Yayınlama Mühendisi: Tutarsız terimler elendi.
- **Bulunan Sorunlar:** Bazı teknik terimler karışık İngilizce/Türkçe kalmıştı.
- **Yapılan Düzeltmeler:** Tutarlı Türkçe karşılıklar + parantez içi resmî kısaltmalar kullanıldı.
- **Kullanılan Kaynaklar:** `source-register.md` (#15, #67).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Kaynak kayıt biçimini ve iddia-kaynak bağlantısını uygulamak.

### Döngü 9 — Kaynak Kayıt Biçimi ve İddia-Kaynak Bağlantısı
- **Hedef:** Kural motorundaki her teknik kuralı kaynak URL ve doğrulama tarihiyle eşleştirmek.
- **Değiştirilen Dosyalar/Kararlar:** `src/lib/erasmus/rules.ts`, `src/app/kaynaklar/page.tsx`, `docs/research/source-register.md`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: `SourceMeta` (`versionLabel`, `sourceUrl`, `verifiedAt`, `verificationState`) her kurala eklendi.
  2. Eğitim Projeleri Uzmanı: Ölçüt puanları kaynakla ilişkilendirildi.
  3. Ürün Yöneticisi: Stüdyo sol panelinde aktif kural sürüm rozeti gösterildi.
  4. UX ve Servis Tasarımcısı: Kaynak bağlantıları yeni sekmede güvenli açılır (`rel="noopener noreferrer"`).
  5. Erişilebilirlik/i18n Uzmanı: Dış bağlantı ikonu etiketlendi.
  6. Next.js/TS Mühendisi: `CALL_SOURCES` sözlüğü tip güvenli kuruldu.
  7. Firebase/Veri Mühendisi: Uygulanamaz.
  8. Güvenlik/Gizlilik Mühendisi: Harici linklerde `noopener noreferrer` uygulandı.
  9. Harita/Ortak Çalışma Mühendisi: Ülke kategorileri `#4` kaynağına bağlandı.
  10. Kalite/Performans/Yayınlama Mühendisi: Kaynaksız kural bırakılmadı.
- **Bulunan Sorunlar:** Eski yaklaşımda kurallar sabit metin olarak gömülüydü.
- **Yapılan Düzeltmeler:** Sürümlü `SourceMeta` yapısı uygulandı.
- **Kullanılan Kaynaklar:** `source-register.md` (#2, #4, #15).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Araştırma bulgularını ürün kararlarına dönüştürmek.

### Döngü 10 — Araştırma Bulgularının Ürün Kararlarına Dönüştürülmesi
- **Hedef:** Kaynak araştırmasından çıkan ayrımları (KA122 vs KA210 vs KA220, OID vs PIC, ESEP/Otlas) mimari kararlara dönüştürmek.
- **Değiştirilen Dosyalar/Kararlar:** `docs/architecture-decisions.md`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: 4 eylemin tek form olamayacağı kararı mimariye işlendi.
  2. Eğitim Projeleri Uzmanı: Kalite standartları kontrol listesine dönüştürüldü.
  3. Ürün Yöneticisi: ADR-01..ADR-06 kararları onaylandı.
  4. UX ve Servis Tasarımcısı: Adım 01–05 akışı bu kararlara göre şekillendi.
  5. Erişilebilirlik/i18n Uzmanı: Uygulanamaz.
  6. Next.js/TS Mühendisi: Modüler klasör yapısı (`src/lib/erasmus/*`) sabitlendi.
  7. Firebase/Veri Mühendisi: Oda tabanlı eşitleme kararı alındı.
  8. Güvenlik/Gizlilik Mühendisi: Sunucu tarafı YZ kararı ADR-03 olarak kaydedildi.
  9. Harita/Ortak Çalışma Mühendisi: 3 kategori harita kararı ADR-05 oldu.
  10. Kalite/Performans/Yayınlama Mühendisi: Taşınabilir `standalone` karar alındı.
- **Bulunan Sorunlar:** Kararlar yalnızca kod içinde dağınıktı.
- **Yapılan Düzeltmeler:** `docs/architecture-decisions.md` oluşturuldu.
- **Kullanılan Kaynaklar:** `source-register.md` (#1–#69).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Eylem türü ve çağrı yılına bağlı şablon mimarisini kurmak.

---

## Grup 2: Erasmus+ Proje Modeli ve Teknik Doğruluk (Döngü 11–20)

### Döngü 11 — Eylem Türüne ve Çağrı Yılına Bağlı Şablon Mimarisi
- **Hedef:** `KA122-SCH`, `KA210-SCH`, `KA220-SCH`, `KA210-YOU` için ayrı şablon ve süre/bütçe kuralları yüklemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/lib/erasmus/rules.ts`, `src/app/studyo/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Her eylem için min/max ay, ortaklık kuralı ve bütçe modeli ayrıldı.
  2. Eğitim Projeleri Uzmanı: Sektöre özgü faaliyet/WP ön ekleri (`FA` vs `WP`) ayrıldı.
  3. Ürün Yöneticisi: Eylem değiştiğinde şablon sıfırlama güvenli hale getirildi.
  4. UX ve Servis Tasarımcısı: 4 kartlı görsel eylem seçici tasarlandı.
  5. Erişilebilirlik/i18n Uzmanı: `aria-pressed` ile seçili kart bildirildi.
  6. Next.js/TS Mühendisi: `getActionRuleSpec(code, year)` fonksiyonu yazıldı.
  7. Firebase/Veri Mühendisi: Şablon sürümü taslağa kaydedildi.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Birim kurallar derlemede doğrulandı.
- **Bulunan Sorunlar:** Önceki tasarımda tüm eylemlere aynı süre aralığı uygulanıyordu.
- **Yapılan Düzeltmeler:** Eyleme özel süre aralıkları (KA122: 6–18 ay, KA210: 6–24 ay, KA220: 12–36 ay) tanımlandı.
- **Kullanılan Kaynaklar:** `source-register.md` (#2, #61, #62, #63).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Proje kimliği, ihtiyaç, amaç, hedef grup ve faaliyet alanlarını modellemek.

### Döngü 12 — Proje Kimliği, İhtiyaç, Amaç, Hedef Grup ve Faaliyet Alanları
- **Hedef:** Stüdyo Adım 02'de kanıta dayalı ihtiyaç analizi, ölçülebilir hedefler, hedef kitle ve metodoloji alanlarını kurmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/lib/erasmus/consistency.ts`, `src/app/studyo/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Başvuru formu mantığına uygun metin alanları açıldı.
  2. Eğitim Projeleri Uzmanı: İhtiyaç-hedef-faaliyet tutarlılığı sağlandı.
  3. Ürün Yöneticisi: Zorunlu alanlar mantıklı adımlara bölündü.
  4. UX ve Servis Tasarımcısı: Yeterli satır yüksekliğine sahip temiz `textarea` düzeni kuruldu.
  5. Erişilebilirlik/i18n Uzmanı: Her alan etiketlendi.
  6. Next.js/TS Mühendisi: `ProjectPreparationDraft` arayüzü güncellendi.
  7. Firebase/Veri Mühendisi: Alanlar otomatik kaydedildi.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Boş alan kalitesi denetlendi.
- **Bulunan Sorunlar:** İlk taslakta yalnızca başlık ve özet vardı.
- **Yapılan Düzeltmeler:** Ayrı ihtiyaç, hedef, metodoloji ve hedef yaş alanları eklendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#2, #60, #67).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** İş paketleri, görevler, sorumlular ve takvim ilişkilerini kurmak.

### Döngü 13 — İş Paketleri, Görevler, Sorumlular ve Takvim İlişkileri
- **Hedef:** Her iş paketini lider ülke, başlangıç/bitiş ayı, ölçülebilir göstergeler ve bütçe payı (%) ile bağlamak.
- **Değiştirilen Dosyalar/Kararlar:** `src/lib/erasmus/consistency.ts`, `src/app/studyo/page.tsx`, `src/app/gelistirme/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: WP takviminin proje toplam süresini aşmaması kuralı eklendi.
  2. Eğitim Projeleri Uzmanı: Her WP için ölçülebilir çıktı/gösterge alanı zorunlu kılındı.
  3. Ürün Yöneticisi: Yeni WP ekleme ve düzenleme akışı açıldı.
  4. UX ve Servis Tasarımcısı: Görev ve son tarihler `/gelistirme` ile senkronize edildi.
  5. Erişilebilirlik/i18n Uzmanı: Sayısal girdilerde min/max tanımlandı.
  6. Next.js/TS Mühendisi: `DraftWorkPackageEntry` tipi yazıldı.
  7. Firebase/Veri Mühendisi: Görev tamamlama durumu Firestore ile eşitlendi.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Lider ülke kodu ortaklarla bağlandı.
  10. Kalite/Performans/Yayınlama Mühendisi: Ay sınırı kontrolleri doğrulandı.
- **Bulunan Sorunlar:** İş paketleri ile toplam proje ayı arasında bağ yoktu.
- **Yapılan Düzeltmeler:** `endMonth > durationMonths` kontrolü eklendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#3, #63).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Ortak kurum ve uygun ülke kategorilerini sürümlü tasarlamak.

### Döngü 14 — Ortak Kurum ve Uygun Ülke Kategorilerinin Sürümlü Tasarımı
- **Hedef:** 33 Program Ülkesini AB üyesi ve ilişkili üçüncü ülke olarak ayırıp, eyleme göre ortaklık uygunluğunu denetlemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/lib/erasmus/rules.ts`, `src/app/studyo/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: `evaluateCountryEligibility` fonksiyonu 3 kategoriyi (AB, İlişkili 3. Ülke, Diğer) ayırdı.
  2. Eğitim Projeleri Uzmanı: Ortakların tamamlayıcı görev alanları eklendi.
  3. Ürün Yöneticisi: OID kodu girişi ve silme/ekleme akışı kuruldu.
  4. UX ve Servis Tasarımcısı: Ortak kartlarında ülke kategorisi açıkça gösterildi.
  5. Erişilebilirlik/i18n Uzmanı: Select ve form etiketleri erişilebilir yapıldı.
  6. Next.js/TS Mühendisi: `ERASMUS_COUNTRIES` sabitleri yazıldı.
  7. Firebase/Veri Mühendisi: Ortak listesi oda verisiyle eşitlendi.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Haritadaki renk kategorileriyle birebir eşlendi.
  10. Kalite/Performans/Yayınlama Mühendisi: KA122 tek başvuru vs KA210/220 çok ortak kuralı doğrulandı.
- **Bulunan Sorunlar:** Önceki tasarımda tüm ülkeler tek grup sanılıyordu.
- **Yapılan Düzeltmeler:** AB Üyesi ve İlişkili Üçüncü Ülke ayrımı yapıldı.
- **Kullanılan Kaynaklar:** `source-register.md` (#4, #5, #45–#49).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Bütçe yaklaşımını eylem türüne özel yapılandırmak.

### Döngü 15 — Bütçe Yaklaşımının Eylem Türüne Özel Yapılandırılması
- **Hedef:** KA122 için birim maliyet + yeşil seyahat hesaplayıcısı; KA210/KA220 için sabit götürü hibe (Lump Sum) basamakları kurmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/lib/erasmus/consistency.ts`, `src/app/studyo/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: KA210 (30k/60k EUR) ve KA220 (120k/250k/400k EUR) basamakları, KA122 için seyahat + bireysel + kurumsal destek kalemleri ayrıldı.
  2. Eğitim Projeleri Uzmanı: Bütçe gerekçesi alanı eklendi.
  3. Ürün Yöneticisi: Kaynak bağlamlı bütçe gerekçesi yardımcısı eklendi.
  4. UX ve Servis Tasarımcısı: Kalem kalem özet tablosu oluşturuldu.
  5. Erişilebilirlik/i18n Uzmanı: Para birimi formatı (`tr-TR`) standartlaştırıldı.
  6. Next.js/TS Mühendisi: `calculateKa122EstimatedTotalEur` fonksiyonu yazıldı.
  7. Firebase/Veri Mühendisi: Bütçe parametreleri taslağa kaydedildi.
  8. Güvenlik/Gizlilik Mühendisi: Kesin hibe taahhüdü vermeyen tahmin etiketi konuldu.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: WP toplam %100 kontrolü doğrulandı.
- **Bulunan Sorunlar:** KA122 ile KA220 aynı bütçe ekranını kullanamazdı.
- **Yapılan Düzeltmeler:** `spec.budgetModel === "lump_sum"` vs `"unit_cost"` ayrımı yapıldı.
- **Kullanılan Kaynaklar:** `source-register.md` (#7, #58, #59, #61).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Göstergeler, etki, yaygınlaştırma ve sürdürülebilirlik alanlarını eklemek.

### Döngü 16 — Göstergeler, Etki, Yaygınlaştırma ve Sürdürülebilirlik Alanları
- **Hedef:** Açık Eğitim Kaynakları (OER), yaygınlaştırma kanalları (eTwinning/EPALE) ve proje sonrası kurumsal sürdürülebilirlik alanlarını eklemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/studyo/page.tsx`, `src/app/gelistirme/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Etki ve paylaşım değerlendirme ölçütüne doğrudan karşılık oluşturuldu.
  2. Eğitim Projeleri Uzmanı: Sosyal medya dışı kurumsal kalıcılık ve açık lisanslama vurgulandı.
  3. Ürün Yöneticisi: Hem Stüdyo hem Ortak Geliştirme Tuvalinde düzenlenebilir yapıldı.
  4. UX ve Servis Tasarımcısı: Yan yana karşılaştırmalı kart düzeni kuruldu.
  5. Erişilebilirlik/i18n Uzmanı: Etiketler netleştirildi.
  6. Next.js/TS Mühendisi: `disseminationPlan` ve `sustainabilityPlan` alanları bağlandı.
  7. Firebase/Veri Mühendisi: Eş zamanlı düzenlemeye açıldı.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** Yaygınlaştırma ve sürdürülebilirlik ayrı alanlar değildi.
- **Yapılan Düzeltmeler:** İki ayrı zorunlu alan ve değerlendirme kontrolü eklendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#6, #50, #52, #60).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Risk ve kalite güvence alanlarını eklemek.

### Döngü 17 — Risk ve Kalite Güvence Alanları
- **Hedef:** Hareketlilik iptali, ortak çekilmesi, bütçe sapması ve kalite izleme önlemleri için risk yönetimi alanı eklemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/studyo/page.tsx`, `src/lib/erasmus/consistency.ts`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Kalite ve yönetim ölçütüyle hizalandı.
  2. Eğitim Projeleri Uzmanı: Yedek çevrimiçi hareketlilik ve mentorluk riskleri tanımlandı.
  3. Ürün Yöneticisi: Dışa aktarım şablonuna dahil edildi.
  4. UX ve Servis Tasarımcısı: Adım 02/05 akışına yerleştirildi.
  5. Erişilebilirlik/i18n Uzmanı: Alan etiketlendi.
  6. Next.js/TS Mühendisi: `riskMitigation` alanı eklendi.
  7. Firebase/Veri Mühendisi: Taslakla eşitlendi.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Eksik risk metni uyarı üretir hale getirildi.
- **Bulunan Sorunlar:** Risk ve kalite önlemleri alanı yoktu.
- **Yapılan Düzeltmeler:** `riskMitigation` ve tutarlılık kontrolü eklendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#60, #67).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Doğrulanmamış veya eksik kaynaklar için uyarı durumları oluşturmak.

### Döngü 18 — Doğrulanmamış veya Eksik Kaynaklar İçin Uyarı Durumları
- **Hedef:** 2027 çağrısı seçildiğinde arayüzde uyarı göstermek ve YZ servisinin kesin uygunluk/bütçe uydurmasını engellemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/studyo/page.tsx`, `src/app/api/ai/generate-project/route.ts`, `src/app/kaynaklar/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: 2027 resmî rehberi yayınlanmadığı için `needs_official_verification` kilidi konuldu.
  2. Eğitim Projeleri Uzmanı: Eksik bilginin ne olduğu kullanıcıya açıkça yazıldı.
  3. Ürün Yöneticisi: Kullanıcı 2027'de yalnızca ön hazırlık yapabileceğini görür.
  4. UX ve Servis Tasarımcısı: Kehribar renkli net uyarı kutusu tasarlandı.
  5. Erişilebilirlik/i18n Uzmanı: İkon + kalın metin ile erişilebilir kılındı.
  6. Next.js/TS Mühendisi: Sunucu API'sinde `422/400` veya kontrollü blok uygulandı.
  7. Firebase/Veri Mühendisi: Uygulanamaz.
  8. Güvenlik/Gizlilik Mühendisi: Halüsinasyonla yanlış hibe kuralı üretimi engellendi.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Test edildi.
- **Bulunan Sorunlar:** 2027 çağrısında YZ eski veriyi güncel gibi sunabilirdi.
- **Yapılan Düzeltmeler:** Sunucu tarafı doğrulama kilidi eklendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#2, #70–#81).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Proje tutarlılık kontrolünü ve eksik alanları göstermek.

### Döngü 19 — Proje Tutarlılık Kontrolü ve Eksik Alanların Gösterilmesi
- **Hedef:** Hedefler, WP'ler, bütçe payları (%100), ortak sayısı/ülke sayısı ve eşzamanlı iş başı gözlemci (azami 2) kontrollerini çalıştırmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/lib/erasmus/consistency.ts`, `src/app/studyo/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: KA210 için min 2 ülke/kurum, KA220 için min 3 ülke/kurum kontrolü eklendi.
  2. Eğitim Projeleri Uzmanı: Boş ihtiyaç/hedef/yaygınlaştırma uyarısı eklendi.
  3. Ürün Yöneticisi: Üst özet şeridinde anlık hata ve uyarı sayacı gösterildi.
  4. UX ve Servis Tasarımcısı: Hata/Uyarı/Uygun renk ve ikon ayrımı kuruldu.
  5. Erişilebilirlik/i18n Uzmanı: İkon yanında açıklayıcı metin verildi.
  6. Next.js/TS Mühendisi: `runConsistencyChecks(draft)` saf fonksiyonu yazıldı.
  7. Firebase/Veri Mühendisi: Uygulanamaz.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Tüm eylemler için doğrulandı.
- **Bulunan Sorunlar:** Eksik alanlar yalnızca çıktı aşamasında fark ediliyordu.
- **Yapılan Düzeltmeler:** Canlı üst durum çubuğu ve Adım 05 kontrol listesi eklendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#2, #61–#63).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Hazırlık taslağı ile resmî başvuru formu ayrımını uygulamak.

### Döngü 20 — Hazırlık Taslağı ile Resmî Başvuru Formu Ayrımı
- **Hedef:** Arayüzde ve dışa aktarılan tüm dosyalarda çıktının *"Başvuru Hazırlık Taslağı"* olduğunu açıkça belirtmek.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/studyo/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Resmî e-form yerine geçmediği vurgulandı.
  2. Eğitim Projeleri Uzmanı: Şablon sürümü ve kaynak URL'si başlığa eklendi.
  3. Ürün Yöneticisi: Kullanıcı beklentisi doğru yönetildi.
  4. UX ve Servis Tasarımcısı: Adım 05 üstünde belirgin uyarı bannerı konuldu.
  5. Erişilebilirlik/i18n Uzmanı: Semantik başlık hiyerarşisi korundu.
  6. Next.js/TS Mühendisi: JSON çıktısında `APPLICATION_PREPARATION_DRAFT_NOT_OFFICIAL_FORM` alanı eklendi.
  7. Firebase/Veri Mühendisi: Uygulanamaz.
  8. Güvenlik/Gizlilik Mühendisi: Yanıltıcı resmîyet iddiası önlendi.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** İlk JSON/MD başlıklarında resmî form uyarısı yeterince belirgin değildi.
- **Yapılan Düzeltmeler:** Tüm formatlara (`.doc`, `print`, `.md`, `.json`) uyarı başlığı eklendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#8, #65).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** ZIP tasarımının ErasMoveL markasına uyarlanmasını tamamlamak.

---

## Grup 3: Tasarım, Çalışma Alanı ve Harita (Döngü 21–30)

### Döngü 21 — ZIP Tasarımının ErasMoveL Markasına Uyarlanması
- **Hedef:** Giriş kartı, stüdyo panelleri ve renk sistemini `ErasMoveL` kimliğiyle tutarlılaştırmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/page.tsx`, `src/app/studyo/page.tsx`, `src/components/layout/AppShell.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Uygulanamaz — görsel uyarlama.
  2. Eğitim Projeleri Uzmanı: Uygulanamaz.
  3. Ürün Yöneticisi: Eski `EuroCraft` / `ErasMove` metinleri tamamen kaldırıldı.
  4. UX ve Servis Tasarımcısı: Gereksiz sekmeler ("Kurum Kaydı", "Eylemler") ve OID alt yazısı girişten kaldırılarak sadeleştirildi.
  5. Erişilebilirlik/i18n Uzmanı: Kontrast oranları korundu.
  6. Next.js/TS Mühendisi: Temiz JSX bileşenleri oluşturuldu.
  7. Firebase/Veri Mühendisi: Google + e-posta girişi korundu.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Canlı sitede doğrulandı.
- **Bulunan Sorunlar:** İlk sürümde giriş kartında çok fazla sekme ve AI-hissi veren açıklama vardı.
- **Yapılan Düzeltmeler:** Logo ortalandı, sade Google + E-posta girişi bırakıldı.
- **Kullanılan Kaynaklar:** Kullanıcı ekran görüntüsü referansı.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Giriş ekranındaki fotoğraf şeridini korumak ve düzeltmek.

### Döngü 22 — Giriş Ekranındaki Fotoğraf Şeridinin Korunması ve Düzeltilmesi
- **Hedef:** Arka plandaki 6 sütunlu fotoğraf şelalesini bozuk görsellerden kurtarıp orijinal fotoğraflarla canlıda göstermek.
- **Değiştirilen Dosyalar/Kararlar:** `public/cascade/*.jpg`, `.gitattributes`, `docs/ASSET_PROVENANCE.md`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Firebase / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Özgün şelale deneyimi geri kazanıldı.
  3. UX ve Servis Tasarımcısı: Fotoğraflar net ve canlı görünür kılındı.
  4. Erişilebilirlik/i18n Uzmanı: Dekoratif şerit `aria-hidden="true"` ile işaretlendi.
  5. Next.js/TS Mühendisi: `public/cascade/` statik sunumu doğrulandı.
  6. Güvenlik/Gizlilik Mühendisi: Belirsiz lisans durumu `ASSET_PROVENANCE.md`'de belgelendi.
  7. Kalite/Performans/Yayınlama Mühendisi: Windows CRLF bozulmasına karşı `.gitattributes` (`*.jpg binary`) eklendi; canlıda `HTTP 200` ve `FF D8 FF E0` JPEG başlığı doğrulandı.
- **Bulunan Sorunlar:** Önceki `public/cascade/*.jpg` dosyaları HTML hatası içeriyordu ve Git CRLF dönüşümü görselleri bozmuştu.
- **Yapılan Düzeltmeler:** 8 gerçek JPEG dosya çıkarılıp ikili olarak commit edildi.
- **Kullanılan Kaynaklar:** `docs/ASSET_PROVENANCE.md`.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Yavaş akan dinamik renk bulutu efektini korumak.

### Döngü 23 — Yavaş Akan Dinamik Renk Bulutu Efektinin Korunması
- **Hedef:** Giriş ekranında ve giriş sonrası tüm sayfalarda ağır, yumuşak akan renk bulutunu (`AmbientColorCloud`) korumak.
- **Değiştirilen Dosyalar/Kararlar:** `src/components/brand/AmbientColorCloud.tsx`, `src/components/layout/AppShell.tsx`, `src/app/globals.css`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Firebase / Güvenlik / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Marka atmosferi giriş sonrası da korundu.
  3. UX ve Servis Tasarımcısı: Göz yormayan yavaş akış ve düşük opaklık ayarlandı.
  4. Erişilebilirlik/i18n Uzmanı: `prefers-reduced-motion: reduce` altında animasyon durur.
  5. Next.js/TS Mühendisi: `pointer-events-none` ile tıklamaları engellemez.
  6. Kalite/Performans/Yayınlama Mühendisi: GPU dostu CSS transform kullanıldı.
- **Bulunan Sorunlar:** Giriş sonrası arka plan fazla düz kalabiliyordu.
- **Yapılan Düzeltmeler:** `AppShell` içine `intensity="subtle"` olarak entegre edildi.
- **Kullanılan Kaynaklar:** İç tasarım sistemi.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Giriş ekranını normal boyutlarda kaydırmasız tutmak.

### Döngü 24 — Giriş Ekranının Sabit Yükseklik ve Diğer Sayfaların Kaydırılabilirliği
- **Hedef:** Giriş ekranında (`h-dvh overflow-hidden`) sayfa düzeyinde dikey kaydırma olmaması; diğer çalışma sayfalarının normal kaydırılabilmesi.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/page.tsx`, `src/components/layout/AppShell.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Firebase / Güvenlik / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Temel giriş işlevleri tek ekranda görünür tutuldu.
  3. UX ve Servis Tasarımcısı: Küçük dikey ekranlarda yalnızca kart içi kontrollü kayma (`max-h-[94dvh] overflow-y-auto`) sağlandı.
  4. Erişilebilirlik/i18n Uzmanı: İçerik taşması önlendi.
  5. Next.js/TS Mühendisi: `AppShell` normal `min-h-screen` akışında bırakıldı.
  6. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** Küçük dizüstü ekranlarında kart taşma riski vardı.
- **Yapılan Düzeltmeler:** `max-h-[94dvh] overflow-y-auto` kart kapsayıcısı eklendi.
- **Kullanılan Kaynaklar:** İç UI kuralı.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Ana çalışma alanı ve küçük ortak haritasını geliştirmek.

### Döngü 25 — Ana Çalışma Alanı ve Küçük Ortak Haritası
- **Hedef:** Stüdyo sol panelinde Avrupa ve konum ilişkisini net gösteren, tıklanabilir küçük harita kartı sunmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/components/map/MiniEuropeMapCard.tsx`, `src/app/studyo/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Kurumlar ve açık duyurular görsel olarak ayrıldı.
  2. Eğitim Projeleri Uzmanı: Uygulanamaz.
  3. Ürün Yöneticisi: "Haritayı Aç" ile tam sayfaya geçiş eklendi.
  4. UX ve Servis Tasarımcısı: Küçük ekranda etiket çakışması engellendi.
  5. Erişilebilirlik/i18n Uzmanı: Tıklanabilir alan ve odak halkası eklendi.
  6. Next.js/TS Mühendisi: TopoJSON yükleme hatası / boş veri durumu işlendi.
  7. Firebase/Veri Mühendisi: Gerçek + demo duyuru sayısı dinamik gösterildi.
  8. Güvenlik/Gizlilik Mühendisi: İzinsiz konum toplama yok.
  9. Harita/Ortak Çalışma Mühendisi: Gerçek `d3-geo` projeksiyonu kullanıldı.
  10. Kalite/Performans/Yayınlama Mühendisi: Mobil/tablet için üst şeritte konumlandırıldı.
- **Bulunan Sorunlar:** Önceki küçük harita statik SVG idi.
- **Yapılan Düzeltmeler:** Gerçek vektör sınırlar ve canlı pinler eklendi.
- **Kullanılan Kaynaklar:** `world-atlas` Natural Earth 1:50m.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Tam harita görünümü, ülke kategorileri ve filtreleri geliştirmek.

### Döngü 26 — Tam Harita Görünümü, Ülke Kategorileri ve Filtreler
- **Hedef:** Pan/zoom, sıfırlama, ülke seçimi, yeşil alarm ikonlu ilanlar ve kapsamlı filtreler kurmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/components/map/EuropeVectorMap.tsx`, `src/app/harita/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: AB Üyesi, İlişkili Üçüncü Ülke ve Diğer Ülke lejandı ayrıldı.
  2. Eğitim Projeleri Uzmanı: Konu ve eylem türü filtreleri eklendi.
  3. Ürün Yöneticisi: Yeni ortak arama ilanı yayınlama formu eklendi.
  4. UX ve Servis Tasarımcısı: Yanıp sönen yeşil alarm sinyali açık duyurulara uygulandı.
  5. Erişilebilirlik/i18n Uzmanı: Yakınlaştır/uzaklaştır/sıfırla butonları etiketlendi.
  6. Next.js/TS Mühendisi: `d3-geo` + `topojson-client` tipleri temiz kuruldu.
  7. Firebase/Veri Mühendisi: Yeni ilanlar Firestore/yerel duruma yazılır.
  8. Güvenlik/Gizlilik Mühendisi: Harici ücretli harita anahtarı gerekmez.
  9. Harita/Ortak Çalışma Mühendisi: Pin seçilince kurum özeti ve ortaklık isteği açılır.
  10. Kalite/Performans/Yayınlama Mühendisi: Demo etiketi korundu.
- **Bulunan Sorunlar:** Filtreler mobilde yer kaplıyordu.
- **Yapılan Düzeltmeler:** Responsive filtre ızgarası düzenlendi.
- **Kullanılan Kaynaklar:** `source-register.md` (#4, #5).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Harita ile ilan listesinin çift yönlü seçimini uygulamak.

### Döngü 27 — Harita ile İlan Listesinin Çift Yönlü Seçimi
- **Hedef:** Listeden seçimin haritayı ilgili konuma odaklaması; harita pin seçiminin listedeki kaydı vurgulaması.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/harita/page.tsx`, `src/components/map/EuropeVectorMap.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Firebase / Güvenlik: Uygulanamaz.
  2. Ürün Yöneticisi: Ortaklık bulma hızı artırıldı.
  3. UX ve Servis Tasarımcısı: Seçili kart kenarlıkla vurgulanır ve detay çekmecesi açılır.
  4. Erişilebilirlik/i18n Uzmanı: Seçim durumu `aria-pressed` ile bildirilir.
  5. Next.js/TS Mühendisi: `selectedAnnouncementId` ortak durumu senkronize edildi.
  6. Harita/Ortak Çalışma Mühendisi: Pin seçimi ve liste seçimi tek state üzerinden bağlandı.
  7. Kalite/Performans/Yayınlama Mühendisi: Gereksiz yeniden çizim önlendi.
- **Bulunan Sorunlar:** Liste seçimi haritada odaklanmayı tetiklemiyordu.
- **Yapılan Düzeltmeler:** Ortak seçim prop'u ile çift yönlü akış tamamlandı.
- **Kullanılan Kaynaklar:** İç harita gereksinimi.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Klavye ve ekran okuyucuyla kullanılabilir alternatif liste eklemek.

### Döngü 28 — Harita İçin Erişilebilir Alternatif Liste Görünümü
- **Hedef:** Görsel harita yerine klavye ve ekran okuyucuyla gezilebilen tablo görünümü sunmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/harita/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Firebase / Güvenlik: Uygulanamaz.
  2. Ürün Yöneticisi: Her kullanıcının ilanlara erişmesi sağlandı.
  3. UX ve Servis Tasarımcısı: "Harita / Erişilebilir Liste" geçiş anahtarı eklendi.
  4. Erişilebilirlik/i18n Uzmanı: Semantik `<table>`, `<thead>`, `scope="col"` ve klavye butonları kuruldu.
  5. Next.js/TS Mühendisi: Aynı filtrelenmiş veri kümesi paylaşıldı.
  6. Harita/Ortak Çalışma Mühendisi: Liste görünümünde de ortaklık isteği akışı çalışır.
  7. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** SVG harita ekran okuyucular için tek başına yeterli değildi.
- **Yapılan Düzeltmeler:** Tam erişilebilir tablo görünümü eklendi.
- **Kullanılan Kaynaklar:** WCAG tablo deseni.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Mobil/tablet uyumunu ve boş/hata/yükleniyor durumlarını iyileştirmek.

### Döngü 29 — Mobil/Tablet Uyumu ve Boş/Hata/Yükleniyor Durumları
- **Hedef:** Mobil ve tablet düzenlerini optimize etmek, `loading.tsx`, `error.tsx`, `not-found.tsx` durumlarını sunmak ve cihaz önizlemesi sağlamak.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `erasmovel_preview.html`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Firebase / Güvenlik / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Masaüstü/Tablet/Mobil görünüm seçicili önizleme aracı üretildi.
  3. UX ve Servis Tasarımcısı: Mobil çekmece menüsü ve tek sütunlu akışlar düzenlendi.
  4. Erişilebilirlik/i18n Uzmanı: Hata ve 404 ekranlarında net dönüş bağlantıları verildi.
  5. Next.js/TS Mühendisi: App Router hata sınırları tamamlandı.
  6. Kalite/Performans/Yayınlama Mühendisi: Canlı Chrome DevTools mobil testi `DevToolsActivePort` kapalı olduğu için otomatik yürütülemedi.
- **Bulunan Sorunlar:** Tarayıcı otomasyon portu kapalı olduğundan gerçek mobil cihaz ekran görüntüsü alınamadı.
- **Yapılan Düzeltmeler:** Responsive sınıflar ve `erasmovel_preview.html` sağlandı; canlı tarayıcı testi açık bırakıldı.
- **Kullanılan Kaynaklar:** İç QA süreci.
- **Durum:** Kısmen Tamamlandı (Kod ve durum ekranları hazır; canlı Chrome DevTools mobil doğrulaması bloke)
- **Sonraki Hedef:** Yapay zekâ şablonu hissini azaltmak ve stüdyo/inceleme akışını tamamlamak.

### Döngü 30 — Stüdyo Kartları, Kilitli Konu Anahtarı ve AI Proje İnceleme
- **Hedef:** Katılımcı Ekle kartı, kilitlenebilir Konuyu Ben Belirleyeceğim anahtarı, pasif/aktif "Geliştirme Alanına Ekle" düğmesi ve Gemini destekli Kabul/Ret İnceleme bölümünü oluşturmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/studyo/page.tsx`, `src/app/gelistirme/page.tsx`, `src/app/api/ai/review-project/route.ts`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Kabul/ret kalıplarına göre 100 puanlık ölçüt dağılımı ve tahmini uyum yüzdesi (hibe garantisi olmadan) eklendi.
  2. Eğitim Projeleri Uzmanı: Artılar, eksikler ve öncelikli düzeltme adımları yapılandırıldı.
  3. Ürün Yöneticisi: "Geliştirme Alanına Ekle" son adımda onay verilene kadar pasif tutuldu.
  4. UX ve Servis Tasarımcısı: Katılımcı çipleri ve kilit anahtarı kullanıcı referansına uyarlandı.
  5. Erişilebilirlik/i18n Uzmanı: `role="switch"` ve `aria-checked` kullanıldı.
  6. Next.js/TS Mühendisi: Tip uyuşmazlığı (`ProjectPreparationDraft`) düzeltildi.
  7. Firebase/Veri Mühendisi: Sürüm kaydı eklenerek `/gelistirme`'ye geçiş bağlandı.
  8. Güvenlik/Gizlilik Mühendisi: Gemini API anahtarı yalnızca sunucuda tutuldu.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Canlı `/api/ai/review-project` `gemini_live` yanıtı doğrulandı.
- **Bulunan Sorunlar:** İlk derlemede `ProjectDraftState` tip adı hatası oluştu.
- **Yapılan Düzeltmeler:** `ProjectPreparationDraft` olarak düzeltildi ve canlıda doğrulandı.
- **Kullanılan Kaynaklar:** `source-register.md` (#2, #6, #60).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Kimlik doğrulama ve profil/kurum akışlarını tamamlamak.

---

## Grup 4: Ortak Çalışma ve Uygulama Altyapısı (Döngü 31–40)

### Döngü 31 — Kimlik Doğrulama ve Profil/Kurum Akışları
- **Hedef:** Firebase Auth (Google + E-posta) ve kurum profili kurulumunu çalıştırmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/lib/firebase/client.ts`, `src/context/ErasMoveLContext.tsx`, `src/app/kurulum/page.tsx`, `firebase.json`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Google ile tek tıkla giriş ve profil düzenleme bağlandı.
  3. UX ve Servis Tasarımcısı: Demo modunda bile akış kesilmez.
  4. Erişilebilirlik/i18n Uzmanı: Giriş hata mesajları görünür.
  5. Next.js/TS Mühendisi: İstemci taraflı Firebase başlatma güvenli yapıldı.
  6. Firebase/Veri Mühendisi: `erasmovel` projesinde Auth etkinleştirildi ve yetkili alan adları (`erasmovel.vercel.app`, `localhost`) yayınlandı.
  7. Güvenlik/Gizlilik Mühendisi: OAuth yetkili domainleri kısıtlandı.
  8. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** İlk Firebase kurulumunda yetkili domain eksikti.
- **Yapılan Düzeltmeler:** `firebase deploy --only auth` ile eklendi.
- **Kullanılan Kaynaklar:** Firebase `erasmovel`.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Arkadaşlık, kurum bağlantısı, davet ve ekip rollerini uygulamak.

### Döngü 32 — Arkadaşlık, Kurum Bağlantısı, Davet ve Ekip Rolleri
- **Hedef:** Uygulama içi arkadaş ekleme, gelen/giden davet kabulü ve ortak kurum ağı yönetimini sunmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/ortaklar/page.tsx`, `src/context/ErasMoveLContext.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: OID ve ülke bilgisiyle kurum eşleştirme sunuldu.
  2. Eğitim Projeleri Uzmanı: Uzmanlık alanlarına göre filtreleme eklendi.
  3. Ürün Yöneticisi: Davet gönderme ve kabul/red aksiyonları uçtan uca bağlandı.
  4. UX ve Servis Tasarımcısı: Çevrimiçi/hazır durum rozetleri eklendi.
  5. Erişilebilirlik/i18n Uzmanı: Buton etiketleri açık yazıldı.
  6. Next.js/TS Mühendisi: `ColleagueEntry` tipi tanımlandı.
  7. Firebase/Veri Mühendisi: Durum güncellemeleri kalıcılaştırıldı.
  8. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  9. Harita/Ortak Çalışma Mühendisi: Haritadan ortaklık isteği gönderimiyle bağlandı.
  10. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** Harita ile ortaklar sayfası arasında bağlantı kopuktu.
- **Yapılan Düzeltmeler:** Haritadaki ortaklık isteği bildirime ve ağa bağlandı.
- **Kullanılan Kaynaklar:** İç ürün akışı.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Proje alanı ve bölüm sürümlerini uygulamak.

### Döngü 33 — Proje Alanı ve Bölüm Sürümleri
- **Hedef:** Katılımcıların aynı projeyi farklı bilgisayarlardan ortak düzenleyebilmesi ve anlık sürüm kaydedebilmesi.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/gelistirme/page.tsx`, `src/context/ErasMoveLContext.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Oda kodu ile paylaşım akışı kuruldu.
  3. UX ve Servis Tasarımcısı: Bölüm bazlı tuval (Amaçlar, Metodoloji, Yaygınlaştırma, Sürdürülebilirlik) düzenlendi.
  4. Erişilebilirlik/i18n Uzmanı: Sekme çubuğu erişilebilir yapıldı.
  5. Next.js/TS Mühendisi: `saveVersionSnapshot` yardımcı fonksiyonu bağlandı.
  6. Firebase/Veri Mühendisi: Firestore `onSnapshot` + tarayıcı içi `BroadcastChannel` kuruldu.
  7. Güvenlik/Gizlilik Mühendisi: Oda erişimi kurallarla korundu.
  8. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** Çoklu sekmede eşitleme gecikebiliyordu.
- **Yapılan Düzeltmeler:** `BroadcastChannel` anlık eşitlemesi eklendi.
- **Kullanılan Kaynaklar:** `docs/architecture-decisions.md` (ADR-04).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Yorum, karar, onay ve değişiklik geçmişini uygulamak.

### Döngü 34 — Yorum, Karar, Onay ve Değişiklik Geçmişi
- **Hedef:** Sağ panelde bölüm bazlı ekip yorumları ve sürüm geçmişi sekmesini çalıştırmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/gelistirme/page.tsx`, `src/context/ErasMoveLContext.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Her değişikliğe not düşülerek sürüm alınabilmesi sağlandı.
  3. UX ve Servis Tasarımcısı: Tuval yanında sabit yorum akışı konumlandırıldı.
  4. Erişilebilirlik/i18n Uzmanı: Form alanları etiketlendi.
  5. Next.js/TS Mühendisi: `ReviewComment` ve `VersionSnapshot` tipleri kullanıldı.
  6. Firebase/Veri Mühendisi: Yorumlar ve sürümler oda dokümanında eşitlenir.
  7. Güvenlik/Gizlilik Mühendisi: Yazar adı ve zaman damgası kaydedilir.
  8. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** Eski sürüm notları yazarı göstermiyordu.
- **Yapılan Düzeltmeler:** Yazar ve zaman damgası eklendi.
- **Kullanılan Kaynaklar:** İç tasarım.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Mesajlaşma ve bildirim veri modelini/arayüzünü uygulamak.

### Döngü 35 — Mesajlaşma ve Bildirim Veri Modeli / Arayüzü
- **Hedef:** Kullanıcıların birbiriyle proje odalarında mesajlaşabilmesi ve okunmamış bildirimleri yönetebilmesi.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/mesajlar/page.tsx`, `src/app/bildirimler/page.tsx`, `src/context/ErasMoveLContext.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Okunmamış sayaçlar üst menüde canlı güncellenir.
  3. UX ve Servis Tasarımcısı: Konuşma listesi + mesaj alanı net ayrıldı.
  4. Erişilebilirlik/i18n Uzmanı: Bildirim okundu işaretleme butonları etiketlendi.
  5. Next.js/TS Mühendisi: `MessageThread` ve `AppNotification` tipleri bağlandı.
  6. Firebase/Veri Mühendisi: Mesaj gönderme anında duruma ve depolamaya işlenir.
  7. Güvenlik/Gizlilik Mühendisi: Uygulanamaz.
  8. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** Mesaj gönderildiğinde okunmamış sayacı sıfırlanmıyordu.
- **Yapılan Düzeltmeler:** Oda seçildiğinde `unreadCount` sıfırlandı.
- **Kullanılan Kaynaklar:** İç ürün gereksinimi.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Dosya erişimi ve depolama yetkilerini tanımlamak.

### Döngü 36 — Dosya Erişimi ve Depolama (Firebase Storage) Yetkileri
- **Hedef:** Kurumsal PDF/imza belgesi yükleme ve `storage.rules` yetkilendirmesini kurmak.
- **Değiştirilen Dosyalar/Kararlar:** Uygulanmadı.
- **10 Uzmanlık Perspektifi:**
  1. Firebase/Veri Mühendisi: Storage bucket ve `storage.rules` henüz oluşturulmadı.
  2. Güvenlik/Gizlilik Mühendisi: Yetki kuralı olmadan dosya yükleme açılmadı.
  3. Ürün Yöneticisi: İlk sürümde yalnızca güvenli istemci tarafı dışa aktarım (`.doc`, `.md`, `.json`) aktif tutuldu.
  4. Diğer 7 Rol: Uygulanamaz — özellik henüz başlatılmadı.
- **Bulunan Sorunlar:** Firebase Storage henüz projede etkinleştirilmedi.
- **Yapılan Düzeltmeler:** Sahte yükleme arayüzü eklenmedi; sonraki aşamaya bırakıldı.
- **Kullanılan Kaynaklar:** Firebase kurulumu.
- **Durum:** Beklemede / Sonraki Aşama
- **Sonraki Hedef:** Firestore ve Storage erişim kurallarını incelemek.

### Döngü 37 — Firestore Erişim Kurallarının İncelenmesi ve Yayınlanması
- **Hedef:** Üretim düzeyinde `firestore.rules` ve indeksleri yazıp Firebase `erasmovel` projesine dağıtmak.
- **Değiştirilen Dosyalar/Kararlar:** `firestore.rules`, `firestore.indexes.json`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / UX / Erişilebilirlik / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Açık test kuralı (`allow read, write: if true`) kesinlikle reddedildi.
  3. Next.js/TS Mühendisi: Uygulanamaz.
  4. Firebase/Veri Mühendisi: `eur3` bölgesinde `(default)` veritabanı kuruldu ve kurallar yayınlandı.
  5. Güvenlik/Gizlilik Mühendisi: `firestore-rules-author` uzman alt ajanı ile kimlik/sahiplik doğrulamalı kurallar yazıldı.
  6. Kalite/Performans/Yayınlama Mühendisi: `firebase deploy --only firestore` başarıyla doğrulandı.
- **Bulunan Sorunlar:** İlk denemede Firestore API etkin değildi (403).
- **Yapılan Düzeltmeler:** API etkinleştirilip veritabanı oluşturuldu ve kurallar yeniden yayınlandı.
- **Kullanılan Kaynaklar:** Firebase CLI `erasmovel`.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Yapay zekâ çağrılarını sunucu tarafına taşımak ve anahtarları korumak.

### Döngü 38 — Yapay Zekâ Çağrılarının Sunucu Tarafına Taşınması ve Gizli Anahtar Güvenliği
- **Hedef:** Gemini API anahtarını istemciye sızdırmadan yalnızca Next.js sunucu rotalarından çağırmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/api/ai/generate-project/route.ts`, `src/app/api/ai/review-project/route.ts`, `.env.example`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Promptlara 2026 doğrulanmış ölçütler verildi.
  2. Eğitim Projeleri Uzmanı: Uygulanamaz.
  3. Ürün Yöneticisi: Anahtar yokken deterministik fallback ile sistemin çökmemesi sağlandı.
  4. UX / Erişilebilirlik / Harita: Uygulanamaz.
  5. Next.js/TS Mühendisi: `GEMINI_API_KEY` yalnızca `process.env` üzerinden sunucuda okunur.
  6. Firebase/Veri Mühendisi: Uygulanamaz.
  7. Güvenlik/Gizlilik Mühendisi: `.env.local` `.gitignore` içinde; Vercel env vars sunucu tarafında şifreli tanımlandı.
  8. Kalite/Performans/Yayınlama Mühendisi: `gemini-3.5-flash-lite` ile canlı JSON yanıtları doğrulandı.
- **Bulunan Sorunlar:** `gemini-2.5-flash` bu anahtarda 404 döndü.
- **Yapılan Düzeltmeler:** `gemini-3.5-flash-lite` modeline geçirildi.
- **Kullanılan Kaynaklar:** `docs/FIREBASE_AND_AI_SETUP.md`.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Eşzamanlı düzenleme için Yjs/WebSocket veya güvenli aşamalı alternatif seçimini belgelemek.

### Döngü 39 — Eşzamanlı Düzenleme Yaklaşımının Belgelenmesi (Firestore/BroadcastChannel vs Yjs)
- **Hedef:** Mevcut oda bazlı eşitleme ile gelecekteki karakter düzeyinde CRDT (`Yjs`) geçiş yolunu mimari karara bağlamak.
- **Değiştirilen Dosyalar/Kararlar:** `docs/architecture-decisions.md` (ADR-04)
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Erişilebilirlik / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Ek sunucu maliyeti çıkarmadan aşamalı ölçekleme seçildi.
  3. UX ve Servis Tasarımcısı: Bölüm düzeyinde eşzamanlı düzenleme akıcı tutuldu.
  4. Next.js/TS Mühendisi: Context soyutlaması gelecek `Yjs` bağlayıcısına hazır.
  5. Firebase/Veri Mühendisi: Firestore gerçek zamanlı dinleyici + `BroadcastChannel` mevcut katmandır.
  6. Güvenlik/Gizlilik Mühendisi: WebSocket sunucusu açılmadığı için ek saldırı yüzeyi oluşmadı.
  7. Kalite/Performans/Yayınlama Mühendisi: ADR-04 olarak belgelendi.
- **Bulunan Sorunlar:** Çok kullanıcılı aynı satır içi çakışma çözümü gerekirse `Yjs` gerekecektir.
- **Yapılan Düzeltmeler:** Geçiş yolu ADR-04'te netleştirildi.
- **Kullanılan Kaynaklar:** `docs/architecture-decisions.md`.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Güvenlik, gizlilik ve kötüye kullanım kontrollerini gözden geçirmek.

### Döngü 40 — Güvenlik, Gizlilik ve Kötüye Kullanım Kontrolleri
- **Hedef:** XSS, sır sızıntısı, izinsiz konum toplama ve veri taşınabilirliği risklerini denetlemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/studyo/page.tsx`, `src/app/ayarlar/page.tsx`, `src/app/yasal/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Gizlilik ve veri silme seçenekleri `/ayarlar` sayfasında sunuldu.
  3. UX ve Servis Tasarımcısı: Uygulanamaz.
  4. Erişilebilirlik/i18n Uzmanı: Uygulanamaz.
  5. Next.js/TS Mühendisi: Word/HTML dışa aktarımında `esc()` fonksiyonu ile HTML/XSS kaçışı uygulandı.
  6. Firebase/Veri Mühendisi: Sırlar kod içine gömülmedi.
  7. Güvenlik/Gizlilik Mühendisi: Tarayıcı konum API'si (`navigator.geolocation`) kullanılmadı; izinsiz takip yok.
  8. Kalite/Performans/Yayınlama Mühendisi: TSX taramasında gizli anahtar sızıntısı bulunmadı.
- **Bulunan Sorunlar:** HTML tabanlı Word dışa aktarımında kullanıcı girdisi kaçışlanmalıydı.
- **Yapılan Düzeltmeler:** `esc()` kaçış yardımcısı eklendi.
- **Kullanılan Kaynaklar:** OWASP XSS koruması.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Word/PDF hazırlık taslağını geliştirmek.

---

## Grup 5: Çıktı, Kalite ve Yayınlamaya Hazırlık (Döngü 41–50)

### Döngü 41 — Word / PDF Hazırlık Taslağının Geliştirilmesi
- **Hedef:** Stüdyo Adım 05'e Word (`.doc`) indirme ve yazdırılabilir PDF penceresi eklemek.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/studyo/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Tüm proje kimliği, ortaklar, iş paketleri ve bütçe gerekçesi düzenli tablolara aktarıldı.
  2. Eğitim Projeleri Uzmanı: Öğrenme ve yaygınlaştırma bölümleri eklendi.
  3. Ürün Yöneticisi: `.DOC`, `PDF/Yazdır`, `.MD` ve `.JSON` seçenekleri tek satırda toplandı.
  4. UX ve Servis Tasarımcısı: `@media print` kuralları ile temiz baskı düzeni kuruldu.
  5. Erişilebilirlik/i18n Uzmanı: `lang="tr"` ve semantik `<table>` başlıkları kullanıldı.
  6. Next.js/TS Mühendisi: İstemci taraflı Blob + BOM (`\ufeff`) ile Türkçe karakter uyumlu Word belgesi üretildi.
  7. Firebase/Veri Mühendisi: Dışa aktarım otomatik sürüm kaydı oluşturur.
  8. Güvenlik/Gizlilik Mühendisi: `esc()` ile güvenli HTML üretildi.
  9. Harita/Ortak Çalışma Mühendisi: Uygulanamaz.
  10. Kalite/Performans/Yayınlama Mühendisi: Derleme hatasız geçti.
- **Bulunan Sorunlar:** Önceden yalnızca `.MD` ve `.JSON` vardı.
- **Yapılan Düzeltmeler:** Word (`.doc`) ve PDF/Yazdır eklendi.
- **Kullanılan Kaynaklar:** İç ürün gereksinimi.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Çıktıda kaynak, çağrı yılı, sürüm ve doğrulanması gereken alanları göstermek.

### Döngü 42 — Çıktıda Kaynak, Çağrı Yılı, Sürüm ve Doğrulama Durumunun Gösterilmesi
- **Hedef:** İndirilen Word, PDF, Markdown ve JSON dosyalarının üst bilgisinde şablon sürümü, çağrı yılı, kaynak URL'si ve doğrulama statüsünü göstermek.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/studyo/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: 2027 seçiliyse çıktı üzerinde *"RESMÎ KAYNAKLA DOĞRULANMALI"* yazar.
  2. Eğitim Projeleri Uzmanı: Tutarlılık özeti (hata/uyarı/uygun sayısı) çıktı sonuna eklendi.
  3. Ürün Yöneticisi: İzlenebilirlik sağlandı.
  4. UX / Erişilebilirlik / Next.js / Güvenlik / Kalite: Üst meta bloğu tüm formatlarda eşleştirildi.
  5. Firebase / Harita: Uygulanamaz.
- **Bulunan Sorunlar:** Eski MD çıktısı ile yeni Word çıktısı arasında meta uyumu gerekiyordu.
- **Yapılan Düzeltmeler:** Ortak `verificationLabel` ve meta bloğu kullanıldı.
- **Kullanılan Kaynaklar:** `source-register.md` (#2).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Kaynak kütüphanesi ve yardım içeriklerini tamamlamak.

### Döngü 43 — Kaynak Kütüphanesi ve Yardım İçeriklerinin Tamamlanması
- **Hedef:** `/kaynaklar` sayfasında resmî platformlar + 33 Ulusal Ajans dizinini; `/yardim` sayfasında SSS ve rehberi tamamlamak.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/kaynaklar/page.tsx`, `src/app/yardim/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: Tüm 33 Program Ülkesi ajansları arama/kategori filtresiyle listelendi.
  2. Eğitim Projeleri Uzmanı: SSS soruları gerçek başvuru süreçlerine göre yazıldı.
  3. Ürün Yöneticisi: ESEP, EPALE, Otlas, TURNA ve Distance Calculator bağlantıları eklendi.
  4. UX ve Servis Tasarımcısı: AB Üyesi vs İlişkili Üçüncü Ülke filtresi konuldu.
  5. Erişilebilirlik/i18n Uzmanı: Arama ve filtreler etiketlendi.
  6. Next.js/TS Mühendisi: Statik ön-render sorunsuz çalışır.
  7. Firebase/Veri Mühendisi: Uygulanamaz.
  8. Güvenlik/Gizlilik Mühendisi: Dış linkler güvenli açılır.
  9. Harita/Ortak Çalışma Mühendisi: Ülke kategorileriyle uyumlu.
  10. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** Yok.
- **Yapılan Düzeltmeler:** Mevcut sayfalar doğrulandı.
- **Kullanılan Kaynaklar:** `source-register.md` (#1–#57).
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Hesap, gizlilik ve veri yönetimi ekranlarını tamamlamak.

### Döngü 44 — Hesap, Gizlilik ve Veri Yönetimi Ekranları
- **Hedef:** `/ayarlar` ve `/yasal` sayfalarında dil ayarı, veri dışa aktarma (JSON yedek), yerel veri temizleme ve gizlilik metinlerini sunmak.
- **Değiştirilen Dosyalar/Kararlar:** `src/app/ayarlar/page.tsx`, `src/app/yasal/page.tsx`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: KVKK/GDPR veri taşınabilirliği düğmesi eklendi.
  3. UX ve Servis Tasarımcısı: Açık onay ve durum mesajları eklendi.
  4. Erişilebilirlik/i18n Uzmanı: Dil düğmeleri erişilebilir.
  5. Next.js/TS Mühendisi: `localStorage` temizleme `try/catch` ile korundu.
  6. Firebase/Veri Mühendisi: Demo verileri kullanıcı verisinden ayrıldı.
  7. Güvenlik/Gizlilik Mühendisi: Görsel kaynakçası ve gizlilik ilkeleri şeffaf sunuldu.
  8. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** Yok.
- **Yapılan Düzeltmeler:** Mevcut sayfalar doğrulandı.
- **Kullanılan Kaynaklar:** `docs/ASSET_PROVENANCE.md`.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** UI'da işlevsiz buton, bozuk link ve belirsiz durumları düzeltmek.

### Döngü 45 — İşlevsiz Buton, Bozuk Link ve Belirsiz Durum Denetimi
- **Hedef:** Tüm `src/**/*.tsx` dosyalarında `href="#"`, `TODO`, `FIXME` ve eski marka kalıntılarını tarayıp temizlemek.
- **Değiştirilen Dosyalar/Kararlar:** Tüm `src/**/*.tsx` dosyaları tarandı.
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ / Eğitim / Firebase / Güvenlik / Harita: Uygulanamaz.
  2. Ürün Yöneticisi: Tüm gezinme bağlantıları çalışan rotalara bağlı.
  3. UX ve Servis Tasarımcısı: Pasif düğme durumu (Geliştirme Alanına Ekle) açıklayıcı metinle desteklendi.
  4. Erişilebilirlik/i18n Uzmanı: Tüm butonlarda anlamlı metin/etiket mevcut.
  5. Next.js/TS Mühendisi: Regex taramasında sıfır `href="#"` ve sıfır `EuroCraft` bulundu.
  6. Kalite/Performans/Yayınlama Mühendisi: Doğrulandı.
- **Bulunan Sorunlar:** Hiçbir bozuk link veya eski marka kalıntısı bulunmadı.
- **Yapılan Düzeltmeler:** Temiz durum doğrulandı.
- **Kullanılan Kaynaklar:** Kod tabanı taraması.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Performans sorunlarını tarayıcıda ölçmek.

### Döngü 46 — Performans Denetimi (Lighthouse / Core Web Vitals)
- **Hedef:** Canlı sayfalarda Lighthouse performans ve paket boyutu ölçümü yapmak.
- **Değiştirilen Dosyalar/Kararlar:** Çalıştırılamadı.
- **10 Uzmanlık Perspektifi:**
  1. Kalite/Performans/Yayınlama Mühendisi: Next.js derlemesinde First Load JS boyutları (`305 kB`–`581 kB`) ölçüldü; ancak gerçek tarayıcı Lighthouse skoru Chrome `DevToolsActivePort` kapalı olduğu için çalıştırılamadı.
  2. Diğer 9 Rol: Uygulanamaz — tarayıcı ölçümü beklemede.
- **Bulunan Sorunlar:** Chrome uzaktan hata ayıklama portu kapalı.
- **Yapılan Düzeltmeler:** Ölçülmemiş Lighthouse puanı uydurulmadı; çalıştırılmayan kontrol olarak kaydedildi.
- **Kullanılan Kaynaklar:** `npm run build` çıktı boyutları.
- **Durum:** Bloke (Chrome DevTools bağlantısı gerekli)
- **Sonraki Hedef:** Erişilebilirlik incelemesindeki bulguları tarayıcıda doğrulamak.

### Döngü 47 — Otomatik Erişilebilirlik (axe / Ekran Okuyucu) Denetimi
- **Hedef:** Canlı arayüzde otomatik axe/WCAG kontrast ve klavye gezinme denetimi yürütmek.
- **Değiştirilen Dosyalar/Kararlar:** Çalıştırılamadı.
- **10 Uzmanlık Perspektifi:**
  1. Erişilebilirlik/i18n Uzmanı: Kod düzeyinde `aria-label`, `aria-pressed`, `role="switch"`, alternatif tablo görünümü ve `prefers-reduced-motion` mevcut; ancak canlı tarayıcı axe denetimi çalıştırılamadı.
  2. Diğer 9 Rol: Uygulanamaz — tarayıcı otomasyonu beklemede.
- **Bulunan Sorunlar:** Chrome DevTools bağlantısı yok.
- **Yapılan Düzeltmeler:** Sahte geçiş raporu yazılmadı; sonraki oturumda tarayıcı bağlantısıyla çalıştırılmak üzere kaydedildi.
- **Kullanılan Kaynaklar:** WCAG 2.1 kontrol listesi.
- **Durum:** Bloke (Chrome DevTools bağlantısı gerekli)
- **Sonraki Hedef:** Build ve mevcut proje kontrollerini çalıştırmak.

### Döngü 48 — Build ve Mevcut Proje Kontrollerinin Çalıştırılması
- **Hedef:** Tüm değişikliklerden sonra `npm run build` (derleme, ESLint ve TypeScript tip kontrolü) çalıştırmak.
- **Değiştirilen Dosyalar/Kararlar:** `npm run build` (`task-522`, çıkış kodu `0`).
- **10 Uzmanlık Perspektifi:**
  1. Next.js/TS Mühendisi: 17 rota (`/` .. `/yasal`, `/api/ai/generate-project`, `/api/ai/review-project`) hatasız derlendi.
  2. Kalite/Performans/Yayınlama Mühendisi: ESLint ve TypeScript denetimi sıfır hata verdi.
  3. Diğer 8 Rol: Uygulanamaz — derleme doğrulaması.
- **Bulunan Sorunlar:** Birim test (`jest`/`vitest`) paketi projede henüz tanımlı değil; yalnızca `next build` + canlı HTTP API testi çalıştırıldı.
- **Yapılan Düzeltmeler:** Çalıştırılan ve çalıştırılmayan kontroller dürüstçe ayrıldı.
- **Kullanılan Kaynaklar:** `package.json`, `next build` çıktısı.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Hosting seçeneklerini karşılaştırmak.

### Döngü 49 — Hosting Seçeneklerinin Karşılaştırılması
- **Hedef:** Vercel, Firebase App Hosting, Google Cloud Run ve kendi Docker sunucusu seçeneklerini maliyet, Next.js uyumu, Firebase entegrasyonu ve bakım kolaylığı bakımından karşılaştırmak.
- **Değiştirilen Dosyalar/Kararlar:** `docs/HOSTING_DECISION_NOTE.md`, `next.config.ts`
- **10 Uzmanlık Perspektifi:**
  1. Kalite/Performans/Yayınlama Mühendisi: Platform bağımlılığı `output: "standalone"` ile azaltıldı; 4 seçenek karar notunda karşılaştırıldı.
  2. Ürün Yöneticisi: Nihai karar kullanıcıya bırakıldı.
  3. Firebase/Veri Mühendisi: Firebase App Hosting ile entegrasyon artısı belgelendi.
  4. Güvenlik/Gizlilik Mühendisi: Ortam değişkeni gereksinimleri yazıldı.
  5. Diğer 6 Rol: Uygulanamaz.
- **Bulunan Sorunlar:** Yok.
- **Yapılan Düzeltmeler:** Karşılaştırma tablosu hazırlandı.
- **Kullanılan Kaynaklar:** `docs/HOSTING_DECISION_NOTE.md`.
- **Durum:** Tamamlandı
- **Sonraki Hedef:** Son uzman incelemesi ve yayına hazırlık raporunu oluşturmak.

### Döngü 50 — Son Uzman İncelemesi ve Yayına Hazırlık Raporu
- **Hedef:** Tüm döngülerin gerçek durumunu, kalan eksikleri, doğrulanmamış Erasmus+ kurallarını ve kullanıcıdan gereken kararları raporlamak.
- **Değiştirilen Dosyalar/Kararlar:** `docs/iteration-log.md`, `docs/research/source-register.md`, `docs/architecture-decisions.md`
- **10 Uzmanlık Perspektifi:**
  1. Erasmus+ Program Uzmanı: 2026 çekirdek kuralları doğrulandı; 2027 kuralları ve 31 alt PDF doğrulama bekliyor.
  2. Eğitim Projeleri Uzmanı: İnceleme ve tutarlılık mantığı hazır.
  3. Ürün Yöneticisi: 45 tam, 2 kısmen tamamlanan, 3 beklemede/bloke döngü ile ilk sürüm hazır.
  4. UX ve Servis Tasarımcısı: Giriş, stüdyo, harita ve ortak geliştirme akışları tutarlı.
  5. Erişilebilirlik/i18n Uzmanı: Kod düzeyi hazır; canlı axe testi bekliyor.
  6. Next.js/TS Mühendisi: Son `npm run build` geçti.
  7. Firebase/Veri Mühendisi: Auth + Firestore canlı; Storage (Döngü 36) sonraki aşamada.
  8. Güvenlik/Gizlilik Mühendisi: Anahtarlar sunucuda, `firestore.rules` yayında.
  9. Harita/Ortak Çalışma Mühendisi: 3 kategori vektör harita ve oda eşitleme çalışıyor.
  10. Kalite/Performans/Yayınlama Mühendisi: Word/PDF eklemeleri yerel derlemede geçti; GitHub push ve son canlı dağıtım kullanıcı onayına hazır.
- **Durum:** Tamamlandı
