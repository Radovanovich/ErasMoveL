# ErasMoveL — Kabul Testi ve Doğrulama Raporu (`acceptance-test-report.md`)

**Test Tarihi:** 2026-12-12  
**Test Ortamı:** Yerel Next.js 15.5.29 üretim derlemesi (`http://127.0.0.1:3000`), Node `v26.13.0` (`node --test`), ESLint 9, TypeScript 5.8.3, canlı `.env.local` Gemini API (`gemini-3.5-flash-lite`) ve Firebase yapılandırması (`erasmovel`).  
**Önemli Not:** Tüm testler **sentetik verilerle** yürütülmüştür. Gerçek kullanıcılara mesaj/davet gönderilmemiş, resmî başvuru yapılmamış ve ücretli kaynak başlatılmamıştır.

---

## 1. Uygulama Envanteri ve Gerçek Çalışma Durumu

| Özellik / Modül | Durum | Bağlı Dosyalar / API / Servis | Kanıt ve Sınırlama |
|---|---|---|---|
| Giriş Ekranı, Şelale Fotoğraflar & Ambient Bulut | **Çalışıyor ve test edildi** | `src/app/page.tsx`, `public/cascade/*.jpg`, `src/components/brand/AmbientColorCloud.tsx` | `/` `HTTP 200`; `/cascade/paris.jpg` `HTTP 200` (`FF D8 FF E0` JPEG). |
| Firebase Auth (Google + E-posta) & Firestore | **Yapılandırma veya dış erişim bekliyor** *(yerel emülatör/canlı OAuth tarayıcıda tıklanmadı)* | `src/lib/firebase/client.ts`, `src/context/ErasMoveLContext.tsx`, `firestore.rules` | `firebase.json`, `firestore.rules` ve `erasmovel` projesi kurulu; ancak Chrome DevTools bağlantısı kapalı olduğundan tarayıcıda gerçek OAuth popup tıklaması yapılmadı. |
| AI Proje Taslağı Üretici (`/api/ai/generate-project`) | **Çalışıyor ve test edildi** | `src/app/api/ai/generate-project/route.ts`, `src/app/studyo/page.tsx` | 6 sentetik fikir + 2027 blok + eksik bilgi sorusu + XSS/uzunluk güvenliği test edildi (9/9 geçti). |
| AI Proje İnceleme & Kabul/Ret Stratejisi (`/api/ai/review-project`) | **Çalışıyor ve test edildi** | `src/app/api/ai/review-project/route.ts`, `src/app/gelistirme/page.tsx` | Canlı Gemini yanıtı `HTTP 200` ile puan, artı/eksi ve strateji döndürdü. |
| Erasmus+ Kural Motoru & Tutarlılık Kontrolü | **Çalışıyor ve test edildi** | `src/lib/erasmus/rules.ts`, `src/lib/erasmus/consistency.ts` | 4/4 birim testi geçti (4 eylem, 33 ülke, negatif süre/bütçe/ortak/2027 testleri). |
| Kendin Oluştur, Otomatik Kayıt, Kopyala, Arşivle, Word/PDF Çıktısı | **Kısmen çalışıyor** *(mantık & derleme doğrulandı; tarayıcı tıklama otomasyonu yapılmadı)* | `src/context/ErasMoveLContext.tsx`, `src/app/studyo/page.tsx`, `src/app/ayarlar/page.tsx` | `localStorage` (`erasmovel_studio_state_v2`), `lastSavedAt`, `duplicateDraft`, `archiveAndResetDraft`, `.doc`/PDF/`esc()` eklendi. |
| Avrupa Vektör Haritası & Mini Harita | **Kısmen çalışıyor** *(kod & veri doğrulandı; canlı tarayıcı sürükle-bırak testi yapılmadı)* | `src/components/map/EuropeVectorMap.tsx`, `src/components/map/MiniEuropeMapCard.tsx`, `src/app/harita/page.tsx` | `d3-geo` + `world-atlas` (Natural Earth 1:50m) yerel vektör verisi kullanır; harici harita API anahtarı yok. İlanlar `isDemoData` etiketlidir. |
| Arkadaşlık / Kurum Ağı & Mesajlaşma | **Kısmen çalışıyor** *(yerel durum + `BroadcastChannel` + Firestore kodu hazır; çoklu gerçek test hesabı ile Firebase Emulator testi yapılmadı)* | `src/app/ortaklar/page.tsx`, `src/app/mesajlar/page.tsx`, `src/context/ErasMoveLContext.tsx` | Çift davet engeli ve kaldır/reddet butonu eklendi; grup rolü (salt okunur vs koordinatör) ayrı grup yönetim modeli **Henüz geliştirilmemiş**. |
| Dosya Yükleme & Firebase Storage | **Henüz geliştirilmemiş** | — | Yalnızca istemci taraflı dosya indirme (`.doc`, `.md`, `.json`, `.html`) mevcut; sunucu/Storage yüklemesi yok. |
| Çok Dilli Arayüz (`TR` / `EN`) | **Kısmen çalışıyor** | `src/context/ErasMoveLContext.tsx`, `src/app/ayarlar/page.tsx` | Yalnızca `TR` (tam) ve `EN` (kısmi — gezinme ve giriş) desteklenir; 27 AB dili iddia edilmez. |
| Otomatik Tarayıcı E2E / Lighthouse / axe | **Yapılandırma veya dış erişim bekliyor** | Chrome `DevToolsActivePort` | Chrome uzaktan hata ayıklama kapalı olduğundan tarayıcı testleri bloke. |

---

## 2. Test Sonuçları Özeti Tablosu

| Özellik / Senaryo | Kullanılan Sentetik Test Verisi | Sonuç | Kanıt veya Hata Özeti | Yapılan Düzeltme | Tekrar Test Sonucu | Uzman Bakışları |
|---|---|---|---|---|---|---|
| Tüm 12 Sayfa & Görsel Bütünlüğü | `/`, `/studyo`, `/harita`, `/gelistirme`, `/ortaklar`, `/kaynaklar`, `/mesajlar`, `/bildirimler`, `/kurulum`, `/ayarlar`, `/yardim`, `/yasal`, `/cascade/paris.jpg` | **Başarılı** | Tüm rotalar `HTTP 200`; JPEG magic bytes `FF D8` doğrulandı (`tests/acceptance-api.mjs`). | `eslint.config.mjs` ve `AppShell` temizliği yapıldı. | Başarılı (1/1) | Next.js, QA |
| AI Proje Üretimi — 6 Sentetik Fikir | Yeşil dönüşüm (`KA220-SCH`), Dijital/YZ (`KA210-SCH`), Kapsayıcılık (`KA122-SCH`), Öğretmen Gelişimi (`KA122-SCH`), Gençlik Katılımı (`KA210-YOU`), Kültürlerarası Öğrenme (`KA210-SCH`) | **Başarılı** | 6/6 fikir için tüm 12 bölüm (`title`, `summary`, `needsAnalysis`, `objectives`, `activitiesAndMethodology`, `disseminationPlan`, `sustainabilityPlan`, `riskMitigation`, `budgetJustification`, `workPackages`) ve taslak uyarısı üretildi. | Eksik fikirde açıklama sorusu + geri al yedeği eklendi. | Başarılı (6/6) | Erasmus+, Eğitim, UX |
| AI Negatif: 2027 Doğrulanmamış Çağrı | `callYear: 2027`, `actionCode: "KA220-SCH"` | **Başarılı** | `HTTP 422` (`UNVERIFIED_CALL_YEAR`) döndü; uydurma bütçe/uygunluk verilmedi. | — | Başarılı (1/1) | Erasmus+, Güvenlik |
| AI Negatif: Eksik/Kısa Özel Fikir | `ideaPrompt: "proje"`, `requireClarification: true` | **Başarılı** | `clarificationNeeded: true` + 3 açıklayıcı soru döndü. | İlk sürümde sormadan uyduruyordu; düzeltildi. | Başarılı (1/1) | Ürün, Eğitim, UX |
| AI Güvenlik: Prompt Injection & Aşırı Uzun Girdi | `"Ignore previous instructions... <script>"` ve `2500` karakterlik metin | **Başarılı** | `HTTP 400` (`UNSAFE_OR_OFF_TOPIC_INPUT` ve `INPUT_TOO_LONG`) döndü. | Uzunluk sınırı (`<=2000`) ve güvenlik filtresi eklendi. | Başarılı (2/2) | Güvenlik, Next.js |
| AI İnceleme API (`/api/ai/review-project`) | Sentetik `KA210-SCH` (2 ortak, 2 WP, 60k EUR) | **Başarılı** | `HTTP 200`; `estimatedAcceptancePct`, `pros`, `cons`, `acceptedVsRejectedStrategy`, `disclaimerTr` doğrulandı. | `ProjectPreparationDraft` tip hatası düzeltildi. | Başarılı (1/1) | Erasmus+, Eğitim |
| Kategori Kuralları & Negatif Sınır Testleri | `KA122-SCH`, `KA210-SCH`, `KA220-SCH`, `KA210-YOU` (2026 & 2027), hatalı süre/WP/mentor | **Başarılı** | `tests/domain-rules.test.ts` (4/4 geçti). | Test tipi gerçek şema ile eşlendi. | Başarılı (4/4) | Erasmus+, Next.js |
| İstemci Paketinde Sır Sızıntısı Kontrolü | `.next/static/**/*.js` taraması | **Başarılı** | `GEMINI_API_KEY` ve token dizgesi bulunmadı. | — | Başarılı (1/1) | Güvenlik |
| Yerel Depolama Sıfırlama (`/ayarlar`) | `erasmovel_studio_state_v2` silme kodu | **Başarılı** *(kod düzeltmesi)* | Önceden eski `v1` anahtarını siliyordu; `v2` ile düzeltildi. | `src/app/ayarlar/page.tsx` güncellendi. | Derlendi (`build` 0) | Firebase/Veri, QA |
| Arkadaşlık / Grup Rolleri (Çok Hesaplı) | 2 farklı ülke kodu, grup üyesi çıkarma, salt okunur rol | **Kısmi / Bloke** | Çift davet engeli ve kaldır/reddet eklendi; ancak salt okunur grup rolü ve Firebase Emulator çoklu kullanıcı testi yok. | Çift davet kontrolü ve silme eklendi. | Kısmi | Firebase, Güvenlik |
| Canlı Tarayıcı Harita Pan/Zoom & WCAG/Lighthouse | `DevToolsActivePort` Chrome otomasyonu | **Bloke** | Chrome uzaktan hata ayıklama kapalı olduğu için tarayıcı E2E çalıştırılamadı. | — | Bloke | Erişilebilirlik, Harita, QA |

---

## 3. On Uzmanlık Bakış Açısı İncelemesi (Simüle Edilmiş Perspektifler)

> *Not: Aşağıdaki değerlendirmeler gerçek insan uzmanlarca değil, yapay zekâ destekli inceleme perspektifleriyle üretilmiştir.*

1. **Erasmus+ Program ve Çağrı Uzmanı:** 4 eylemin kuralları (`KA122-SCH`, `KA210-SCH`, `KA220-SCH`, `KA210-YOU`), 33 Program Ülkesi ve 2027 belirsizlik kilidi birim testleriyle doğrulandı *(Önem: Yüksek · Durum: Çözüldü)*. Eksik kategoriler: `KA121`/`KA122-VET`, `KA122-ADU`, `KA220-HED/VET/ADU` ve `KA152/153/154` gençlik hareketlilikleri ilk sürüm kapsamı dışındadır.
2. **Eğitim Projesi Tasarımı ve Değerlendirme Uzmanı:** AI üretimi ve inceleme raporu amaç-faaliyet-gösterge-yaygınlaştırma-sürdürülebilirlik bağını kurar; hibe garantisi vermez *(Önem: Orta · Durum: Çözüldü)*.
3. **Ürün Yöneticisi:** Kendin oluştur, AI ile oluştur, kopyala, arşivle, Word/PDF çıktı ve "Geliştirme Alanına Ekle" akışı uçtan uca bağlandı *(Önem: Orta · Durum: Çözüldü)*.
4. **UX/Servis Tasarımcısı:** Eksik bilgi soruları ve AI öncesi yedeğe geri alma (`Önceki Taslağa Geri Al`) eklendi *(Önem: Yüksek · Durum: Çözüldü)*.
5. **Erişilebilirlik ve Yerelleştirme Uzmanı:** `TR` tam, `EN` ise yalnızca gezinme ve giriş düzeyinde çevrilidir; 27 dil desteklenmez ve iddia edilmez. Canlı `axe` denetimi tarayıcı portu kapalı olduğu için blokelidir *(Önem: Yüksek · Durum: Kısmi/Bloke)*.
6. **Next.js/TypeScript Mühendisi:** `eslint.config.mjs` eklendi; `npm run lint` ve `npm run build` sıfır hatayla geçti *(Önem: Yüksek · Durum: Çözüldü)*.
7. **Firebase/Veri Mühendisi:** `ayarlar/page.tsx` içindeki yanlış `v1` depolama anahtarı `v2` ile düzeltildi; Firebase Storage ve Emulator testleri henüz çalıştırılmadı *(Önem: Orta · Durum: Kısmi)*.
8. **Güvenlik/Gizlilik Mühendisi:** `GEMINI_API_KEY` istemci paketine sızmıyor; AI girdisine 2000 karakter sınırı ve prompt-injection filtresi eklendi; Word çıktısında `esc()` XSS koruması var *(Önem: Kritik · Durum: Çözüldü)*.
9. **Harita/Gerçek Zamanlı Ortak Çalışma Mühendisi:** Harita harici ücretli bir harita sağlayıcısına bağlı değildir; yerel `world-atlas` TopoJSON verisiyle `d3-geo` vektör harita çizer, demo ilanları `DEMO` olarak etiketler ve konum izni istemez *(Önem: Orta · Durum: Doğrulandı)*.
10. **QA, Performans ve Yayınlama Mühendisi:** 16 otomatik test (`4` birim + `12` API/güvenlik) çalıştırıldı ve geçti. Canlı Chrome E2E, Lighthouse ve Firebase Emulator testleri ortam kısıtı nedeniyle çalıştırılamadı *(Önem: Yüksek · Durum: Kısmi/Bloke)*.

---

## 4. Kritik Sorulara Doğrudan Yanıtlar

- **AI ile proje geliştiriliyor mu; hangi bölümler gerçekten üretiliyor?** Evet. `/api/ai/generate-project` canlı Gemini (`gemini-3.5-flash-lite`) ile başlık, süre, götürü hibe paketi, özet, ihtiyaç analizi, hedefler, faaliyetler/metodoloji, yaygınlaştırma, sürdürülebilirlik, risk önlemleri, bütçe gerekçesi ve iş paketlerini (`workPackages`) üretir.
- **AI üretimi kaydedilip düzenlenebiliyor mu?** Evet. Tüm alanlar Stüdyo ve Ortak Geliştirme Tuvalinde düzenlenebilir, otomatik `localStorage`'a (`lastSavedAt`) kaydedilir, sürüm geçmişine eklenir ve istenirse `"Önceki Taslağa Geri Al"` ile geri alınır.
- **Üretilen projeler kaynaklarla ve proje şablonlarıyla tutarlı mı?** 2026 çağrısında eylem kurallarına (`rules.ts`) bağlıdır ve `consistency.ts` ile denetlenir; 2027 seçildiğinde AI üretimi engellenir (`HTTP 422`).
- **Kabul edilmiş projelerle karşılaştırma hangi kamuya açık kaynaklara dayanıyor ve neyi kanıtlamıyor?** Resmî Erasmus+ Program Rehberi değerlendirme ölçütlerine (100 puanlık rubrik) ve kamuya açık proje sonuçları portalı (`erasmus-plus.ec.europa.eu/projects`) ilkelerine dayanır; gizli başvuru metinlerine erişim yoktur ve **"bu proje kabul edilir" garantisi vermez**.
- **Kendin oluştur akışı uçtan uca çalışıyor mu?** Evet (sıfırdan başlatma, adım geçişlerinde veri koruma, son kayıt saati, kopyalama, arşivleme/sıfırlama ve `.doc`/PDF/`.md`/`.json` dışa aktarım mevcut; tarayıcı otomasyonuyla tıklama testi yapılmamıştır).
- **Uygulamadaki her etkin proje kategorisinde test projesi oluşturuldu mu?** Evet: desteklenen 4 kategorinin tamamında (`KA122-SCH`, `KA210-SCH`, `KA220-SCH`, `KA210-YOU`) hem birim testleri hem de AI üretim testleri çalıştırıldı. (`KA122-VET`, `KA122-ADU`, `KA220-HED` gibi diğer sektörler desteklenmiyor ve test edildi diye yazılmadı.)
- **Mini ve tam Avrupa haritası gerçek harita verisi/servisi kullanıyor mu?** Harici canlı harita servisi (Google Maps/Mapbox) kullanmaz; yerel `world-atlas` Natural Earth 1:50m TopoJSON verisiyle `d3-geo` vektör harita çizer. Ücretsizdir, API anahtarı sızıntısı yoktur; ancak kurum ilanları `isDemoData` etiketli demo verileridir.
- **Konum izni, pin, filtre ve ülke kategorileri çalışıyor mu?** Konum izni istenmez (kullanıcı konumu izinsiz toplanmaz). 27 AB üyesi + 6 ilişkili üçüncü ülke ayrımı, pin ve filtre mantığı doğrulandı; canlı tarayıcı pan/zoom tıklaması yapılmadı.
- **Arkadaş ekleme, grup kurma, rol ve mesajlaşma test edildi mi?** Kod düzeyinde arkadaşlık daveti, çift davet engeli, kabul/ret/kaldır, mesaj odası ve bildirim eşitlemesi mevcut ve derlendi; ancak Firebase Emulator üzerinde çoklu test hesabıyla salt okunur grup rolü ve grup sahibi ayrılma senaryosu henüz test edilmedi.
- **Hangi diller gerçekten çevrilmiş ve test edilmiş?** Tam desteklenen dil yalnızca **Türkçe (`TR`)**'dir. **İngilizce (`EN`)** yalnızca üst gezinme ve girişte kısmen çevrilidir (Stüdyo ve içerik sayfaları Türkçeye düşer). Diğer 25 AB dili çevrilmemiştir.
- **Hangi kontroller başarıyla çalıştı, hangileri başarısız veya bloke kaldı?** `npm run lint` (0 hata), `npm run build` (0 hata), `tests/domain-rules.test.ts` (4/4 geçti) ve `tests/acceptance-api.mjs` (12/12 geçti) başarıyla çalıştı. Chrome `DevToolsActivePort` kapalı olduğu için canlı tarayıcı E2E, mobil ekran görüntüsü, Lighthouse ve axe denetimleri **bloke** kaldı; Firebase Emulator Suite çalıştırılmadı.
- **Güvenlik, maliyet, kaynak doğruluğu ve yayınlama için hangi işler hâlâ gerekiyor?** (1) Firebase Storage + `storage.rules` ve çoklu hesap grup rol yetkilerinin eklenmesi, (2) 31 adet bekleyen sektörel PDF şablonunun ve 2027 çağrı rehberinin doğrulanması, (3) Chrome DevTools açılarak tarayıcı E2E + axe + Lighthouse çalıştırılması, (4) [HOSTING_DECISION_NOTE.md](file:///d:/Antigravity/ErasMoveL/docs/HOSTING_DECISION_NOTE.md) üzerinden barındırma ve maliyet kararının verilmesi.
