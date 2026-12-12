# ErasMoveL — Firebase (Google Giriş + Firestore Gerçek Zamanlı Veritabanı) ve Gemini API Kurulum Rehberi

ErasMoveL'in tüm istemci ve sunucu kodu **Firebase Auth (Google ile Giriş)**, **Cloud Firestore (gerçek zamanlı harita duyuruları, arkadaşlıklar, mesajlaşma ve çoklu bilgisayar ortak proje düzenleme)** ile **Gemini API (`/api/ai/generate-project`)** için hazırdır.

> Güvenlik ve yetkilendirme ilkesi gereği sizin adınıza yeni bir bulut projesi açılmamış veya ücretli hizmet başlatılmamıştır. Aşağıdaki 4 adımı uyguladığınızda tüm canlı bulut özellikleri otomatik devreye girer.

---

## 1. Firebase CLI Girişi ve Proje Seçimi

```powershell
npx -y firebase-tools@latest login
npx -y firebase-tools@latest projects:list
```

Mevcut projenizi seçin (veya Firebase Console'dan yeni bir proje oluşturup seçin):

```powershell
npx -y firebase-tools@latest use <PROJE_ID>
```

## 2. Güvenlik Kuralları ve İndeksleri Yükleme

Uzman güvenlik kuralları [`firestore.rules`](../firestore.rules) ve bileşik sorgu indeksleri [`firestore.indexes.json`](../firestore.indexes.json) dosyalarında hazırdır:

```powershell
npx -y firebase-tools@latest deploy --only firestore:rules,firestore:indexes
```

Firebase Console → **Authentication → Sign-in method** bölümünden **Google** sağlayıcısını etkinleştirin ve **Authorized domains** listesinde `localhost` ile yayın alan adınızın bulunduğunu doğrulayın.

## 3. Ortam Değişkenlerini (`.env.local`) Tanımlama

[`.env.example`](../.env.example) dosyasını `.env.local` adıyla kopyalayıp Firebase Web App yapılandırmanızı ve Google AI Studio'dan alacağınız `GEMINI_API_KEY` anahtarını girin:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...

GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.5-flash-lite
```

## 4. Uygulamayı Başlatma

```powershell
npm run dev
```

`.env.local` dolu olduğunda:
- Giriş ekranındaki **Google ile Giriş Yap / Üye Ol** düğmesi gerçek Firebase Google OAuth penceresini açar.
- Avrupa haritasında yayınlanan iş birliği duyuruları `announcements` koleksiyonuna yazılır ve tüm kullanıcıların haritasında yanıp sönen yeşil alarm simgesiyle anında görünür.
- **Ortak Geliştirme Alanı (`/gelistirme`)** aynı oda koduna katılan tüm katılımcıların bilgisayarları arasında `projects/{odaKodu}` belgesini gerçek zamanlı eşitler.
- **Proje Stüdyosu (`/studyo`)** içindeki **Yapay Zekâ ile Oluştur** düğmesi, doğrulanmış 2026 Erasmus+ kurallarını bağlam alarak Gemini API üzerinden eksiksiz proje taslağı üretir.
