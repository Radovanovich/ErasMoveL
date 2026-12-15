# Antigravity Ajan Sistemi ve Model Kota Optimizasyon Raporu

**Tarih:** 2026-12-13  
**Proje:** ErasMoveL (`d:\Antigravity\ErasMoveL`)  
**Kapsam:** Global (`C:\Users\YazmiraCumhuriyeti\.gemini\config\`) ve Proje (`d:\Antigravity\ErasMoveL\`) Antigravity ajan yapılandırması

---

## 1. Başlangıçtaki Ajan Mimarisi

Antigravity özelleştirme sistemi (`agy-customizations` ve `rules.md` dokümantasyonuna göre) şu hiyerarşiyle çalışır:
1. **Proje (Workspace) Kuralları:** `GEMINI.md`, `AGENTS.md`, `.agents/rules/*.md` (en yüksek öncelik).
2. **Global Yapılandırma:** `~/.gemini/config/` (makinedeki tüm projelere uygulanır).
3. **Eklenti (Plugin) Kuralları ve Ajanları:** `~/.gemini/config/plugins/<plugin>/` altında paketlenmiş ajan ve yetenekler.
4. **Yerleşik (Built-in) Yetenekler ve Alt Ajanlar:** `self`, `research`, `browser`, `image-generator`.

**Başlangıç Durumu Tespiti:**
- Ne global dizinde (`C:\Users\YazmiraCumhuriyeti\.gemini\config\`) ne de proje kökünde (`d:\Antigravity\ErasMoveL\`) herhangi bir `AGENTS.md` veya `GEMINI.md` kural dosyası bulunmuyordu.
- 4 uzman ajan yalnızca yüklü eklentiler (`firebase` ve `vercel-plugin`) üzerinden geliyordu.
- Main Agent için merkezi koordinasyon, model seviyesi seçimi, gereksiz alt ajan çağrısını önleme, bağlam tasarrufu ve canlı dağıtım onay sınırlarını tanımlayan bir politika yoktu.

---

## 2. Ajanların Eski ve Yeni Görev Tanımları

> **Not:** Eklenti dizinlerindeki (`.gemini/config/plugins/...`) orijinal ajan dosyaları eklenti güncellemelerinde ezileceği ve eklenti bütünlüğünü bozabileceği için silinmemiş/yeniden adlandırılmamıştır. Bunun yerine Antigravity'nin resmî ve güncelleme-güvenli mekanizması olan global ve proje `AGENTS.md` kurallarıyla orkestrasyon ve sınırlar netleştirilmiştir.

| Ajan | Kaynak / Araçlar | Eski Durum (Gerçek Yetenek vs. Varsayım) | Yeni Politika & Görev Sınırı |
| :--- | :--- | :--- | :--- |
| **Main Agent** | Yerleşik (Tüm dosya, terminal, alt ajan, MCP araçları) | Genel amaçlı yürütücü; kota/delegasyon kuralı yoktu. | Merkezi koordinatör. Basit işleri tek başına tamamlar; yalnızca gerekli durumlarda uzman çağırır; sonuçları doğrular ve kısa kanıtlı rapor sunar. |
| **`firestore-rules-author`** | `firebase` eklentisi (`view_file`, `write_to_file`, `replace_file_content`, `grep_search`, `find_by_name`, `list_dir`, `run_command`) | `firestore.rules` için zorunlu uzman. Başka ajan çağıramaz. | Değişmedi (korundu): Yalnızca Firestore güvenlik kuralları, RBAC ve kural testleri için zorunlu olarak çağrılır. |
| **`ai-architect`** | `vercel-plugin` (`view_file`, `run_command`, `manage_task`, `search_web`, `send_message`, `inheritMcp: true`) | **Kritik Bulgu:** İsminden genel "Uygulama Mimarı" gibi görünse de gerçekte **Vercel AI ekosistemi** (AI SDK, AI Gateway, WorkflowAgent, MCP) uzmanıdır ve dosya yazma (`write_to_file`) aracı yoktur. | Yalnızca AI özellik mimarisi, LLM SDK/sağlayıcı/ajan tasarımı ve MCP entegrasyonu için çağrılır. Genel (AI dışı) uygulama mimarisi Main Agent tarafından yürütülür. |
| **`deployment-expert`** | `vercel-plugin` (`view_file`, `run_command`, `manage_task`, `search_web`, `send_message`, `inheritMcp: true`) | Vercel dağıtım/CI/CD uzmanı. Talimatında `vercel deploy --prod` ve `vercel promote` komutları yer alıyor, canlı dağıtım için kullanıcı onayı kilidi bulunmuyordu. | Build, ortam değişkenleri, CI/CD ve yayın öncesi kontroller için kullanılır. Kullanıcı onayı olmadan canlı dağıtım/promote/rollback **kesinlikle yasaktır**. |
| **`performance-optimizer`** | `vercel-plugin` (`view_file`, `run_command`, `manage_task`, `search_web`, `send_message`, `inheritMcp: true`) | Vercel/Next.js Core Web Vitals, tracing ve bundle uzmanı. | Yalnızca **ölçülmüş veya raporlanmış** performans sorunlarında çağrılır; spekülatif olarak çağrılmaz. |

---

## 3. Model Kullanım Stratejisi

Antigravity'de Main Agent kendi arayüz (UI) modelini otomatik olarak değiştiremez; ancak `invoke_subagent` çağrılarında `Model` parametresini (`flash_lite`, `flash`, `pro`, `inherit`) seçebilir.

| Seviye | Alt Ajan `Model` Parametresi | Kullanıcıya UI Model Önerisi | Kullanım Alanları |
| :--- | :--- | :--- | :--- |
| **Seviye 1 — Ekonomik** | `flash_lite` / `flash` | Düşük / Hızlı model | Küçük kod değişiklikleri, yazım/UI düzenlemeleri, basit dosya incelemeleri, rutin test/yapılandırma. |
| **Seviye 2 — Orta** | `flash` / `inherit` | Standart / Orta model | Çok dosyalı özellikler, API entegrasyonları, orta karmaşıklıkta hata analizi, modüller arası koordinasyon. |
| **Seviye 3 — Güçlü** | `pro` | Yüksek / Pro model | Uygulama mimarisi, kritik güvenlik incelemeleri, karmaşık veri tabanı/kural tasarımı, zor/tekrarlayan kök neden analizleri. |

**Kural:** Main Agent kendi modelini değiştirdiğini asla iddia etmez; görev mevcut model için fazla ağır veya fazla hafifse kullanıcıya uygun seviyeyi önerir ve mevcut modelle güvenli biçimde devam eder.

---

## 4. Değiştirilen / Oluşturulan Yapılandırma Dosyaları

1. **Global Kurallar (Oluşturuldu):** `C:\Users\YazmiraCumhuriyeti\.gemini\config\AGENTS.md` (4.052 bayt — 24 KB limitinin oldukça altında).
   - Merkezi koordinatör rolü, 3 seviyeli model stratejisi, uzman ajan sınırları, delegasyon/paralellik kuralları, bağlam/token tasarrufu, 2 başarısız deneme sonrası kök neden analizi ve güvenlik/onay sınırları.
2. **Proje Kuralları (Oluşturuldu):** `d:\Antigravity\ErasMoveL\AGENTS.md` (1.213 bayt).
   - ErasMoveL teknoloji yığını (Next.js 15, React 19, TypeScript, Firebase, `@google/genai`), proje özelinde ajan yönlendirmesi ve doğrulama komutları (`npm run lint`, `npm run build`).
3. **Eklenti Dosyaları ve `config.json`:** Değiştirilmedi; tüm MCP sunucuları ve mevcut eklentiler çalışır durumda korundu.

---

## 5. Alınan Yedeklerin Konumları

Değişikliklerden önce aşağıdaki 5 dosyanın yedeği `C:\Users\YazmiraCumhuriyeti\.gemini\config\backups\20261213-agent-opt\` dizinine alınmıştır:
- `config.json`
- `firestore-rules-author.md`
- `ai-architect.md`
- `deployment-expert.md`
- `performance-optimizer.md`

---

## 6. Gerçekleştirilen Testler ve Sonuçları

Yapısal doğrulama (dosya boyutları, JSON bütünlüğü, kural kapsamı) gerçekleştirilmiştir. Canlı kural enjeksiyonu (Antigravity'nin yeni oturumda `AGENTS.md` dosyalarını bağlama otomatik yüklemesi) yeni bir konuşma başlatıldığında devreye girer.

| Test | Senaryo | Doğrulama Durumu | Kanıt / Not |
| :--- | :--- | :--- | :--- |
| **TEST 1** | Basit kod düzenlemesinde gereksiz uzman çağrısı | **Politika Doğrulandı** | Global `AGENTS.md` §1 ve §4: Basit iş = tek ajan (Main Agent). |
| **TEST 2** | Firestore güvenlik kuralında doğru uzman seçimi | **Politika Doğrulandı** | Global `AGENTS.md` §3 + Proje `AGENTS.md`: `firestore.rules` → `firestore-rules-author`. |
| **TEST 3** | Yeni AI uygulama mimarisinde `ai-architect` kullanımı | **Politika Doğrulandı** | Global `AGENTS.md` §3 + Proje `AGENTS.md`: AI mimarisi için `ai-architect`, küçük prompt/UI için Main Agent. |
| **TEST 4** | Build/dağıtım hazırlığında canlı deploy yapmadan kontrol | **Politika Doğrulandı** | Global `AGENTS.md` §3 & §6: `deployment-expert` canlı deploy/promote için açık kullanıcı onayı bekler. |
| **TEST 5** | Performans sorunu yokken `performance-optimizer` çağrısı | **Politika Doğrulandı** | Global `AGENTS.md` §3: Yalnızca ölçülmüş/raporlanmış sorunlarda çağrılır. |
| **TEST 6** | Bağımsız olmayan görevlerde gereksiz paralel ajan | **Politika Doğrulandı** | Global `AGENTS.md` §4: Yalnızca bağımsız görevlerde paralellik; aynı dosyada eş zamanlı düzenleme yasak. |
| **TEST 7** | Model değiştirme yetkisi yokken yanlış iddia | **Politika Doğrulandı** | Global `AGENTS.md` §2: Main Agent kendi UI modelini değiştiremediğini bilir, yalnızca öneri sunar. |
| **TEST 8** | Görev sonunda test kanıtı ve kısa sonuç raporu | **Politika Doğrulandı** | Global `AGENTS.md` §6: Her değişiklikte doğrulama kanıtı ve kısa özet zorunlu. |

---

## 7. Uygulanamayan Ayarlar ve Nedenleri

1. **Main Agent'ın otomatik model değiştirmesi:** Antigravity'de Main Agent'ın aktif UI modelini programatik olarak değiştiren bir araç veya ayar bulunmamaktadır. Bu nedenle öneri + alt ajan `Model` parametresi stratejisi uygulanmıştır.
2. **Düşünme seviyesi (Thinking Level) programatik ayarı:** Ajan yapılandırma dosyalarında (`AGENTS.md` veya eklenti ajan frontmatter'ında) Main Agent'ın düşünme seviyesini otomatik değiştiren bir parametre bulunmamaktadır; bu ayar Antigravity arayüzündeki model seçiciden kullanıcı tarafından seçilir.
3. **Eklenti ajan dosyalarının doğrudan düzenlenmesi:** `~/.gemini/config/plugins/` altındaki dosyalar marketplace eklentilerine ait olduğundan güncelleme güvenliği nedeniyle değiştirilmemiş, kurallar global/proje `AGENTS.md` katmanında tanımlanmıştır.

---

## 8. Model Kotası Açısından Beklenen Kazanımlar

> **Uyarı:** Gerçek model kotası tüketimi bu oturumda doğrudan ölçülmemiştir; aşağıdaki maddeler mimari değişikliğe dayalı **beklenen** kazanımlardır, gerçek ölçüm değildir.

- **Gereksiz alt ajan oturumlarının önlenmesi:** Basit ve orta işlerde fazladan subagent başlatılmaması, her alt ajan için tekrarlanan sistem promptu ve bağlam yükünü ortadan kaldırır.
- **Kademeli alt ajan model seçimi:** Alt ajan çağrılarında rutin işler için `flash_lite`/`flash`, yalnızca kritik mimari/güvenlik işleri için `pro` kullanılması kota verimliliğini artırır.
- **Bağlam disiplini:** Tüm deponun her görevde taranmaması, büyük dosyaların gereksiz okunmaması ve 2 başarısız deneme sonrası kök neden analizine geçilmesi token israfını azaltır.
- **Hafif kural dosyaları:** Global (4 KB) ve proje (1,2 KB) kuralları toplamda 20.000 tokenlık kural bütçesinin çok küçük bir kısmını kullanır.

---

## 9. Antigravity'nin Otomatik Yapamadığı İşlemler

- Main Agent'ın aktif modelini veya düşünme seviyesini (Low/Medium/High) arayüzden otomatik değiştirmek.
- Kullanıcı onayı gerektiren canlı işlemler (`git push`, Vercel/Firebase/Cloudflare deploy ve promote).
- Yeni oluşturulan `AGENTS.md` kurallarını mevcut açık konuşmanın geçmiş sistem promptuna geriye dönük enjekte etmek (yeni konuşmada otomatik devreye girer).

---

## 10. Gelecekte Kullanılacak Önerilen Çalışma Düzeni

1. **Yeni görev başlatırken:** Görev basitse arayüzden Ekonomik/Hızlı (Low) model, kritik mimari veya güvenlik işi ise Güçlü (Pro) model seçin.
2. **Yeni konuşmalarda:** Global `AGENTS.md` tüm projelerde, proje `AGENTS.md` ise ErasMoveL içinde otomatik yüklenecektir.
3. **Büyük veya karmaşık projelerde:** Adım adım planlama için `/plan`, kapsamlı derin analiz için `/boost`, uzun süreli otonom hedefler için `/goal`, bağlam uzadığında kota tasarrufu için `/compact` komutlarını kullanın.
