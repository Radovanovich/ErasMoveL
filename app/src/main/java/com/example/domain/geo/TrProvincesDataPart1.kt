package com.example.domain.geo

data class GeoDistrictRecord(
    val name: String,
    val lon: Double,
    val lat: Double
)

data class TrProvinceRecord(
    val plate: String,
    val name: String,
    val lon: Double,
    val lat: Double,
    val districts: List<GeoDistrictRecord>
)

private fun d(name: String, lon: Double, lat: Double) = GeoDistrictRecord(name, lon, lat)

internal val TR_PROVINCES_PART1: List<TrProvinceRecord> = listOf(
    TrProvinceRecord("01", "Adana", 35.3213, 37.0, listOf(d("Seyhan", 35.3189, 36.9914), d("Çukurova", 35.2836, 37.0431), d("Yüreğir", 35.3489, 36.9886), d("Sarıçam", 35.4244, 37.0322), d("Ceyhan", 35.8174, 37.0247), d("Kozan", 35.8157, 37.4552))),
    TrProvinceRecord("02", "Adıyaman", 38.2786, 37.7648, listOf(d("Merkez", 38.2786, 37.7648), d("Kahta", 38.6221, 37.7839), d("Besni", 37.8611, 37.6928))),
    TrProvinceRecord("03", "Afyonkarahisar", 30.5387, 38.7569, listOf(d("Merkez", 30.5387, 38.7569), d("Sandıklı", 30.2683, 38.465), d("Dinar", 30.1656, 38.065), d("Bolvadin", 31.0486, 38.7119))),
    TrProvinceRecord("04", "Ağrı", 43.0513, 39.7191, listOf(d("Merkez", 43.0513, 39.7191), d("Doğubayazıt", 44.0842, 39.5469), d("Patnos", 42.8542, 39.2347))),
    TrProvinceRecord("05", "Amasya", 35.833, 40.6539, listOf(d("Merkez", 35.833, 40.6539), d("Merzifon", 35.4611, 40.8733), d("Suluova", 35.6478, 40.8317))),
    TrProvinceRecord("06", "Ankara", 32.8597, 39.9334, listOf(d("Çankaya", 32.8603, 39.9035), d("Keçiören", 32.8636, 39.9978), d("Yenimahalle", 32.8058, 39.9669), d("Mamak", 32.9219, 39.9322), d("Etimesgut", 32.6675, 39.9486), d("Sincan", 32.5819, 39.9658), d("Altındağ", 32.8722, 39.9539), d("Gölbaşı", 32.8069, 39.7911), d("Pursaklar", 32.9022, 40.0394), d("Polatlı", 32.1472, 39.5842), d("Beypazarı", 31.9211, 40.1675))),
    TrProvinceRecord("07", "Antalya", 30.7133, 36.8969, listOf(d("Muratpaşa", 30.7289, 36.885), d("Konyaaltı", 30.6356, 36.8686), d("Kepez", 30.7031, 36.935), d("Alanya", 31.9998, 36.5437), d("Manavgat", 31.4431, 36.7867), d("Serik", 31.1008, 36.9169), d("Kaş", 29.6417, 36.2019), d("Kemer", 30.5594, 36.5978))),
    TrProvinceRecord("08", "Artvin", 41.8183, 41.1828, listOf(d("Merkez", 41.8183, 41.1828), d("Hopa", 41.4192, 41.3906), d("Arhavi", 41.3056, 41.3514))),
    TrProvinceRecord("09", "Aydın", 27.8458, 37.8444, listOf(d("Efeler", 27.8458, 37.8444), d("Nazilli", 28.3206, 37.9125), d("Söke", 27.4103, 37.7508), d("Kuşadası", 27.2597, 37.8579), d("Didim", 27.2694, 37.3767))),
    TrProvinceRecord("10", "Balıkesir", 27.886, 39.6484, listOf(d("Karesi", 27.8825, 39.6531), d("Altıeylül", 27.8919, 39.6392), d("Bandırma", 27.9767, 40.3522), d("Edremit", 27.0244, 39.5961), d("Ayvalık", 26.6928, 39.3192), d("Gönen", 27.6539, 40.1047))),
    TrProvinceRecord("11", "Bilecik", 29.9793, 40.1426, listOf(d("Merkez", 29.9793, 40.1426), d("Bozüyük", 30.0367, 39.9078))),
    TrProvinceRecord("12", "Bingöl", 40.4983, 38.8854, listOf(d("Merkez", 40.4983, 38.8854))),
    TrProvinceRecord("13", "Bitlis", 42.1095, 38.4006, listOf(d("Merkez", 42.1095, 38.4006), d("Tatvan", 42.2858, 38.5033), d("Ahlat", 42.4947, 38.7528))),
    TrProvinceRecord("14", "Bolu", 31.6061, 40.735, listOf(d("Merkez", 31.6061, 40.735), d("Gerede", 32.1969, 40.7994))),
    TrProvinceRecord("15", "Burdur", 30.2908, 37.7203, listOf(d("Merkez", 30.2908, 37.7203), d("Bucak", 30.5925, 37.4592))),
    TrProvinceRecord("16", "Bursa", 29.061, 40.1885, listOf(d("Osmangazi", 29.061, 40.195), d("Nilüfer", 28.9408, 40.2156), d("Yıldırım", 29.115, 40.1889), d("İnegöl", 29.5133, 40.0781), d("Gemlik", 29.1567, 40.4325), d("Mudanya", 28.8822, 40.3753), d("Mustafakemalpaşa", 28.4117, 40.0381))),
    TrProvinceRecord("17", "Çanakkale", 26.4086, 40.1553, listOf(d("Merkez", 26.4086, 40.1553), d("Biga", 27.2422, 40.2281), d("Gelibolu", 26.6708, 40.4103), d("Çan", 27.0522, 40.0333), d("Ayvacık", 26.4036, 39.6011))),
    TrProvinceRecord("18", "Çankırı", 33.6153, 40.6013, listOf(d("Merkez", 33.6153, 40.6013))),
    TrProvinceRecord("19", "Çorum", 34.9537, 40.5489, listOf(d("Merkez", 34.9537, 40.5489), d("Sungurlu", 34.3739, 40.1675), d("Osmancık", 34.8017, 40.9719))),
    TrProvinceRecord("20", "Denizli", 29.0875, 37.7765, listOf(d("Pamukkale", 29.1061, 37.7839), d("Merkezefendi", 29.0519, 37.7783), d("Çivril", 29.7386, 38.3014), d("Acıpayam", 29.3494, 37.4239))),
    TrProvinceRecord("21", "Diyarbakır", 40.2306, 37.9144, listOf(d("Kayapınar", 40.1683, 37.9358), d("Bağlar", 40.1972, 37.9128), d("Yenişehir", 40.2286, 37.9189), d("Sur", 40.2372, 37.9131), d("Ergani", 39.7611, 38.2708), d("Bismil", 40.6631, 37.8467))),
    TrProvinceRecord("22", "Edirne", 26.5557, 41.6771, listOf(d("Merkez", 26.5557, 41.6771), d("Keşan", 26.6303, 40.8558), d("Uzunköprü", 26.6867, 41.2669), d("İpsala", 26.3828, 40.9203), d("Havsa", 26.8219, 41.5494))),
    TrProvinceRecord("23", "Elazığ", 39.2232, 38.6748, listOf(d("Merkez", 39.2232, 38.6748))),
    TrProvinceRecord("24", "Erzincan", 39.4901, 39.75, listOf(d("Merkez", 39.4901, 39.75))),
    TrProvinceRecord("25", "Erzurum", 41.2769, 39.9043, listOf(d("Yakutiye", 41.2756, 39.9086), d("Palandöken", 41.2692, 39.8831), d("Aziziye", 41.1167, 39.9389), d("Oltu", 41.9958, 40.5408))),
    TrProvinceRecord("26", "Eskişehir", 30.5206, 39.7767, listOf(d("Odunpazarı", 30.5319, 39.765), d("Tepebaşı", 30.5025, 39.7867), d("Sivrihisar", 31.5364, 39.4508))),
    TrProvinceRecord("27", "Gaziantep", 37.3833, 37.0662, listOf(d("Şahinbey", 37.3728, 37.0497), d("Şehitkamil", 37.3822, 37.0875), d("Nizip", 37.7944, 37.0097), d("İslahiye", 36.6328, 37.025))),
    TrProvinceRecord("28", "Giresun", 38.3895, 40.9128, listOf(d("Merkez", 38.3895, 40.9128), d("Bulancak", 38.2292, 40.9378))),
    TrProvinceRecord("29", "Gümüşhane", 39.4814, 40.4603, listOf(d("Merkez", 39.4814, 40.4603), d("Kelkit", 39.435, 40.1278))),
    TrProvinceRecord("30", "Hakkari", 43.7408, 37.5744, listOf(d("Merkez", 43.7408, 37.5744), d("Yüksekova", 44.2872, 37.5736))),
    TrProvinceRecord("31", "Hatay", 36.1606, 36.2025, listOf(d("Antakya", 36.1606, 36.2025), d("İskenderun", 36.1733, 36.5872), d("Defne", 36.1436, 36.1764), d("Dörtyol", 36.2233, 36.8422), d("Kırıkhan", 36.3544, 36.4975), d("Samandağ", 35.9822, 36.085))),
    TrProvinceRecord("32", "Isparta", 30.5537, 37.7648, listOf(d("Merkez", 30.5537, 37.7648), d("Yalvaç", 31.1783, 38.2956), d("Eğirdir", 30.8506, 37.8744))),
    TrProvinceRecord("33", "Mersin", 34.6415, 36.8121, listOf(d("Yenişehir", 34.5931, 36.7911), d("Mezitli", 34.5342, 36.7644), d("Toroslar", 34.6147, 36.8358), d("Akdeniz", 34.6461, 36.8069), d("Tarsus", 34.895, 36.9167), d("Erdemli", 34.3089, 36.605), d("Silifke", 33.9344, 36.3778), d("Anamur", 32.8369, 36.075))),
    TrProvinceRecord("34", "İstanbul", 28.9784, 41.0082, listOf(d("Kadıköy", 29.0297, 40.9906), d("Beşiktaş", 29.0075, 41.0431), d("Üsküdar", 29.0153, 41.0267), d("Şişli", 28.9872, 41.0606), d("Fatih", 28.9497, 41.0186), d("Bakırköy", 28.8722, 40.9808), d("Beyoğlu", 28.9775, 41.0369), d("Sarıyer", 29.0503, 41.1669), d("Ataşehir", 29.1244, 40.9833), d("Maltepe", 29.1319, 40.935), d("Kartal", 29.19, 40.8897), d("Pendik", 29.2333, 40.8769), d("Ümraniye", 29.0969, 41.0167), d("Küçükçekmece", 28.78, 41.0003), d("Büyükçekmece", 28.585, 41.0208), d("Beylikdüzü", 28.6419, 40.9869), d("Esenyurt", 28.6758, 41.0339), d("Avcılar", 28.7214, 40.9792), d("Başakşehir", 28.8028, 41.0939), d("Silivri", 28.2464, 41.0739), d("Çatalca", 28.4614, 41.1436))),
    TrProvinceRecord("35", "İzmir", 27.1428, 38.4237, listOf(d("Konak", 27.1384, 38.4189), d("Karşıyaka", 27.1122, 38.4597), d("Bornova", 27.2197, 38.4672), d("Buca", 27.175, 38.3878), d("Çiğli", 27.0619, 38.4947), d("Gaziemir", 27.1311, 38.3219), d("Urla", 26.7647, 38.3228), d("Çeşme", 26.3064, 38.3236), d("Bergama", 27.18, 39.1208), d("Ödemiş", 27.9719, 38.2289), d("Torbalı", 27.3603, 38.1558))),
    TrProvinceRecord("36", "Kars", 43.0975, 40.6013, listOf(d("Merkez", 43.0975, 40.6013), d("Sarıkamış", 42.5786, 40.3328))),
    TrProvinceRecord("37", "Kastamonu", 33.7765, 41.3887, listOf(d("Merkez", 33.7765, 41.3887), d("Tosya", 34.0369, 41.0156), d("İnebolu", 33.7608, 41.9747))),
    TrProvinceRecord("38", "Kayseri", 35.4853, 38.7312, listOf(d("Melikgazi", 35.5028, 38.7319), d("Kocasinan", 35.475, 38.7428), d("Talas", 35.5572, 38.6908), d("Develi", 35.4922, 38.3889))),
    TrProvinceRecord("39", "Kırklareli", 27.2252, 41.7351, listOf(d("Merkez", 27.2252, 41.7351), d("Lüleburgaz", 27.3586, 41.4056), d("Babaeski", 27.0931, 41.4325), d("Vize", 27.7667, 41.5725), d("Demirköy", 27.7594, 41.8228))),
    TrProvinceRecord("40", "Kırşehir", 34.1639, 39.1425, listOf(d("Merkez", 34.1639, 39.1425), d("Kaman", 33.7239, 39.3578)))
)
