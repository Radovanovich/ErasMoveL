# ErasMoveL — Barındırma (Hosting) ve Harita Sağlayıcısı Teknik Karar Notu

> **Durum:** Yayınlama platformu henüz seçilmemiştir. Kullanıcı adına herhangi bir hesap açılmamış, ücretli kaynak başlatılmamış ve dış yayın yapılmamıştır.

Uygulama, tek bir bulut sağlayıcısına kilitlenmeyecek biçimde (`next.config.ts` içinde `output: "standalone"` ve sağlayıcı-bağımsız standart Next.js App Router yapısı ile) hazırlanmıştır.

---

## 1. Barındırma Platformlarının Karşılaştırması

| Kriter | Vercel | Firebase App Hosting (SSR) / Klasik Firebase Hosting | Cloudflare Workers (OpenNext / vinext) | Google Cloud Run / Kendi Sunucunuz (Docker VPS) |
| :--- | :--- | :--- | :--- | :--- |
| **Next.js Uyumu** | Doğal (native) App Router, SSR, Route Handlers ve Edge desteği. Sıfır ek adaptör. | **Firebase App Hosting:** `output: "standalone"` ile tam Next.js SSR desteği (arka planda Cloud Run kullanır). **Klasik Firebase Hosting:** Yalnızca statik dışa aktarım (`output: "export"`) için uygundur; sunucu tarafı YZ/API rotaları için Cloud Functions gerekir. | Edge çalışma zamanında yüksek hız; ancak Node.js yerel modülleri için adaptör katmanı (`@opennextjs/cloudflare` veya `vinext`) gerektirir. | `output: "standalone"` sayesinde standart bir Node 20/22 konteyneriyle %100 taşınabilir ve sıfır platform bağımlılığı. |
| **Firebase Entegrasyonu (Auth / Firestore)** | İstemci SDK'sı doğrudan çalışır; sunucu tarafında Firebase Admin SDK ortam değişkenleriyle (`FIREBASE_SERVICE_ACCOUNT`) kolayca bağlanır. | Aynı Google Cloud projesi içinde doğal IAM ve gizli anahtar (Secret Manager) entegrasyonu; ek kimlik doğrulama köprüsü gerektirmez. | İstemci SDK'sı sorunsuz; sunucu tarafında REST/Web Crypto tabanlı hafif doğrulama tercih edilmelidir. | Google Cloud Run seçilirse yerleşik Service Account ile sıfır anahtar yönetimi; haricî VPS'te standart ortam değişkeni. |
| **Maliyet Yapısı** | Başlangıç için ücretsiz (Hobby - ticari olmayan); kurumsal/ekip kullanımında koltuk başına sabit ücret ($20/üye) + bant genişliği aşımı riski. | **App Hosting:** Kullandıkça öde (Blaze planı zorunlu, düşük trafikte ücretsiz katman kotaları mevcut, öngörülebilir Cloud Run maliyeti). **Klasik Hosting:** Ücretsiz Spark katmanı çok cömerttir fakat SSR sunmaz. | Çok düşük maliyetli ücretsiz/başlangıç katmanı ($5/ay Workers Paid) ve ücretsiz egress avantajı. | **Cloud Run:** Sıfıra ölçeklenir (trafik yokken ~0 €). **VPS (Hetzner vb.):** Sabit aylık 4–8 €; trafik sürprizi yoktur. |
| **Bakım Kolaylığı** | Çok yüksek (Git push ile otomatik önizleme ve dağıtım). | Yüksek (GitHub entegrasyonlu otomatik derleme; Firebase ekosistemi tek panelde toplanır). | Orta (Adaptör güncellemelerini takip etmek gerekir). | Cloud Run: Orta-Yüksek. Kendi VPS'iniz: Orta-Düşük (SSL, güvenlik yamaları ve yedekleme size aittir). |

### Özet Öneri
1. **Veritabanı ve kimlik doğrulama için Firebase (Auth + Firestore) kullanılacaksa:** Tüm altyapıyı tek Google Cloud/Firebase projesinde tutmak ve koltuk başı ücret ödememek için **Firebase App Hosting** (veya doğrudan **Google Cloud Run**) en dengeli seçenektir.
2. **En hızlı kurulum ve önizleme bağlantıları öncelikliyse (küçük ekip):** **Vercel** en zahmetsiz geliştirici deneyimini sunar; ancak çok kişili ekipte koltuk maliyeti göz önünde bulundurulmalıdır.
3. **Kurumsal veri egemenliği veya sabit bütçe zorunluysa:** Mevcut `output: "standalone"` çıktısı standart bir `Dockerfile` ile herhangi bir Avrupa merkezli VPS veya kurum içi sunucuya doğrudan taşınabilir.

---

## 2. Harita Sağlayıcısı ve Coğrafi Veri Karar Notu

ErasMoveL'de ortak haritası için üç seçenek teknik, gizlilik ve maliyet yönünden değerlendirilmiştir:

1. **Seçilen Yaklaşım — İstemci Tarafı Vektör Harita (`d3-geo` + `topojson-client` + `world-atlas` Natural Earth 1:50m):**
   - **Maliyet:** **0 € / ay** (Harita yükleme/tile kotası, kredi kartı zorunluluğu veya API anahtarı sızıntısı riski yoktur).
   - **Gizlilik (KVKK / GDPR):** Üçüncü taraf harita sunucularına kullanıcı IP'si veya izleme çerezi göndermez. Kullanıcının GPS konumu izinsiz istenmez.
   - **Erasmus+ Uygunluk Katmanı:** AB Üyesi Ülkeler (27), Programa İlişkili Üçüncü Ülkeler (6) ve İlişkili Olmayan Üçüncü Ülkeler doğrudan çağrı yılı + eylem türü kural motoruna göre poligon düzeyinde renklendirilir.
2. **Alternatif — MapLibre GL JS + Protomaps / OpenFreeMap (Sokak Düzeyi Gerekirse):**
   - Gelecekte şehir içi sokak/kampüs düzeyinde yakınlaştırma gerekirse açık kaynaklı MapLibre GL JS'e geçiş yapılabilir; Mapbox ticari lisans maliyetinden kaçınılır.
3. **Elenen Seçenek — Google Maps JS API / Ticari Mapbox:**
   - Yüksek trafikte oturum başına maliyet oluşturması, API anahtarı gerektirmesi ve ülke bazlı Erasmus+ uygunluk boyamasını ağırlaştırması nedeniyle ilk aşamada tercih edilmemiştir.
