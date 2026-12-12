# ErasMoveL

**ErasMoveL** (*Erasmus ile Keşfet ve Öğren*), okul eğitimi ve gençlik alanındaki Erasmus+ proje ekiplerinin **sürümlü çağrı kurallarına uygun başvuru hazırlık taslakları** geliştirmesi, **Avrupa ortaklık haritasında** uygun ülke kategorilerine göre kurumlarla eşleşmesi ve ortaklarıyla aynı çalışma alanında iş birliği yapması için tasarlanmış taşınabilir bir Next.js web uygulamasıdır.

> **Yayınlama Platformu Durumu:** Yayınlama platformu henüz seçilmemiştir. Uygulama `output: "standalone"` yapılandırmasıyla Vercel, Firebase App Hosting, Google Cloud Run, Cloudflare veya standart Docker sunucularına taşınabilir biçimde hazırlanmıştır. Ayrıntılı karşılaştırma için [`docs/HOSTING_DECISION_NOTE.md`](./docs/HOSTING_DECISION_NOTE.md) belgesini inceleyin.

## Öne Çıkan Özellikler

- **Özgün Karşılama & Giriş Ekranı (`/`):** Dikey kaydırma gerektirmeyen tek ekran düzeni, yavaş akan dinamik renk bulutu (`prefers-reduced-motion` duyarlı) ve korunan çok sütunlu şelale fotoğraf şeridi (kaynak ve lisans durumu [`docs/ASSET_PROVENANCE.md`](./docs/ASSET_PROVENANCE.md) içinde belgelenmiştir).
- **Avrupa Ortaklık ve Uygunluk Haritası (`/harita` ve Stüdyo Mini Haritası):**
  - 27 **AB Üyesi Ülke**, 6 **Erasmus+ Programına İlişkili Üçüncü Ülke** (TR, NO, IS, LI, MK, RS) ve **Programa İlişkili Olmayan Üçüncü Ülkeler** sabit bir liste yerine seçilen eylem türü ve çağrı yılına göre ayrı kategorilerde gösterilir.
  - Yakınlaştırma/kaydırma, odaklama, ülke/bölge/eylem/konu/durum/ilan türü filtreleri, harita-liste eş zamanlı vurgu ve klavye/ekran okuyucu uyumlu erişilebilir tablo görünümü.
  - İzinsiz konum toplanmaz; örnek veriler açıkça **Demo Verisi** olarak etiketlenir.
- **Eylem Türüne Duyarlı Proje Stüdyosu (`/studyo`):**
  - `KA122-SCH` (tek başvuru sahibi + ev sahibi kurumlar, 6–18 ay, birim maliyet + 2026 Job Shadowing aynı mentorda en fazla 2 katılımcı kuralı),
  - `KA210-SCH` & `KA210-YOU` (en az 2 Program Ülkesinden 2 kurum, 6–24 ay, 30.000 / 60.000 EUR sabit götürü hibe),
  - `KA220-SCH` (en az 3 Program Ülkesinden 3 kurum, 12–36 ay, 120.000 / 250.000 / 400.000 EUR iş paketi tabanlı sabit hibe).
  - Otomatik teknik tutarlılık denetimi ve sürümlü **Başvuru Hazırlık Taslağı** (`.md` ve `.json`) dışa aktarımı.
- **Tamamlayıcı Ürün Sayfaları:**
  - Ortak Geliştirme Tuvali, Görevler ve Sürüm Geçmişi (`/gelistirme`)
  - Kurum Profilleri, OID ve Ekip Davetleri (`/ortaklar`)
  - Sürümlü Çağrı Kuralları ve Resmî Kaynak Kütüphanesi (`/kaynaklar`)
  - Mesaj Kutusu ve Konsorsiyum Odaları (`/mesajlar`)
  - Bildirim Merkezi (`/bildirimler`)
  - İlk Kurulum & Kurum Profili (`/kurulum`), Hesap/Veri Yönetimi (`/ayarlar`), Yardım & SSS (`/yardim`), Gizlilik & Görsel Kaynakçası (`/yasal`)

## Yerel Çalıştırma

```bash
npm install
npm run dev
```

Üretim derlemesi doğrulaması:

```bash
npm run build
```
