# ErasMoveL — Mimari Karar Kayıtları (`architecture-decisions.md`)

**Son Güncelleme:** 2026-12-12

## ADR-01: Platform Bağımsız Next.js Dağıtım Mimarisi
- **Karar:** Uygulama `next.config.ts` içinde `output: "standalone"` ve `images: { unoptimized: true }` ile yapılandırılmıştır.
- **Gerekçe:** Yayınlama platformu kesinleşmediğinden Vercel, Firebase App Hosting, Cloud Run veya kendi Docker sunucusuna taşınabilirlik sağlanmıştır. Ayrıntılı maliyet ve uyumluluk analizi `docs/HOSTING_DECISION_NOTE.md` dosyasındadır.

## ADR-02: Sürümlü Erasmus+ Kural Motoru ve 2027 Doğrulama Kilidi
- **Karar:** `src/lib/erasmus/rules.ts` tüm eylem kurallarını (KA122-SCH, KA210-SCH, KA220-SCH, KA210-YOU) çağrı yılı (`2026` / `2027`), kaynak URL'si ve `verificationState` alanıyla sürümler.
- **Gerekçe:** 2027 çağrı rehberi henüz doğrulanmadığı için `needs_official_verification` olarak işaretlenir; arayüz ve YZ servisleri doğrulanmamış çağrı için kesin bütçe veya uygunluk tavsiyesi üretmez.

## ADR-03: Sunucu Tarafı Yapay Zekâ ve Gizli Anahtar Güvenliği
- **Karar:** Tüm Gemini API çağrıları (`/api/ai/generate-project` ve `/api/ai/review-project`) yalnızca Next.js App Router sunucu rotalarında çalıştırılır; `GEMINI_API_KEY` istemci paketine (`NEXT_PUBLIC_*`) asla açılmaz.
- **Model:** `gemini-3.5-flash-lite` (ortam değişkeni `GEMINI_MODEL` ile değiştirilebilir).

## ADR-04: Gerçek Zamanlı Ortak Düzenleme Stratejisi (Aşamalı Mimari)
- **Mevcut Durum:** Firebase Auth + Cloud Firestore oda bazlı (`rooms/{roomCode}`) senkronizasyon + tarayıcı içi sekmeler arası `BroadcastChannel` anlık eşitleme.
- **Gelecek Aşama (CRDT / Yjs):** Çok kullanıcılı aynı paragraf içi karakter düzeyinde çakışma çözümü gerektiğinde `Yjs` + WebSocket (`y-websocket` veya Firestore `yjs` sağlayıcısı) katmanına geçilebilir; mevcut `ErasMoveLContext` soyutlaması bu geçişi bileşenleri bozmadan destekleyecek şekilde ayrıştırılmıştır.

## ADR-05: Avrupa Haritası ve Ülke Kategorizasyonu
- **Karar:** `d3-geo` + `world-atlas` (Natural Earth 1:50m) vektör harita kullanılır; harici ücretli harita API anahtarı zorunluluğu yoktur.
- **Veri Ayrımı:** Ülkeler tek tip gösterilmez: (1) AB Üyesi Ülkeler, (2) Programa İlişkili Üçüncü Ülkeler (TR, NO, IS, LI, MK, RS), (3) İlişkili Olmayan Üçüncü Ülkeler ayrı renk/lejant ve erişilebilir tablo görünümüyle sunulur. Demo verileri açıkça `DEMO` etiketi taşır.

## ADR-06: İkili (Binary) Görsel Bütünlüğü ve Varlık Kaynakçası
- **Karar:** Giriş şelalesi fotoğrafları `public/cascade/*.jpg` altında yerel barındırılır ve `.gitattributes` ile `binary` olarak işaretlenir (Windows CRLF bozulmasını önlemek için). Kaynak ve lisans durumu `docs/ASSET_PROVENANCE.md` içinde belgelenir.
