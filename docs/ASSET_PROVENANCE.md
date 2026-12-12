# ErasMoveL — Görsel ve Veri Kaynakçası (Provenance & Lisans Belgesi)

## 1. Giriş Ekranı Fotoğraf Şeridi (`/public/cascade/*.jpg`)

Kullanıcı tasarım gereksinimi doğrultusunda, referans ZIP paketindeki (`stitch_erasmus_ai_project_generator_(2).zip`) giriş ekranı fotoğraf şeridi kaldırılmamış ve ilgisiz stok görsellerle değiştirilmemiştir.

- **Dosyalar:**
  - `public/cascade/paris.jpg`
  - `public/cascade/stem_lab.jpg`
  - `public/cascade/prague.jpg`
  - `public/cascade/teacher_workshop.jpg`
  - `public/cascade/campus_exchange.jpg`
  - `public/cascade/rome.jpg`
  - `public/cascade/amsterdam.jpg`
  - `public/cascade/barcelona.jpg`
- **Kaynak:** Tasarım referansındaki `lh3.googleusercontent.com/aida/...` (Stitch / AIDA tasarım prototipi) bağlantılarından çalışma kararlılığı için yerel olarak önbelleğe alınmıştır.
- **Lisans Durumu (Belirsiz / Doğrulanmalı):** Referans ZIP paketi içinde bu 8 görsele ait açık bir stok fotoğraf lisansı veya fotoğrafçı atfı yer almamaktadır. Uygulama kamuya açık veya ticari olarak yayınlanmadan önce bu görsellerin lisans hakları doğrulanmalı ya da kurumun kendi telif onaylı Erasmus+ etkinlik fotoğraflarıyla değiştirilmelidir.

## 2. Harita Sınır Verisi

- **Paket:** `world-atlas` (`countries-50m.json`)
- **Veri Kaynağı:** Natural Earth (1:50m Cultural Vectors — Public Domain / Kamu Malı).

## 3. Erasmus+ Kural ve Çağrı Kaynakları

- **Birincil Kaynak:** European Commission — *Erasmus+ Programme Guide* (`https://erasmus-plus.ec.europa.eu/erasmus-programme-guide`)
- **Ulusal Kaynak:** Türkiye Ulusal Ajansı (`https://www.ua.gov.tr/`)
- **Kural Motoru Dosyası:** `src/lib/erasmus/rules.ts` (Eylem türü, çağrı yılı, kaynak URL'si ve doğrulama durumu alanlarıyla sürümlendirilmiştir).
