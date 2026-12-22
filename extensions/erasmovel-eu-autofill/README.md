# ErasMoveL — AB Erasmus+ Otomatik Form Doldurucu (Chrome / Edge Eklentisi)

Bu Manifest V3 eklentisi, ErasMoveL platformunda hazırladığınız (manuel veya Yapay Zeka ile üretilmiş) **KA122-ADU, KA122-SCH, KA121-VET, KA210 ve KA220** projelerini zaten giriş yapmış olduğunuz `https://webgate.ec.europa.eu/app-forms/` başvuru sayfanızda **tek tıkla** doldurur.

## Kurulum (10 Saniye)

1. Chrome'da `chrome://extensions` (veya Edge'de `edge://extensions`) adresini açın.
2. Sağ üstten **Geliştirici Modu (Developer mode)** anahtarını açın.
3. **Paketlenmemiş öğe yükle (Load unpacked)** butonuna tıklayın ve bu klasörü seçin:
   `d:\Antigravity\ErasMoveL\extensions\erasmovel-eu-autofill`

## Kullanım

1. ErasMoveL'de (`/gelistirme` Adım 10 veya `/studyo` üretim önizleme modalında) **"AB Portalı Eklentisine Gönder"** butonuna tıklayın (isterseniz indirdiğiniz `.json` dosyasını eklentiden **".json Yükle"** ile de seçebilirsiniz).
2. Tarayıcıda kendi EU Login oturumunuzla `https://webgate.ec.europa.eu/app-forms/...` üzerindeki taslak proje sayfanızı açın.
3. İsterseniz sağ altta açılan **"ErasMoveL: Tüm Alanları Doldur"** hızlı çubuğuna, isterseniz eklenti penceresindeki **"Tüm Bölümleri Tek Tıkla Doldur"** butonuna tıklayın. (İsteğe bağlı **"Proje sayfasına girildiğinde otomatik başlat"** anahtarını da açabilirsiniz.)

## Güvenlik ve Sınırlar

- EU Login şifreleriniz, çerezleriniz veya token'larınız **asla okunmaz/saklanmaz**.
- **`Submit Application`** ve **`Delete Application`** butonlarına eklenti **kod düzeyinde asla tıklayamaz**.
- `Annexes` (`Declaration on Honour` imzalı PDF yükleme) güvenlik gereği kullanıcı tarafından tamamlanır.
