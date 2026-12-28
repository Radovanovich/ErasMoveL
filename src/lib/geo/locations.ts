/**
 * ErasMoveL Gerçek Coğrafi Konum Çözümleyici (WGS84 [Boylam / lon, Enlem / lat]).
 * - Türkiye'nin 81 ilinin tamamı (gerçek il merkezi koordinatları)
 * - Tekirdağ'ın tüm 11 ilçesi dahil Türkiye'nin başlıca ilçeleri
 * - 33 Erasmus+ Program Ülkesinin başlıca şehirleri
 * - Türkçe büyük/küçük harf ("TEKİRDAĞ", "Çerkezköy", "İSTANBUL", "Iğdır" vb.) duyarlı normalizasyon
 * - Eski "Ankara merkezine sabitlenmiş" kayıtları il/ilçe/kurum adına göre otomatik düzeltme (auto-heal)
 */

import trProvincesFullRaw from "./tr-provinces-full.json";

export interface GeoDistrictRecord {
  name: string;
  coordinates: [number, number]; // [lon, lat]
}

export interface TrProvinceRecord {
  plate: string;
  name: string;
  coordinates: [number, number]; // [lon, lat]
  districts: GeoDistrictRecord[];
}

export interface ResolvedGeoLocation {
  countryIso2: string;
  city: string;
  district?: string;
  displayLabel: string;
  coordinates: [number, number]; // [lon, lat]
  matchedBy: "exact_coordinates" | "district" | "province_or_city" | "institution_hint" | "country_fallback";
}

/**
 * Türkçe karakterleri ve aksanları güvenli biçimde ASCII arama anahtarına dönüştürür.
 * Örn: "TEKİRDAĞ" -> "tekirdag", "Çerkezköy" -> "cerkezkoy", "IĞDIR" -> "igdir"
 */
export function normalizePlaceKey(value: string): string {
  if (!value) return "";
  return value
    .trim()
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .replace(/ı/g, "i")
    .replace(/Ğ/g, "g")
    .replace(/ğ/g, "g")
    .replace(/Ü/g, "u")
    .replace(/ü/g, "u")
    .replace(/Ş/g, "s")
    .replace(/ş/g, "s")
    .replace(/Ö/g, "o")
    .replace(/ö/g, "o")
    .replace(/Ç/g, "c")
    .replace(/ç/g, "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s/-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const TR_PROVINCES: TrProvinceRecord[] = [
  {
    plate: "01",
    name: "Adana",
    coordinates: [35.3213, 37.0],
    districts: [
      { name: "Seyhan", coordinates: [35.3189, 36.9914] },
      { name: "Çukurova", coordinates: [35.2836, 37.0431] },
      { name: "Yüreğir", coordinates: [35.3489, 36.9886] },
      { name: "Sarıçam", coordinates: [35.4244, 37.0322] },
      { name: "Ceyhan", coordinates: [35.8174, 37.0247] },
      { name: "Kozan", coordinates: [35.8157, 37.4552] },
    ],
  },
  {
    plate: "02",
    name: "Adıyaman",
    coordinates: [38.2786, 37.7648],
    districts: [
      { name: "Merkez", coordinates: [38.2786, 37.7648] },
      { name: "Kahta", coordinates: [38.6221, 37.7839] },
      { name: "Besni", coordinates: [37.8611, 37.6928] },
    ],
  },
  {
    plate: "03",
    name: "Afyonkarahisar",
    coordinates: [30.5387, 38.7569],
    districts: [
      { name: "Merkez", coordinates: [30.5387, 38.7569] },
      { name: "Sandıklı", coordinates: [30.2683, 38.465] },
      { name: "Dinar", coordinates: [30.1656, 38.065] },
      { name: "Bolvadin", coordinates: [31.0486, 38.7119] },
    ],
  },
  {
    plate: "04",
    name: "Ağrı",
    coordinates: [43.0513, 39.7191],
    districts: [
      { name: "Merkez", coordinates: [43.0513, 39.7191] },
      { name: "Doğubayazıt", coordinates: [44.0842, 39.5469] },
      { name: "Patnos", coordinates: [42.8542, 39.2347] },
    ],
  },
  {
    plate: "05",
    name: "Amasya",
    coordinates: [35.833, 40.6539],
    districts: [
      { name: "Merkez", coordinates: [35.833, 40.6539] },
      { name: "Merzifon", coordinates: [35.4611, 40.8733] },
      { name: "Suluova", coordinates: [35.6478, 40.8317] },
    ],
  },
  {
    plate: "06",
    name: "Ankara",
    coordinates: [32.8597, 39.9334],
    districts: [
      { name: "Çankaya", coordinates: [32.8603, 39.9035] },
      { name: "Keçiören", coordinates: [32.8636, 39.9978] },
      { name: "Yenimahalle", coordinates: [32.8058, 39.9669] },
      { name: "Mamak", coordinates: [32.9219, 39.9322] },
      { name: "Etimesgut", coordinates: [32.6675, 39.9486] },
      { name: "Sincan", coordinates: [32.5819, 39.9658] },
      { name: "Altındağ", coordinates: [32.8722, 39.9539] },
      { name: "Gölbaşı", coordinates: [32.8069, 39.7911] },
      { name: "Pursaklar", coordinates: [32.9022, 40.0394] },
      { name: "Polatlı", coordinates: [32.1472, 39.5842] },
      { name: "Beypazarı", coordinates: [31.9211, 40.1675] },
    ],
  },
  {
    plate: "07",
    name: "Antalya",
    coordinates: [30.7133, 36.8969],
    districts: [
      { name: "Muratpaşa", coordinates: [30.7289, 36.885] },
      { name: "Konyaaltı", coordinates: [30.6356, 36.8686] },
      { name: "Kepez", coordinates: [30.7031, 36.935] },
      { name: "Alanya", coordinates: [31.9998, 36.5437] },
      { name: "Manavgat", coordinates: [31.4431, 36.7867] },
      { name: "Serik", coordinates: [31.1008, 36.9169] },
      { name: "Kaş", coordinates: [29.6417, 36.2019] },
      { name: "Kemer", coordinates: [30.5594, 36.5978] },
    ],
  },
  {
    plate: "08",
    name: "Artvin",
    coordinates: [41.8183, 41.1828],
    districts: [
      { name: "Merkez", coordinates: [41.8183, 41.1828] },
      { name: "Hopa", coordinates: [41.4192, 41.3906] },
      { name: "Arhavi", coordinates: [41.3056, 41.3514] },
    ],
  },
  {
    plate: "09",
    name: "Aydın",
    coordinates: [27.8458, 37.8444],
    districts: [
      { name: "Efeler", coordinates: [27.8458, 37.8444] },
      { name: "Nazilli", coordinates: [28.3206, 37.9125] },
      { name: "Söke", coordinates: [27.4103, 37.7508] },
      { name: "Kuşadası", coordinates: [27.2597, 37.8579] },
      { name: "Didim", coordinates: [27.2694, 37.3767] },
    ],
  },
  {
    plate: "10",
    name: "Balıkesir",
    coordinates: [27.886, 39.6484],
    districts: [
      { name: "Karesi", coordinates: [27.8825, 39.6531] },
      { name: "Altıeylül", coordinates: [27.8919, 39.6392] },
      { name: "Bandırma", coordinates: [27.9767, 40.3522] },
      { name: "Edremit", coordinates: [27.0244, 39.5961] },
      { name: "Ayvalık", coordinates: [26.6928, 39.3192] },
      { name: "Gönen", coordinates: [27.6539, 40.1047] },
    ],
  },
  {
    plate: "11",
    name: "Bilecik",
    coordinates: [29.9793, 40.1426],
    districts: [
      { name: "Merkez", coordinates: [29.9793, 40.1426] },
      { name: "Bozüyük", coordinates: [30.0367, 39.9078] },
    ],
  },
  {
    plate: "12",
    name: "Bingöl",
    coordinates: [40.4983, 38.8854],
    districts: [{ name: "Merkez", coordinates: [40.4983, 38.8854] }],
  },
  {
    plate: "13",
    name: "Bitlis",
    coordinates: [42.1095, 38.4006],
    districts: [
      { name: "Merkez", coordinates: [42.1095, 38.4006] },
      { name: "Tatvan", coordinates: [42.2858, 38.5033] },
      { name: "Ahlat", coordinates: [42.4947, 38.7528] },
    ],
  },
  {
    plate: "14",
    name: "Bolu",
    coordinates: [31.6061, 40.735],
    districts: [
      { name: "Merkez", coordinates: [31.6061, 40.735] },
      { name: "Gerede", coordinates: [32.1969, 40.7994] },
    ],
  },
  {
    plate: "15",
    name: "Burdur",
    coordinates: [30.2908, 37.7203],
    districts: [
      { name: "Merkez", coordinates: [30.2908, 37.7203] },
      { name: "Bucak", coordinates: [30.5925, 37.4592] },
    ],
  },
  {
    plate: "16",
    name: "Bursa",
    coordinates: [29.061, 40.1885],
    districts: [
      { name: "Osmangazi", coordinates: [29.061, 40.195] },
      { name: "Nilüfer", coordinates: [28.9408, 40.2156] },
      { name: "Yıldırım", coordinates: [29.115, 40.1889] },
      { name: "İnegöl", coordinates: [29.5133, 40.0781] },
      { name: "Gemlik", coordinates: [29.1567, 40.4325] },
      { name: "Mudanya", coordinates: [28.8822, 40.3753] },
      { name: "Mustafakemalpaşa", coordinates: [28.4117, 40.0381] },
    ],
  },
  {
    plate: "17",
    name: "Çanakkale",
    coordinates: [26.4086, 40.1553],
    districts: [
      { name: "Merkez", coordinates: [26.4086, 40.1553] },
      { name: "Biga", coordinates: [27.2422, 40.2281] },
      { name: "Gelibolu", coordinates: [26.6708, 40.4103] },
      { name: "Çan", coordinates: [27.0522, 40.0333] },
      { name: "Ayvacık", coordinates: [26.4036, 39.6011] },
    ],
  },
  {
    plate: "18",
    name: "Çankırı",
    coordinates: [33.6153, 40.6013],
    districts: [{ name: "Merkez", coordinates: [33.6153, 40.6013] }],
  },
  {
    plate: "19",
    name: "Çorum",
    coordinates: [34.9537, 40.5489],
    districts: [
      { name: "Merkez", coordinates: [34.9537, 40.5489] },
      { name: "Sungurlu", coordinates: [34.3739, 40.1675] },
      { name: "Osmancık", coordinates: [34.8017, 40.9719] },
    ],
  },
  {
    plate: "20",
    name: "Denizli",
    coordinates: [29.0875, 37.7765],
    districts: [
      { name: "Pamukkale", coordinates: [29.1061, 37.7839] },
      { name: "Merkezefendi", coordinates: [29.0519, 37.7783] },
      { name: "Çivril", coordinates: [29.7386, 38.3014] },
      { name: "Acıpayam", coordinates: [29.3494, 37.4239] },
    ],
  },
  {
    plate: "21",
    name: "Diyarbakır",
    coordinates: [40.2306, 37.9144],
    districts: [
      { name: "Kayapınar", coordinates: [40.1683, 37.9358] },
      { name: "Bağlar", coordinates: [40.1972, 37.9128] },
      { name: "Yenişehir", coordinates: [40.2286, 37.9189] },
      { name: "Sur", coordinates: [40.2372, 37.9131] },
      { name: "Ergani", coordinates: [39.7611, 38.2708] },
      { name: "Bismil", coordinates: [40.6631, 37.8467] },
    ],
  },
  {
    plate: "22",
    name: "Edirne",
    coordinates: [26.5557, 41.6771],
    districts: [
      { name: "Merkez", coordinates: [26.5557, 41.6771] },
      { name: "Keşan", coordinates: [26.6303, 40.8558] },
      { name: "Uzunköprü", coordinates: [26.6867, 41.2669] },
      { name: "İpsala", coordinates: [26.3828, 40.9203] },
      { name: "Havsa", coordinates: [26.8219, 41.5494] },
    ],
  },
  {
    plate: "23",
    name: "Elazığ",
    coordinates: [39.2232, 38.6748],
    districts: [{ name: "Merkez", coordinates: [39.2232, 38.6748] }],
  },
  {
    plate: "24",
    name: "Erzincan",
    coordinates: [39.4901, 39.75],
    districts: [{ name: "Merkez", coordinates: [39.4901, 39.75] }],
  },
  {
    plate: "25",
    name: "Erzurum",
    coordinates: [41.2769, 39.9043],
    districts: [
      { name: "Yakutiye", coordinates: [41.2756, 39.9086] },
      { name: "Palandöken", coordinates: [41.2692, 39.8831] },
      { name: "Aziziye", coordinates: [41.1167, 39.9389] },
      { name: "Oltu", coordinates: [41.9958, 40.5408] },
    ],
  },
  {
    plate: "26",
    name: "Eskişehir",
    coordinates: [30.5206, 39.7767],
    districts: [
      { name: "Odunpazarı", coordinates: [30.5319, 39.765] },
      { name: "Tepebaşı", coordinates: [30.5025, 39.7867] },
      { name: "Sivrihisar", coordinates: [31.5364, 39.4508] },
    ],
  },
  {
    plate: "27",
    name: "Gaziantep",
    coordinates: [37.3833, 37.0662],
    districts: [
      { name: "Şahinbey", coordinates: [37.3728, 37.0497] },
      { name: "Şehitkamil", coordinates: [37.3822, 37.0875] },
      { name: "Nizip", coordinates: [37.7944, 37.0097] },
      { name: "İslahiye", coordinates: [36.6328, 37.025] },
    ],
  },
  {
    plate: "28",
    name: "Giresun",
    coordinates: [38.3895, 40.9128],
    districts: [
      { name: "Merkez", coordinates: [38.3895, 40.9128] },
      { name: "Bulancak", coordinates: [38.2292, 40.9378] },
    ],
  },
  {
    plate: "29",
    name: "Gümüşhane",
    coordinates: [39.4814, 40.4603],
    districts: [
      { name: "Merkez", coordinates: [39.4814, 40.4603] },
      { name: "Kelkit", coordinates: [39.435, 40.1278] },
    ],
  },
  {
    plate: "30",
    name: "Hakkari",
    coordinates: [43.7408, 37.5744],
    districts: [
      { name: "Merkez", coordinates: [43.7408, 37.5744] },
      { name: "Yüksekova", coordinates: [44.2872, 37.5736] },
    ],
  },
  {
    plate: "31",
    name: "Hatay",
    coordinates: [36.1606, 36.2025],
    districts: [
      { name: "Antakya", coordinates: [36.1606, 36.2025] },
      { name: "İskenderun", coordinates: [36.1733, 36.5872] },
      { name: "Defne", coordinates: [36.1436, 36.1764] },
      { name: "Dörtyol", coordinates: [36.2233, 36.8422] },
      { name: "Kırıkhan", coordinates: [36.3544, 36.4975] },
      { name: "Samandağ", coordinates: [35.9822, 36.085] },
    ],
  },
  {
    plate: "32",
    name: "Isparta",
    coordinates: [30.5537, 37.7648],
    districts: [
      { name: "Merkez", coordinates: [30.5537, 37.7648] },
      { name: "Yalvaç", coordinates: [31.1783, 38.2956] },
      { name: "Eğirdir", coordinates: [30.8506, 37.8744] },
    ],
  },
  {
    plate: "33",
    name: "Mersin",
    coordinates: [34.6415, 36.8121],
    districts: [
      { name: "Yenişehir", coordinates: [34.5931, 36.7911] },
      { name: "Mezitli", coordinates: [34.5342, 36.7644] },
      { name: "Toroslar", coordinates: [34.6147, 36.8358] },
      { name: "Akdeniz", coordinates: [34.6461, 36.8069] },
      { name: "Tarsus", coordinates: [34.895, 36.9167] },
      { name: "Erdemli", coordinates: [34.3089, 36.605] },
      { name: "Silifke", coordinates: [33.9344, 36.3778] },
      { name: "Anamur", coordinates: [32.8369, 36.075] },
    ],
  },
  {
    plate: "34",
    name: "İstanbul",
    coordinates: [28.9784, 41.0082],
    districts: [
      { name: "Kadıköy", coordinates: [29.0297, 40.9906] },
      { name: "Beşiktaş", coordinates: [29.0075, 41.0431] },
      { name: "Üsküdar", coordinates: [29.0153, 41.0267] },
      { name: "Şişli", coordinates: [28.9872, 41.0606] },
      { name: "Fatih", coordinates: [28.9497, 41.0186] },
      { name: "Bakırköy", coordinates: [28.8722, 40.9808] },
      { name: "Beyoğlu", coordinates: [28.9775, 41.0369] },
      { name: "Sarıyer", coordinates: [29.0503, 41.1669] },
      { name: "Ataşehir", coordinates: [29.1244, 40.9833] },
      { name: "Maltepe", coordinates: [29.1319, 40.935] },
      { name: "Kartal", coordinates: [29.19, 40.8897] },
      { name: "Pendik", coordinates: [29.2333, 40.8769] },
      { name: "Ümraniye", coordinates: [29.0969, 41.0167] },
      { name: "Küçükçekmece", coordinates: [28.78, 41.0003] },
      { name: "Büyükçekmece", coordinates: [28.585, 41.0208] },
      { name: "Beylikdüzü", coordinates: [28.6419, 40.9869] },
      { name: "Esenyurt", coordinates: [28.6758, 41.0339] },
      { name: "Avcılar", coordinates: [28.7214, 40.9792] },
      { name: "Başakşehir", coordinates: [28.8028, 41.0939] },
      { name: "Silivri", coordinates: [28.2464, 41.0739] },
      { name: "Çatalca", coordinates: [28.4614, 41.1436] },
    ],
  },
  {
    plate: "35",
    name: "İzmir",
    coordinates: [27.1428, 38.4237],
    districts: [
      { name: "Konak", coordinates: [27.1384, 38.4189] },
      { name: "Karşıyaka", coordinates: [27.1122, 38.4597] },
      { name: "Bornova", coordinates: [27.2197, 38.4672] },
      { name: "Buca", coordinates: [27.175, 38.3878] },
      { name: "Çiğli", coordinates: [27.0619, 38.4947] },
      { name: "Gaziemir", coordinates: [27.1311, 38.3219] },
      { name: "Urla", coordinates: [26.7647, 38.3228] },
      { name: "Çeşme", coordinates: [26.3064, 38.3236] },
      { name: "Bergama", coordinates: [27.18, 39.1208] },
      { name: "Ödemiş", coordinates: [27.9719, 38.2289] },
      { name: "Torbalı", coordinates: [27.3603, 38.1558] },
    ],
  },
  {
    plate: "36",
    name: "Kars",
    coordinates: [43.0975, 40.6013],
    districts: [
      { name: "Merkez", coordinates: [43.0975, 40.6013] },
      { name: "Sarıkamış", coordinates: [42.5786, 40.3328] },
    ],
  },
  {
    plate: "37",
    name: "Kastamonu",
    coordinates: [33.7765, 41.3887],
    districts: [
      { name: "Merkez", coordinates: [33.7765, 41.3887] },
      { name: "Tosya", coordinates: [34.0369, 41.0156] },
      { name: "İnebolu", coordinates: [33.7608, 41.9747] },
    ],
  },
  {
    plate: "38",
    name: "Kayseri",
    coordinates: [35.4853, 38.7312],
    districts: [
      { name: "Melikgazi", coordinates: [35.5028, 38.7319] },
      { name: "Kocasinan", coordinates: [35.475, 38.7428] },
      { name: "Talas", coordinates: [35.5572, 38.6908] },
      { name: "Develi", coordinates: [35.4922, 38.3889] },
    ],
  },
  {
    plate: "39",
    name: "Kırklareli",
    coordinates: [27.2252, 41.7351],
    districts: [
      { name: "Merkez", coordinates: [27.2252, 41.7351] },
      { name: "Lüleburgaz", coordinates: [27.3586, 41.4056] },
      { name: "Babaeski", coordinates: [27.0931, 41.4325] },
      { name: "Vize", coordinates: [27.7667, 41.5725] },
      { name: "Demirköy", coordinates: [27.7594, 41.8228] },
    ],
  },
  {
    plate: "40",
    name: "Kırşehir",
    coordinates: [34.1639, 39.1425],
    districts: [
      { name: "Merkez", coordinates: [34.1639, 39.1425] },
      { name: "Kaman", coordinates: [33.7239, 39.3578] },
    ],
  },
  {
    plate: "41",
    name: "Kocaeli",
    coordinates: [29.9167, 40.7667],
    districts: [
      { name: "İzmit", coordinates: [29.9406, 40.7654] },
      { name: "Gebze", coordinates: [29.4307, 40.8028] },
      { name: "Darıca", coordinates: [29.3753, 40.7689] },
      { name: "Gölcük", coordinates: [29.8211, 40.7169] },
      { name: "Körfez", coordinates: [29.7364, 40.7736] },
      { name: "Derince", coordinates: [29.8308, 40.7556] },
      { name: "Kartepe", coordinates: [30.0258, 40.7533] },
      { name: "Çayırova", coordinates: [29.3739, 40.8247] },
    ],
  },
  {
    plate: "42",
    name: "Konya",
    coordinates: [32.4846, 37.8714],
    districts: [
      { name: "Selçuklu", coordinates: [32.4872, 37.9056] },
      { name: "Meram", coordinates: [32.4508, 37.8528] },
      { name: "Karatay", coordinates: [32.5175, 37.8694] },
      { name: "Ereğli", coordinates: [34.0481, 37.5133] },
      { name: "Akşehir", coordinates: [31.4164, 38.3575] },
      { name: "Beyşehir", coordinates: [31.7244, 37.6772] },
    ],
  },
  {
    plate: "43",
    name: "Kütahya",
    coordinates: [29.9833, 39.4242],
    districts: [
      { name: "Merkez", coordinates: [29.9833, 39.4242] },
      { name: "Tavşanlı", coordinates: [29.4939, 39.5467] },
      { name: "Simav", coordinates: [28.9778, 39.0889] },
    ],
  },
  {
    plate: "44",
    name: "Malatya",
    coordinates: [38.3095, 38.3552],
    districts: [
      { name: "Battalgazi", coordinates: [38.3328, 38.3622] },
      { name: "Yeşilyurt", coordinates: [38.2739, 38.3422] },
    ],
  },
  {
    plate: "45",
    name: "Manisa",
    coordinates: [27.4289, 38.6191],
    districts: [
      { name: "Yunusemre", coordinates: [27.4106, 38.6228] },
      { name: "Şehzadeler", coordinates: [27.4369, 38.6142] },
      { name: "Akhisar", coordinates: [27.8403, 38.9186] },
      { name: "Turgutlu", coordinates: [27.7025, 38.4953] },
      { name: "Salihli", coordinates: [28.1406, 38.4836] },
      { name: "Soma", coordinates: [27.6047, 39.1856] },
    ],
  },
  {
    plate: "46",
    name: "Kahramanmaraş",
    coordinates: [36.9371, 37.5858],
    districts: [
      { name: "Onikişubat", coordinates: [36.9019, 37.5919] },
      { name: "Dulkadiroğlu", coordinates: [36.9478, 37.5758] },
      { name: "Elbistan", coordinates: [37.1983, 38.2039] },
    ],
  },
  {
    plate: "47",
    name: "Mardin",
    coordinates: [40.7245, 37.3212],
    districts: [
      { name: "Artuklu", coordinates: [40.7245, 37.3212] },
      { name: "Kızıltepe", coordinates: [40.5864, 37.1939] },
      { name: "Midyat", coordinates: [41.3392, 37.4247] },
      { name: "Nusaybin", coordinates: [41.2172, 37.0778] },
    ],
  },
  {
    plate: "48",
    name: "Muğla",
    coordinates: [28.3665, 37.2153],
    districts: [
      { name: "Menteşe", coordinates: [28.3665, 37.2153] },
      { name: "Bodrum", coordinates: [27.4305, 37.0344] },
      { name: "Fethiye", coordinates: [29.1164, 36.6217] },
      { name: "Marmaris", coordinates: [28.2742, 36.855] },
      { name: "Milas", coordinates: [27.7839, 37.3164] },
      { name: "Ortaca", coordinates: [28.7656, 36.8392] },
    ],
  },
  {
    plate: "49",
    name: "Muş",
    coordinates: [41.5064, 38.7433],
    districts: [
      { name: "Merkez", coordinates: [41.5064, 38.7433] },
      { name: "Bulanık", coordinates: [42.2656, 39.0936] },
    ],
  },
  {
    plate: "50",
    name: "Nevşehir",
    coordinates: [34.7144, 38.6244],
    districts: [
      { name: "Merkez", coordinates: [34.7144, 38.6244] },
      { name: "Ürgüp", coordinates: [34.9114, 38.6308] },
      { name: "Avanos", coordinates: [34.8467, 38.715] },
    ],
  },
  {
    plate: "51",
    name: "Niğde",
    coordinates: [34.6786, 37.9667],
    districts: [
      { name: "Merkez", coordinates: [34.6786, 37.9667] },
      { name: "Bor", coordinates: [34.5586, 37.8919] },
    ],
  },
  {
    plate: "52",
    name: "Ordu",
    coordinates: [37.8789, 40.9839],
    districts: [
      { name: "Altınordu", coordinates: [37.8789, 40.9839] },
      { name: "Ünye", coordinates: [37.2842, 41.1272] },
      { name: "Fatsa", coordinates: [37.5014, 41.0281] },
    ],
  },
  {
    plate: "53",
    name: "Rize",
    coordinates: [40.5234, 41.0201],
    districts: [
      { name: "Merkez", coordinates: [40.5234, 41.0201] },
      { name: "Çayeli", coordinates: [40.7292, 41.0897] },
      { name: "Ardeşen", coordinates: [40.9875, 41.1911] },
    ],
  },
  {
    plate: "54",
    name: "Sakarya",
    coordinates: [30.4033, 40.7731],
    districts: [
      { name: "Adapazarı", coordinates: [30.4033, 40.7764] },
      { name: "Serdivan", coordinates: [30.3622, 40.775] },
      { name: "Erenler", coordinates: [30.415, 40.7556] },
      { name: "Hendek", coordinates: [30.7481, 40.7992] },
      { name: "Karasu", coordinates: [30.6914, 41.0972] },
    ],
  },
  {
    plate: "55",
    name: "Samsun",
    coordinates: [36.33, 41.2867],
    districts: [
      { name: "Atakum", coordinates: [36.2714, 41.3342] },
      { name: "İlkadım", coordinates: [36.3328, 41.2889] },
      { name: "Canik", coordinates: [36.3653, 41.2683] },
      { name: "Bafra", coordinates: [35.9069, 41.5678] },
      { name: "Çarşamba", coordinates: [36.7275, 41.1981] },
    ],
  },
  {
    plate: "56",
    name: "Siirt",
    coordinates: [41.942, 37.9333],
    districts: [
      { name: "Merkez", coordinates: [41.942, 37.9333] },
      { name: "Kurtalan", coordinates: [41.7019, 37.9269] },
    ],
  },
  {
    plate: "57",
    name: "Sinop",
    coordinates: [35.1531, 42.0231],
    districts: [
      { name: "Merkez", coordinates: [35.1531, 42.0231] },
      { name: "Boyabat", coordinates: [34.7667, 41.4689] },
    ],
  },
  {
    plate: "58",
    name: "Sivas",
    coordinates: [37.015, 39.7477],
    districts: [
      { name: "Merkez", coordinates: [37.015, 39.7477] },
      { name: "Şarkışla", coordinates: [36.4097, 39.3519] },
    ],
  },
  {
    plate: "59",
    name: "Tekirdağ",
    coordinates: [27.5117, 40.9781],
    districts: [
      { name: "Süleymanpaşa", coordinates: [27.5117, 40.9781] },
      { name: "Çerkezköy", coordinates: [28.0017, 41.2858] },
      { name: "Çorlu", coordinates: [27.8, 41.1592] },
      { name: "Kapaklı", coordinates: [27.9719, 41.3283] },
      { name: "Ergene", coordinates: [27.7167, 41.2167] },
      { name: "Malkara", coordinates: [26.9011, 40.89] },
      { name: "Marmaraereğlisi", coordinates: [27.9553, 40.97] },
      { name: "Muratlı", coordinates: [27.4956, 41.1728] },
      { name: "Saray", coordinates: [27.9217, 41.4422] },
      { name: "Şarköy", coordinates: [27.1119, 40.6153] },
      { name: "Hayrabolu", coordinates: [27.1083, 41.2128] },
    ],
  },
  {
    plate: "60",
    name: "Tokat",
    coordinates: [36.5544, 40.3167],
    districts: [
      { name: "Merkez", coordinates: [36.5544, 40.3167] },
      { name: "Erbaa", coordinates: [36.5658, 40.6808] },
      { name: "Turhal", coordinates: [36.0825, 40.3886] },
      { name: "Zile", coordinates: [35.8886, 40.3031] },
    ],
  },
  {
    plate: "61",
    name: "Trabzon",
    coordinates: [39.7168, 41.0027],
    districts: [
      { name: "Ortahisar", coordinates: [39.7269, 41.0014] },
      { name: "Akçaabat", coordinates: [39.5706, 41.0203] },
      { name: "Of", coordinates: [40.2703, 40.9469] },
      { name: "Araklı", coordinates: [40.06, 40.9383] },
    ],
  },
  {
    plate: "62",
    name: "Tunceli",
    coordinates: [39.5483, 39.1079],
    districts: [{ name: "Merkez", coordinates: [39.5483, 39.1079] }],
  },
  {
    plate: "63",
    name: "Şanlıurfa",
    coordinates: [38.7955, 37.1674],
    districts: [
      { name: "Haliliye", coordinates: [38.7955, 37.1631] },
      { name: "Karaköprü", coordinates: [38.7914, 37.2156] },
      { name: "Eyyübiye", coordinates: [38.7819, 37.1369] },
      { name: "Siverek", coordinates: [39.3167, 37.755] },
      { name: "Viranşehir", coordinates: [39.7631, 37.2353] },
    ],
  },
  {
    plate: "64",
    name: "Uşak",
    coordinates: [29.4058, 38.6823],
    districts: [{ name: "Merkez", coordinates: [29.4058, 38.6823] }],
  },
  {
    plate: "65",
    name: "Van",
    coordinates: [43.38, 38.4891],
    districts: [
      { name: "İpekyolu", coordinates: [43.3833, 38.4942] },
      { name: "Tuşba", coordinates: [43.3569, 38.5236] },
      { name: "Edremit", coordinates: [43.2578, 38.4233] },
      { name: "Erciş", coordinates: [43.3597, 39.0286] },
    ],
  },
  {
    plate: "66",
    name: "Yozgat",
    coordinates: [34.8147, 39.8181],
    districts: [
      { name: "Merkez", coordinates: [34.8147, 39.8181] },
      { name: "Sorgun", coordinates: [35.1858, 39.8103] },
    ],
  },
  {
    plate: "67",
    name: "Zonguldak",
    coordinates: [31.7987, 41.4564],
    districts: [
      { name: "Merkez", coordinates: [31.7987, 41.4564] },
      { name: "Karadeniz Ereğli", coordinates: [31.4222, 41.2847] },
      { name: "Çaycuma", coordinates: [32.0628, 41.4267] },
    ],
  },
  {
    plate: "68",
    name: "Aksaray",
    coordinates: [34.0254, 38.3687],
    districts: [{ name: "Merkez", coordinates: [34.0254, 38.3687] }],
  },
  {
    plate: "69",
    name: "Bayburt",
    coordinates: [40.2249, 40.2552],
    districts: [{ name: "Merkez", coordinates: [40.2249, 40.2552] }],
  },
  {
    plate: "70",
    name: "Karaman",
    coordinates: [33.215, 37.1811],
    districts: [{ name: "Merkez", coordinates: [33.215, 37.1811] }],
  },
  {
    plate: "71",
    name: "Kırıkkale",
    coordinates: [33.5064, 39.8468],
    districts: [{ name: "Merkez", coordinates: [33.5064, 39.8468] }],
  },
  {
    plate: "72",
    name: "Batman",
    coordinates: [41.1322, 37.8812],
    districts: [{ name: "Merkez", coordinates: [41.1322, 37.8812] }],
  },
  {
    plate: "73",
    name: "Şırnak",
    coordinates: [42.4594, 37.5164],
    districts: [
      { name: "Merkez", coordinates: [42.4594, 37.5164] },
      { name: "Cizre", coordinates: [42.1872, 37.3278] },
      { name: "Silopi", coordinates: [42.4714, 37.2497] },
    ],
  },
  {
    plate: "74",
    name: "Bartın",
    coordinates: [32.3375, 41.6344],
    districts: [
      { name: "Merkez", coordinates: [32.3375, 41.6344] },
      { name: "Amasra", coordinates: [32.3861, 41.7469] },
    ],
  },
  {
    plate: "75",
    name: "Ardahan",
    coordinates: [42.7022, 41.1105],
    districts: [{ name: "Merkez", coordinates: [42.7022, 41.1105] }],
  },
  {
    plate: "76",
    name: "Iğdır",
    coordinates: [44.045, 39.9237],
    districts: [{ name: "Merkez", coordinates: [44.045, 39.9237] }],
  },
  {
    plate: "77",
    name: "Yalova",
    coordinates: [29.2769, 40.65],
    districts: [
      { name: "Merkez", coordinates: [29.2769, 40.65] },
      { name: "Çiftlikköy", coordinates: [29.3239, 40.6628] },
    ],
  },
  {
    plate: "78",
    name: "Karabük",
    coordinates: [32.6277, 41.2061],
    districts: [
      { name: "Merkez", coordinates: [32.6277, 41.2061] },
      { name: "Safranbolu", coordinates: [32.6942, 41.2508] },
    ],
  },
  {
    plate: "79",
    name: "Kilis",
    coordinates: [37.115, 36.7184],
    districts: [{ name: "Merkez", coordinates: [37.115, 36.7184] }],
  },
  {
    plate: "80",
    name: "Osmaniye",
    coordinates: [36.2478, 37.0742],
    districts: [
      { name: "Merkez", coordinates: [36.2478, 37.0742] },
      { name: "Kadirli", coordinates: [36.0961, 37.3739] },
    ],
  },
  {
    plate: "81",
    name: "Düzce",
    coordinates: [31.1639, 40.8438],
    districts: [
      { name: "Merkez", coordinates: [31.1639, 40.8438] },
      { name: "Akçakoca", coordinates: [31.1244, 41.0875] },
    ],
  },
];

/**
 * Tüm 81 il için 973 resmî ilçeyi eksik bırakmadan birleştir (yerel öncelikli + Türkçe alfabetik).
 */
const fullProvincesList = trProvincesFullRaw as TrProvinceRecord[];
for (const prov of TR_PROVINCES) {
  const fullMatch = fullProvincesList.find((fp) => fp.plate === prov.plate);
  if (!fullMatch) continue;
  const seen = new Set(prov.districts.map((d) => normalizePlaceKey(d.name)));
  for (const dist of fullMatch.districts) {
    const key = normalizePlaceKey(dist.name);
    if (!seen.has(key)) {
      seen.add(key);
      prov.districts.push(dist);
    }
  }
  prov.districts.sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

/**
 * Türkçe alfabetik sıralı 81 il listesi.
 */
export const TR_PROVINCES_SORTED: TrProvinceRecord[] = [...TR_PROVINCES].sort(
  (a, b) => a.name.localeCompare(b.name, "tr")
);

/**
 * Avrupa Erasmus+ Program Ülkeleri Başlıca Şehir Koordinatları.
 */
export const EU_CITIES_BY_COUNTRY: Record<string, GeoDistrictRecord[]> = {
  DE: [
    { name: "Berlin", coordinates: [13.405, 52.52] },
    { name: "München", coordinates: [11.582, 48.1351] },
    { name: "Köln", coordinates: [6.9603, 50.9375] },
    { name: "Hamburg", coordinates: [9.9937, 53.5511] },
    { name: "Frankfurt am Main", coordinates: [8.6821, 50.1109] },
    { name: "Stuttgart", coordinates: [9.1829, 48.7758] },
    { name: "Düsseldorf", coordinates: [6.7735, 51.2277] },
    { name: "Leipzig", coordinates: [12.3731, 51.3397] },
  ],
  FR: [
    { name: "Paris", coordinates: [2.3522, 48.8566] },
    { name: "Lyon", coordinates: [4.8357, 45.764] },
    { name: "Marseille", coordinates: [5.3698, 43.2965] },
    { name: "Toulouse", coordinates: [1.4442, 43.6047] },
    { name: "Bordeaux", coordinates: [-0.5792, 44.8378] },
    { name: "Strasbourg", coordinates: [7.7521, 48.5734] },
    { name: "Lille", coordinates: [3.0573, 50.6292] },
  ],
  IT: [
    { name: "Roma", coordinates: [12.4964, 41.9028] },
    { name: "Milano", coordinates: [9.19, 45.4642] },
    { name: "Bologna", coordinates: [11.3426, 44.4949] },
    { name: "Firenze", coordinates: [11.2558, 43.7696] },
    { name: "Torino", coordinates: [7.6869, 45.0703] },
    { name: "Napoli", coordinates: [14.2681, 40.8518] },
    { name: "Venezia", coordinates: [12.3155, 45.4408] },
  ],
  ES: [
    { name: "Madrid", coordinates: [-3.7038, 40.4168] },
    { name: "Barcelona", coordinates: [2.1734, 41.3851] },
    { name: "Valencia", coordinates: [-0.3763, 39.4699] },
    { name: "Sevilla", coordinates: [-5.9845, 37.3891] },
    { name: "Bilbao", coordinates: [-2.935, 43.263] },
    { name: "Granada", coordinates: [-3.5986, 37.1773] },
  ],
  PL: [
    { name: "Warszawa", coordinates: [21.0122, 52.2297] },
    { name: "Kraków", coordinates: [19.945, 50.0647] },
    { name: "Wrocław", coordinates: [17.0385, 51.1079] },
    { name: "Gdańsk", coordinates: [18.6466, 54.352] },
    { name: "Poznań", coordinates: [16.9252, 52.4064] },
  ],
  NL: [
    { name: "Amsterdam", coordinates: [4.9041, 52.3676] },
    { name: "Rotterdam", coordinates: [4.4777, 51.9244] },
    { name: "Utrecht", coordinates: [5.1214, 52.0907] },
    { name: "Eindhoven", coordinates: [5.4697, 51.4416] },
  ],
  BE: [
    { name: "Bruxelles", coordinates: [4.3517, 50.8503] },
    { name: "Antwerpen", coordinates: [4.4025, 51.2194] },
    { name: "Gent", coordinates: [3.7174, 51.0543] },
  ],
  AT: [
    { name: "Wien", coordinates: [16.3738, 48.2082] },
    { name: "Graz", coordinates: [15.4395, 47.0707] },
    { name: "Salzburg", coordinates: [13.055, 47.8095] },
    { name: "Linz", coordinates: [14.2858, 48.3069] },
  ],
  PT: [
    { name: "Lisboa", coordinates: [-9.1393, 38.7223] },
    { name: "Porto", coordinates: [-8.6291, 41.1579] },
    { name: "Coimbra", coordinates: [-8.4103, 40.2033] },
  ],
  SE: [
    { name: "Stockholm", coordinates: [18.0686, 59.3293] },
    { name: "Göteborg", coordinates: [11.9746, 57.7089] },
    { name: "Malmö", coordinates: [13.0038, 55.605] },
  ],
  FI: [
    { name: "Helsinki", coordinates: [24.9384, 60.1699] },
    { name: "Tampere", coordinates: [23.761, 61.4978] },
    { name: "Turku", coordinates: [22.2666, 60.4518] },
  ],
  NO: [
    { name: "Oslo", coordinates: [10.7522, 59.9139] },
    { name: "Bergen", coordinates: [5.3221, 60.3913] },
    { name: "Trondheim", coordinates: [10.3951, 63.4305] },
  ],
  DK: [
    { name: "København", coordinates: [12.5683, 55.6761] },
    { name: "Aarhus", coordinates: [10.2039, 56.1629] },
    { name: "Odense", coordinates: [10.4024, 55.4038] },
  ],
  IE: [
    { name: "Dublin", coordinates: [-6.2603, 53.3498] },
    { name: "Cork", coordinates: [-8.4756, 51.8985] },
    { name: "Galway", coordinates: [-9.0568, 53.2707] },
  ],
  GR: [
    { name: "Athina", coordinates: [23.7275, 37.9838] },
    { name: "Thessaloniki", coordinates: [22.9444, 40.6401] },
    { name: "Patra", coordinates: [21.7346, 38.2466] },
  ],
  CZ: [
    { name: "Praha", coordinates: [14.4378, 50.0755] },
    { name: "Brno", coordinates: [16.6068, 49.1951] },
  ],
  HU: [
    { name: "Budapest", coordinates: [19.0402, 47.4979] },
    { name: "Debrecen", coordinates: [21.6273, 47.5316] },
  ],
  RO: [
    { name: "București", coordinates: [26.1025, 44.4268] },
    { name: "Cluj-Napoca", coordinates: [23.6236, 46.7712] },
    { name: "Timișoara", coordinates: [21.2087, 45.7489] },
  ],
  BG: [
    { name: "Sofia", coordinates: [23.3219, 42.6977] },
    { name: "Plovdiv", coordinates: [24.7453, 42.1354] },
    { name: "Varna", coordinates: [27.9147, 43.2141] },
  ],
  HR: [
    { name: "Zagreb", coordinates: [15.9819, 45.815] },
    { name: "Split", coordinates: [16.4402, 43.5081] },
    { name: "Rijeka", coordinates: [14.4422, 45.3271] },
  ],
  SK: [
    { name: "Bratislava", coordinates: [17.1077, 48.1486] },
    { name: "Košice", coordinates: [21.2611, 48.7164] },
  ],
  SI: [
    { name: "Ljubljana", coordinates: [14.5058, 46.0569] },
    { name: "Maribor", coordinates: [15.6459, 46.5547] },
  ],
  EE: [
    { name: "Tallinn", coordinates: [24.7536, 59.437] },
    { name: "Tartu", coordinates: [26.729, 58.378] },
  ],
  LV: [{ name: "Rīga", coordinates: [24.1052, 56.9496] }],
  LT: [
    { name: "Vilnius", coordinates: [25.2797, 54.6872] },
    { name: "Kaunas", coordinates: [23.9036, 54.8985] },
  ],
  LU: [{ name: "Luxembourg", coordinates: [6.1296, 49.8153] }],
  MT: [{ name: "Valletta", coordinates: [14.5146, 35.8989] }],
  CY: [{ name: "Lefkosia", coordinates: [33.3823, 35.1856] }],
  IS: [{ name: "Reykjavík", coordinates: [-21.9426, 64.1466] }],
  LI: [{ name: "Vaduz", coordinates: [9.5209, 47.141] }],
  MK: [
    { name: "Üsküp", coordinates: [21.4254, 41.9981] },
    { name: "Skopje", coordinates: [21.4254, 41.9981] },
    { name: "Ohrid", coordinates: [20.8016, 41.1231] },
  ],
  RS: [
    { name: "Beograd", coordinates: [20.4489, 44.7866] },
    { name: "Novi Sad", coordinates: [19.8335, 45.2671] },
  ],
};

export const COUNTRY_DEFAULT_COORDINATES: Record<string, [number, number]> = {
  TR: [32.8597, 39.9334],
  DE: [10.4515, 51.1657],
  FR: [2.2137, 46.2276],
  IT: [12.5674, 41.8719],
  ES: [-3.7038, 40.4168],
  PL: [19.1451, 51.9194],
  NL: [5.2913, 52.1326],
  BE: [4.3517, 50.8503],
  AT: [14.5501, 47.5162],
  PT: [-8.2245, 39.3999],
  SE: [18.0686, 59.3293],
  FI: [24.9384, 60.1699],
  NO: [10.7522, 59.9139],
  DK: [12.5683, 55.6761],
  IE: [-6.2603, 53.3498],
  GR: [23.7275, 37.9838],
  EL: [23.7275, 37.9838],
  CZ: [14.4378, 50.0755],
  HU: [19.0402, 47.4979],
  RO: [25.0, 45.9432],
  BG: [25.4858, 42.7339],
  HR: [15.9819, 45.815],
  SK: [19.699, 48.669],
  SI: [14.9955, 46.1512],
  EE: [25.0136, 58.5953],
  LV: [24.6032, 56.8796],
  LT: [23.8813, 55.1694],
  LU: [6.1296, 49.8153],
  MT: [14.5146, 35.8989],
  CY: [33.4299, 35.1264],
  IS: [-21.9426, 64.1466],
  LI: [9.5554, 47.166],
  MK: [21.4254, 41.9981],
  RS: [20.4489, 44.7866],
  GB: [-0.1276, 51.5072],
  CH: [7.4474, 46.948],
  AL: [19.8187, 41.3275],
  BA: [18.4131, 43.8563],
  ME: [19.2594, 42.4304],
  UA: [30.5234, 50.4501],
  MD: [28.8638, 47.0105],
  GE: [44.8271, 41.7151],
};

// Hızlı arama dizinleri
const provinceByNormKey = new Map<string, TrProvinceRecord>();
const districtLookupList: Array<{
  province: TrProvinceRecord;
  district: GeoDistrictRecord;
  normDistrict: string;
  normProvince: string;
}> = [];

for (const prov of TR_PROVINCES) {
  provinceByNormKey.set(normalizePlaceKey(prov.name), prov);
  for (const dist of prov.districts) {
    districtLookupList.push({
      province: prov,
      district: dist,
      normDistrict: normalizePlaceKey(dist.name),
      normProvince: normalizePlaceKey(prov.name),
    });
  }
}

export function findTrProvince(cityInput: string): TrProvinceRecord | null {
  const norm = normalizePlaceKey(cityInput);
  if (!norm) return null;
  const direct = provinceByNormKey.get(norm);
  if (direct) return direct;

  // "Tekirdağ / Çerkezköy" veya "Çerkezköy, Tekirdağ" gibi birleşik yazımlarda ili yakala
  for (const prov of TR_PROVINCES) {
    const pKey = normalizePlaceKey(prov.name);
    if (
      norm === pKey ||
      norm.startsWith(`${pKey} `) ||
      norm.endsWith(` ${pKey}`) ||
      norm.includes(` ${pKey} `)
    ) {
      return prov;
    }
  }
  return null;
}

export function getDistrictsForCountryCity(
  countryIso2: string,
  cityInput: string
): GeoDistrictRecord[] {
  if (countryIso2.toUpperCase() === "TR") {
    const prov = findTrProvince(cityInput);
    return prov ? prov.districts : [];
  }
  return [];
}

function canonicalCountryIso2(iso2: string): string {
  const upper = (iso2 || "").trim().toUpperCase();
  return upper === "EL" ? "GR" : upper;
}

function containsWordPhrase(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  if (haystack === needle) return true;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[\\s/-])${escaped}(?:$|[\\s/-])`).test(haystack);
}

export function getCitiesForCountry(countryIso2: string): GeoDistrictRecord[] {
  const iso = canonicalCountryIso2(countryIso2);
  if (iso === "TR") {
    return TR_PROVINCES_SORTED.map((p) => ({
      name: p.name,
      coordinates: p.coordinates,
    }));
  }
  return EU_CITIES_BY_COUNTRY[iso] || [];
}

/**
 * Koordinatın Ankara varsayılan merkezine (32.8597, 39.9334) takılı kalıp kalmadığını saptar.
 */
function isDefaultAnkaraCentroid(coords?: [number, number] | null): boolean {
  if (!coords || coords.length !== 2) return true;
  const [lon, lat] = coords;
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return true;
  return Math.abs(lon - 32.8597) < 0.002 && Math.abs(lat - 39.9334) < 0.002;
}

/**
 * Verilen ülke, il, ilçe ve kurum adı ipuçlarından gerçek [lon, lat] koordinatını çözer.
 * Örn:
 * - { countryIso2: "TR", city: "TEKİRDAĞ", institutionName: "Çerkezköy Halk Eğitimi Merkezi" }
 *   -> [28.0017, 41.2858] (Çerkezköy / Tekirdağ)
 * - { countryIso2: "TR", city: "Tekirdağ" }
 *   -> [27.5117, 40.9781] (Tekirdağ)
 */
export function resolveRealCoordinates(params: {
  countryIso2: string;
  city: string;
  district?: string;
  institutionName?: string;
  explicitCoordinates?: [number, number] | null;
}): ResolvedGeoLocation {
  const iso = canonicalCountryIso2(params.countryIso2 || "TR");
  const rawCity = (params.city || "").trim();
  const rawDistrict = (params.district || "").trim();
  const normCity = normalizePlaceKey(rawCity);
  const normDistrict = normalizePlaceKey(rawDistrict);
  const normInst = normalizePlaceKey(params.institutionName || "");
  const hasExplicitNonDefaultCoords = Boolean(
    params.explicitCoordinates &&
      params.explicitCoordinates.length === 2 &&
      Number.isFinite(params.explicitCoordinates[0]) &&
      Number.isFinite(params.explicitCoordinates[1]) &&
      !(
        iso === "TR" &&
        normCity &&
        normCity !== "ankara" &&
        isDefaultAnkaraCentroid(params.explicitCoordinates)
      ) &&
      !isDefaultAnkaraCentroid(params.explicitCoordinates)
  );

  // 1. Türkiye İl & İlçe Çözümlemesi
  if (iso === "TR") {
    const matchedProvince = findTrProvince(rawCity);
    const isExactProvinceMatch =
      matchedProvince !== null &&
      normalizePlaceKey(matchedProvince.name) === normCity;

    // 1a. Açıkça seçilmiş/yazılmış ilçe varsa
    if (normDistrict && normDistrict !== "merkez") {
      if (matchedProvince) {
        const distInProv = matchedProvince.districts.find(
          (d) => normalizePlaceKey(d.name) === normDistrict
        );
        if (distInProv) {
          return {
            countryIso2: "TR",
            city: matchedProvince.name,
            district: distInProv.name,
            displayLabel: `${distInProv.name} / ${matchedProvince.name}`,
            coordinates: distInProv.coordinates,
            matchedBy: "district",
          };
        }
      }
      const globalDist = districtLookupList.find(
        (item) => item.normDistrict === normDistrict
      );
      if (globalDist) {
        return {
          countryIso2: "TR",
          city: globalDist.province.name,
          district: globalDist.district.name,
          displayLabel: `${globalDist.district.name} / ${globalDist.province.name}`,
          coordinates: globalDist.district.coordinates,
          matchedBy: "district",
        };
      }
    }

    // 1b. Şehir alanına doğrudan bir ilçe adı yazılmış olabilir (örn. "Çerkezköy" veya "Tekirdağ Çerkezköy")
    if (!isExactProvinceMatch) {
      for (const item of districtLookupList) {
        if (item.normDistrict === "merkez" || item.normDistrict.length < 3) continue;
        if (
          normCity === item.normDistrict ||
          containsWordPhrase(normCity, item.normDistrict)
        ) {
          if (!matchedProvince || matchedProvince.plate === item.province.plate) {
            return {
              countryIso2: "TR",
              city: item.province.name,
              district: item.district.name,
              displayLabel: `${item.district.name} / ${item.province.name}`,
              coordinates: item.district.coordinates,
              matchedBy: "district",
            };
          }
        }
      }
    }

    // 1c. Kurum adında ilçe ipucu geçiyorsa (örn: "Çerkezköy Halk Eğitimi Merkezi" + city: "TEKİRDAĞ")
    if (matchedProvince && normInst && !hasExplicitNonDefaultCoords) {
      for (const dist of matchedProvince.districts) {
        const dKey = normalizePlaceKey(dist.name);
        if (
          dKey !== "merkez" &&
          dKey.length >= 3 &&
          containsWordPhrase(normInst, dKey)
        ) {
          return {
            countryIso2: "TR",
            city: matchedProvince.name,
            district: dist.name,
            displayLabel: `${dist.name} / ${matchedProvince.name}`,
            coordinates: dist.coordinates,
            matchedBy: "institution_hint",
          };
        }
      }
    }

    // 1d. İl merkezi eşleşmesi (81 ilin tamamı)
    if (matchedProvince && !hasExplicitNonDefaultCoords) {
      return {
        countryIso2: "TR",
        city: matchedProvince.name,
        district: rawDistrict || undefined,
        displayLabel: rawDistrict
          ? `${rawDistrict} / ${matchedProvince.name}`
          : matchedProvince.name,
        coordinates: matchedProvince.coordinates,
        matchedBy: "province_or_city",
      };
    }
  } else {
    // 2. Avrupa ülkeleri şehir eşleşmesi
    const countryCities = EU_CITIES_BY_COUNTRY[iso] || [];
    for (const c of countryCities) {
      const cKey = normalizePlaceKey(c.name);
      if (
        cKey === normCity ||
        (cKey.length >= 3 && containsWordPhrase(normCity, cKey))
      ) {
        return {
          countryIso2: iso,
          city: c.name,
          district: rawDistrict || undefined,
          displayLabel: rawDistrict ? `${rawDistrict} / ${c.name}` : c.name,
          coordinates: c.coordinates,
          matchedBy: "province_or_city",
        };
      }
    }
  }

  // 3. Kullanıcı haritadan özel bir nokta seçtiyse ve koordinat geçerliyse onu koru
  if (
    params.explicitCoordinates &&
    Number.isFinite(params.explicitCoordinates[0]) &&
    Number.isFinite(params.explicitCoordinates[1]) &&
    !(iso === "TR" && normCity && normCity !== "ankara" && isDefaultAnkaraCentroid(params.explicitCoordinates))
  ) {
    return {
      countryIso2: iso,
      city: rawCity || iso,
      district: rawDistrict || undefined,
      displayLabel:
        rawDistrict && rawCity
          ? `${rawDistrict} / ${rawCity}`
          : rawCity || iso,
      coordinates: params.explicitCoordinates,
      matchedBy: "exact_coordinates",
    };
  }

  // 4. Ülke merkezi yedeği
  return {
    countryIso2: iso,
    city: rawCity || iso,
    district: rawDistrict || undefined,
    displayLabel:
      rawDistrict && rawCity ? `${rawDistrict} / ${rawCity}` : rawCity || iso,
    coordinates: COUNTRY_DEFAULT_COORDINATES[iso] || [14.5, 48.2],
    matchedBy: "country_fallback",
  };
}

/**
 * Daha önce Ankara varsayılan koordinatıyla kaydedilmiş duyuru veya kurum profillerini
 * il/ilçe/kurum adına göre gerçek koordinatına otomatik taşır.
 */
export function healLocationCoordinates(record: {
  countryIso2: string;
  city: string;
  district?: string;
  institutionName?: string;
  coordinates?: [number, number] | null;
}): {
  coordinates: [number, number];
  resolvedCity: string;
  resolvedDistrict?: string;
} {
  const normCity = normalizePlaceKey(record.city);
  const coords = record.coordinates;

  // Eğer kayıt zaten Ankara dışındaki özel bir koordinata sahipse (örn. haritadan tıklanmış özel nokta) dokunma
  const hasCustomNonAnkaraCoords =
    coords &&
    coords.length === 2 &&
    Number.isFinite(coords[0]) &&
    Number.isFinite(coords[1]) &&
    !isDefaultAnkaraCentroid(coords);

  if (hasCustomNonAnkaraCoords && record.countryIso2.toUpperCase() === "TR") {
    // Yine de il adı Tekirdağ iken ilçe kurum adında varsa ve koordinat yalnızca il merkezindeyse ilçeye iyileştir
    const prov = findTrProvince(record.city);
    if (
      prov &&
      Math.abs(coords[0] - prov.coordinates[0]) < 0.005 &&
      Math.abs(coords[1] - prov.coordinates[1]) < 0.005 &&
      (record.district || record.institutionName)
    ) {
      const upgraded = resolveRealCoordinates({
        countryIso2: record.countryIso2,
        city: record.city,
        district: record.district,
        institutionName: record.institutionName,
      });
      return {
        coordinates: upgraded.coordinates,
        resolvedCity: upgraded.city,
        resolvedDistrict: upgraded.district,
      };
    }
    return {
      coordinates: coords,
      resolvedCity: record.city,
      resolvedDistrict: record.district,
    };
  }

  if (
    hasCustomNonAnkaraCoords &&
    record.countryIso2.toUpperCase() !== "TR"
  ) {
    const def = COUNTRY_DEFAULT_COORDINATES[record.countryIso2.toUpperCase()];
    const isGenericCountryCenter =
      def &&
      Math.abs(coords[0] - def[0]) < 0.02 &&
      Math.abs(coords[1] - def[1]) < 0.02;
    if (!isGenericCountryCenter) {
      return {
        coordinates: coords,
        resolvedCity: record.city,
        resolvedDistrict: record.district,
      };
    }
  }

  // Ankara yazıyorsa ve ilçe yoksa zaten Ankara doğrudur
  if (
    record.countryIso2.toUpperCase() === "TR" &&
    normCity === "ankara" &&
    !record.district &&
    coords &&
    !Number.isNaN(coords[0])
  ) {
    const ankaraResolved = resolveRealCoordinates({
      countryIso2: "TR",
      city: "Ankara",
      institutionName: record.institutionName,
      explicitCoordinates: coords,
    });
    return {
      coordinates: ankaraResolved.coordinates,
      resolvedCity: ankaraResolved.city,
      resolvedDistrict: ankaraResolved.district,
    };
  }

  const resolved = resolveRealCoordinates({
    countryIso2: record.countryIso2,
    city: record.city,
    district: record.district,
    institutionName: record.institutionName,
    explicitCoordinates: coords,
  });

  return {
    coordinates: resolved.coordinates,
    resolvedCity: resolved.city,
    resolvedDistrict: resolved.district,
  };
}

export interface LocalSearchSuggestion {
  id: string;
  countryIso2: string;
  city: string;
  district?: string;
  displayName: string;
  coordinates: [number, number];
  source: "local" | "osm";
}

/**
 * Çevrimdışı / anlık konum otomatik tamamlama araması (81 il + ilçeler + Avrupa şehirleri).
 */
export function searchLocalLocations(
  query: string,
  countryFilter?: string,
  limit = 10
): LocalSearchSuggestion[] {
  const normQ = normalizePlaceKey(query);
  if (!normQ) return [];

  const isoFilter = countryFilter?.trim().toUpperCase();
  const out: LocalSearchSuggestion[] = [];

  if (!isoFilter || isoFilter === "TR") {
    for (const prov of TR_PROVINCES) {
      const pNorm = normalizePlaceKey(prov.name);
      if (
        pNorm.includes(normQ) &&
        !out.some((x) => x.city === prov.name && !x.district)
      ) {
        out.push({
          id: `tr-prov-${prov.plate}`,
          countryIso2: "TR",
          city: prov.name,
          displayName: `${prov.name}, Türkiye (TR)`,
          coordinates: prov.coordinates,
          source: "local",
        });
        if (out.length >= limit) return out;
      }
    }

    for (const item of districtLookupList) {
      const fullNorm = `${item.normDistrict} ${item.normProvince}`;
      const revNorm = `${item.normProvince} ${item.normDistrict}`;
      if (
        item.district.name === "Merkez" &&
        out.some((x) => x.city === item.province.name && !x.district)
      ) {
        continue;
      }
      if (
        item.normDistrict.includes(normQ) ||
        fullNorm.includes(normQ) ||
        revNorm.includes(normQ)
      ) {
        out.push({
          id: `tr-${item.province.plate}-${item.normDistrict}`,
          countryIso2: "TR",
          city: item.province.name,
          district: item.district.name === "Merkez" ? undefined : item.district.name,
          displayName:
            item.district.name === "Merkez"
              ? `${item.province.name} (İl Merkezi), TR`
              : `${item.district.name}, ${item.province.name}, TR`,
          coordinates: item.district.coordinates,
          source: "local",
        });
        if (out.length >= limit) return out;
      }
    }
  }

  for (const [iso, cities] of Object.entries(EU_CITIES_BY_COUNTRY)) {
    if (isoFilter && isoFilter !== iso) continue;
    for (const c of cities) {
      const cNorm = normalizePlaceKey(c.name);
      if (cNorm.includes(normQ)) {
        out.push({
          id: `eu-${iso}-${cNorm}`,
          countryIso2: iso,
          city: c.name,
          displayName: `${c.name} (${iso})`,
          coordinates: c.coordinates,
          source: "local",
        });
        if (out.length >= limit) return out;
      }
    }
  }

  return out;
}

/**
 * Harita üzerinde tıklanan [lon, lat] noktasına en yakın yerleşim yerini bulur.
 */
export function findNearestKnownLocation(
  coordinates: [number, number],
  preferredCountryIso2?: string
): {
  countryIso2: string;
  city: string;
  district?: string;
  distanceDeg: number;
} {
  const [lon, lat] = coordinates;
  let best = {
    countryIso2: preferredCountryIso2 || "TR",
    city: "Seçilen Konum",
    district: undefined as string | undefined,
    distanceDeg: Number.POSITIVE_INFINITY,
  };

  for (const prov of TR_PROVINCES) {
    const dProv = Math.hypot(
      (prov.coordinates[0] - lon) * Math.cos((lat * Math.PI) / 180),
      prov.coordinates[1] - lat
    );
    if (dProv < best.distanceDeg) {
      best = {
        countryIso2: "TR",
        city: prov.name,
        district: undefined,
        distanceDeg: dProv,
      };
    }
    for (const dist of prov.districts) {
      const dDist = Math.hypot(
        (dist.coordinates[0] - lon) * Math.cos((lat * Math.PI) / 180),
        dist.coordinates[1] - lat
      );
      if (dDist < best.distanceDeg) {
        best = {
          countryIso2: "TR",
          city: prov.name,
          district: dist.name === "Merkez" ? undefined : dist.name,
          distanceDeg: dDist,
        };
      }
    }
  }

  for (const [iso, cities] of Object.entries(EU_CITIES_BY_COUNTRY)) {
    for (const c of cities) {
      const d = Math.hypot(
        (c.coordinates[0] - lon) * Math.cos((lat * Math.PI) / 180),
        c.coordinates[1] - lat
      );
      if (d < best.distanceDeg) {
        best = {
          countryIso2: iso,
          city: c.name,
          district: undefined,
          distanceDeg: d,
        };
      }
    }
  }

  return best;
}
