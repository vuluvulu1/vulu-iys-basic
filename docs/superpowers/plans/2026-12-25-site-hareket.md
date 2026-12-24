# Site hareketi ve telefonda üst menü: uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ana sayfaya "canlı ürün" hareketlerini (kendi kendine çalışan program görseli, açılış, kaydırınca belirme, dokunuş) ve telefonda tek satırlık üst menüyü eklemek.

**Architecture:** Bütün hareket stilleri yeni `Site/css/hareket.css`'te, davranış yeni `Site/js/hareket.js`'te; ikisi yalnızca `index.html`'e bağlanır. `<head>`'deki tek satırlık bir betik, hareket açıksa `<html>`'e `hareketli` sınıfını ekler; gizleyip gösteren her stil `.hareketli` altındadır, böylece JavaScript yoksa ya da "hareketi azalt" açıksa sayfa bugünkü gibi görünür. `hareket.js`'in saf (DOM'suz) işlevleri `module.exports` ile Node testlerine açılır (projedeki `site.js` deseni).

**Tech Stack:** Düz HTML/CSS/JS (paket yok), `node:test`, Playwright (tarayıcı testleri).

**Spec:** `docs/superpowers/specs/2026-12-25-site-hareket-design.md`
**Taslak:** `docs/superpowers/taslaklar/web-sitesi/hareket-secenekleri.html` (B seçeneği; süreler ve görünüm buradan)

## Global Constraints

- Dış kütüphane, video, animasyon dosyası yok. Hareket yalnızca `transform` ve `opacity` (parlama için `box-shadow` bir kez).
- "Hareketi azalt" (`prefers-reduced-motion: reduce`) açıksa her şey son hâliyle sabit, döngü hiç başlamaz.
- JavaScript yoksa sayfa bugünkü gibi eksiksiz görünür.
- Döngü yalnızca programın gerçekten yaptığı işleri gösterir; metinler spec'teki gibi.
- Renk, yazı tipi, metin ve bölüm düzeni değişmez. Demo, KVKK, yönetim sayfalarına dokunulmaz.
- Süreler: açılış ~0,7 sn, sıra arası 90 ms, eğri `cubic-bezier(.2, .8, .2, 1)`.
- Kod adları Türkçe, düz ve okunur (projenin geri kalanı gibi). Commit mesajlarına Co-Authored-By satırı eklenmez.

## Test çalıştırma

- Node testleri bu bilgisayarda Node olmadığı için sunucuda geçici klasörde çalışır:
  `bash C:/Users/Ardak/AppData/Local/Temp/claude/s/401073018825/scratchpad/nodetest.sh`
  (Site ve Site.Tests'i `/tmp/iys-test`'e kopyalar, `node --test Site.Tests/*.test.js` çalıştırır, siler).
  Betik yoksa aynı işi yapan tek satır: `tar -cf - Site Site.Tests | ssh vulu 'rm -rf /tmp/iys-test && mkdir /tmp/iys-test && cd /tmp/iys-test && tar -xf - && node --test Site.Tests/*.test.js; cd / && rm -rf /tmp/iys-test'`
- Playwright testleri (`Site.Tests/tarayici/`) bu ortamda çalıştırılamaz (Playwright yok, VDS'e kurulmaz). Yazılır,
  davranış uygulama içi tarayıcı panelinde `file:///C:/proje/vulu-iys-basic/Site/index.html` açılarak elle ve
  `javascript_tool` ile doğrulanır (bu bilgisayarda Python ve Node yok; dosyadan açılınca form sunucuya ulaşamaz,
  hareket ve menü için sorun değil). Sonuçta "tarayıcı testleri çalıştırılmadı" diye bildirilir.

## Review Focus

1. **Sekme arka planda / görsel ekran dışında:** döngü durur ve başa sarılır; geri gelince baştan başlar, üst üste binen iki döngü olmaz. (Task 5, `donguKontrolcusu` testi)
2. **JavaScript çalışmıyor ya da `hareket.js` yüklenemiyor:** hiçbir içerik görünmez kalmaz. (Task 3 ve 4: `.gozuk` yalnızca JS ekler; açılış CSS animasyonuyla kendiliğinden biter)
3. **Hareketi azalt açık:** `hareketli` sınıfı hiç eklenmez, sayılar son değerinde, döngü başlamaz. (Task 1 `hareketAcikMi` testi, Task 6 elle doğrulama)
4. **Telefonda menü açıkken bir bağlantıya basmak / Esc:** menü kapanır, `aria-expanded="false"` olur. (Task 2)
5. **Döngüde yeni satır eklenince giriş bölümünün yüksekliği zıplamaz.** (Task 5: liste 3 satırlık yer ayırır)

---

### Task 1: `hareket.js` iskeleti ve saf işlevler

**Files:**
- Create: `Site/js/hareket.js`
- Create: `Site.Tests/hareket.test.js`

**Interfaces:**
- Produces:
  - `DONGU_ADIMLARI`: `[{ ms: 1400, ad: "yeniKayit" }, { ms: 3000, ad: "taramaBasla" }, { ms: 5500, ad: "durumTamam" }, { ms: 6000, ad: "bildirimGoster" }, { ms: 8800, ad: "bildirimGizle" }, { ms: 10500, ad: "basaDon" }]`
  - `sayacDegerleri(hedef: number) -> number[]`: 1'den hedefe kadar; hedef ≤ 0 ise `[hedef]`.
  - `hareketAcikMi(pencere) -> boolean`: `pencere.matchMedia` yoksa `false`; `(prefers-reduced-motion: reduce)` eşleşiyorsa `false`; değilse `true`.
  - `menuyuDegistir(dugme, menu, acik?: boolean) -> boolean`: `acik` verilmezse tersine çevirir; `dugme`'ye `aria-expanded`, `aria-label` ("Menüyü kapat" / "Menüyü aç") yazar, `menu.classList`'e `acik` sınıfını ekler/çıkarır; yeni durumu döndürür.
  - Dosya sonunda: `if (typeof module !== "undefined") module.exports = { DONGU_ADIMLARI, sayacDegerleri, hareketAcikMi, menuyuDegistir, donguKontrolcusu };` (`donguKontrolcusu` Task 5'te eklenir; o zamana kadar listede yok.)
  - Tarayıcı kısmı `if (typeof document !== "undefined") { ... }` içinde (site.js deseni).

- [ ] **Step 1: Testleri yaz** (`Site.Tests/hareket.test.js`)

```js
const { DONGU_ADIMLARI, sayacDegerleri, hareketAcikMi, menuyuDegistir } = require("../Site/js/hareket.js");

test("döngü adımları sırayla ve 10,5 sn'de başa döner", () => {
  assert.deepStrictEqual(DONGU_ADIMLARI.map((a) => a.ad),
    ["yeniKayit", "taramaBasla", "durumTamam", "bildirimGoster", "bildirimGizle", "basaDon"]);
  for (let i = 1; i < DONGU_ADIMLARI.length; i++) assert.ok(DONGU_ADIMLARI[i].ms > DONGU_ADIMLARI[i - 1].ms);
  assert.strictEqual(DONGU_ADIMLARI.at(-1).ms, 10500);
});
test("sayacDegerleri: 1'den hedefe", () => {
  assert.deepStrictEqual(sayacDegerleri(3), [1, 2, 3]);
  assert.deepStrictEqual(sayacDegerleri(0), [0]);
});
test("hareketAcikMi: azalt ayarı ve matchMedia yokluğu", () => {
  const pencere = (azalt) => ({ matchMedia: (s) => ({ matches: azalt && s.includes("reduce") }) });
  assert.strictEqual(hareketAcikMi(pencere(false)), true);
  assert.strictEqual(hareketAcikMi(pencere(true)), false);
  assert.strictEqual(hareketAcikMi({}), false);
});
test("menuyuDegistir: açar, kapatır, aria yazar", () => {
  // sahte öğeler: setAttribute ile yazılanlar `oz`'de, classList bir Set
  ...
  assert.strictEqual(menuyuDegistir(dugme, menu), true);   // aria-expanded "true", aria-label "Menüyü kapat", menu'de "acik"
  assert.strictEqual(menuyuDegistir(dugme, menu), false);  // geri
  assert.strictEqual(menuyuDegistir(dugme, menu, false), false); // kapalıyken kapat: kapalı kalır
});
```

- [ ] **Step 2: Çalıştır, düştüğünü gör** — Beklenen: `Cannot find module '../Site/js/hareket.js'`.
- [ ] **Step 3: `Site/js/hareket.js`'i yaz** (yalnızca yukarıdaki dört parça + boş tarayıcı bloğu, dosya başında kısa Türkçe açıklama).
- [ ] **Step 4: Çalıştır, geçtiğini gör** — Beklenen: bütün Node testleri geçer (önceki 60 + yeni 4).
- [ ] **Step 5: Commit** — `git add Site/js/hareket.js Site.Tests/hareket.test.js && git commit -m "Site hareketi: saf işlevler ve testleri"`

### Task 2: Telefonda tek satırlık üst menü

**Files:**
- Modify: `Site/index.html` (üst çubuk; `<head>`'e `css/hareket.css`, `</body>` öncesine `js/hareket.js`)
- Create: `Site/css/hareket.css` (dosya başında açıklama; bu görev "Üst menü" bölümünü yazar)
- Modify: `Site/js/hareket.js` (tarayıcı bloğu: menüyü bağla)
- Test: `Site.Tests/tarayici/anasayfa.test.js`

**Interfaces:**
- Consumes: `menuyuDegistir` (Task 1).
- Produces (işaretleme, sonraki görevler dokunmaz):
  - `<nav class="ust-menu" id="ust-menu">` içine sona `<a class="menu-talep" href="#talep">Demo talep et</a>`.
  - Logodan sonra `<button class="menu-dugmesi" type="button" aria-controls="ust-menu" aria-expanded="false" aria-label="Menüyü aç">` (içinde üç çizgili SVG, `aria-hidden`).
  - Üstteki "Demo talep et" düğmesine `ust-talep` sınıfı.

Davranış (≤ 640 px, `hareket.css`): üst çubuk tek satır (logo · boşluk · WhatsApp · ☰); `.ust-talep` ve `.menu-dugmesi` dışında kalan `.ust-menu` gizli; `.ust-menu.acik` üst çubuğun altında tam genişlikte dikey liste (her bağlantı ≥ 44 px yükseklik); `.menu-talep` yalnızca dar ekranda görünür. 640 px üstünde `.menu-dugmesi` ve `.menu-talep` gizli, menü bugünkü gibi. JS'de: düğmeye basınca `menuyuDegistir`; menüdeki bir bağlantıya basınca ve Esc'te `menuyuDegistir(dugme, menu, false)`. JS yoksa dar ekranda menü bugünkü gibi açık görünür: gizleme kuralları `.hareketli` değil `.js-menu` sınıfına bağlıdır; `.js-menu`'yü `<head>`'deki betik hareket ayarından bağımsız olarak her zaman ekler (Task 3'teki betik iki sınıfı birden yönetir; bu görevde betik yalnızca `js-menu` ekler).

- [ ] **Step 1: Tarayıcı testlerini yaz** (`anasayfa.test.js` sonuna; `sayfaAc(tamam, 375)` mevcut yardımcıyla)
  - `"telefonda menü tek satır ve ☰ ile açılır"`: başta `#ust-menu a[href='#ozellikler']` görünmez, `.menu-dugmesi` görünür, `aria-expanded` `"false"`; tıklayınca bağlantı görünür ve `aria-expanded` `"true"`; üst çubuğun yüksekliği < 90 px (kapalıyken).
  - `"telefonda menüdeki bağlantı ve Esc menüyü kapatır"`: aç → `#ust-menu a[href='#fiyat']`'a tıkla → `aria-expanded` `"false"`; aç → `Escape` → `"false"`.
  - `"geniş ekranda ☰ yok, menü bugünkü gibi"`: 1280 px'te `.menu-dugmesi` görünmez, `#ust-menu a[href='#ozellikler']` görünür.
- [ ] **Step 2: İşaretlemeyi, `hareket.css` menü bölümünü ve menü bağlamayı yaz.**
- [ ] **Step 3: Doğrula** — Node testleri geçer. Tarayıcı panelinde 375 px ve 1280 px'te üç testin söylediğini elle kontrol et (+ JS kapalıyken dar ekranda menü bağlantıları görünür: `<head>` betiği silinmiş bir kopyayla değil, `document.documentElement.classList.remove("js-menu")` ile).
- [ ] **Step 4: Commit** — `git commit -m "Site: telefonda tek satırlık üst menü"` (değişen dosyalar adıyla eklenir).

### Task 3: Açılış, sayarak gelen sayılar, sıcak ışık, dokunuş

**Files:**
- Modify: `Site/index.html` (`<head>` betiği; giriş bölümünde sınıflar ve `data-say`)
- Modify: `Site/css/hareket.css` ("Açılış", "Işık", "Dokunuş" bölümleri)
- Modify: `Site/js/hareket.js` (sayaç)

**Interfaces:**
- Consumes: `hareketAcikMi`, `sayacDegerleri` (Task 1).
- Produces:
  - `<head>` betiği (`<link>`'lerden sonra, satır içi): `js-menu`'yü her zaman, `hareketli`'yi yalnızca `hareketAcikMi(window)` doğruysa ekler. (Betik `hareket.js` yüklenmeden çalıştığı için aynı koşulu satır içinde yazar: `!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)`; `hareket.js`'teki işlevle aynı kural, yorumla bağlanır.)
  - Giriş bölümünde `.gir` sınıfı ve `style="--s:N"`: üst başlık 1, `h1` 2, `.giris-metni` 3, düğmeler 4, alt not 5. `.vitrin-pencere` ve `.vitrin-telefon` kendi animasyonlarıyla (pencere 250 ms, telefon 500 ms gecikme; taslaktaki `pencereGel`, `telefonGel`).
  - Özet kutularındaki sayılara `data-say` (Açık iş 7, Teslim bekleyen 3, Bugün açılan 2, Kritik stok 2). "Bugün açılan"a ayrıca `data-bugun` (Task 5 kullanır). "1.850 ₺" sayılmaz.

Davranış: `.hareketli .gir` CSS animasyonuyla görünür hâle gelir (JS'e bağlı değil; `animation-fill-mode: both`). Sayaç `hareketli` varken sayfa açılınca 400 ms sonra 900 ms'de hedefe sayar. `.vitrin::before` sıcak ışık (taslaktaki `nefes`, 6 sn). Dokunuş: `.kart`, `.kart-cizgili`, `.akis-kutu` hover'da `translateY(-4px)` ve vurgu kenarı; `.dugme` hover'da `translateY(-2px)`; `.dugme-ana`'da ışık süzülmesi (`::after`, taslaktaki gibi). Hover kuralları `@media (hover: hover)` içinde. Var olan `site.css` hareket azaltma kuralı `!important` ile her şeyi zaten durdurur; `hareket.css` ayrıca bir şey eklemez.

- [ ] **Step 1: Yaz** (betik, sınıflar, CSS bölümleri, sayaç).
- [ ] **Step 2: Doğrula** — Node testleri geçer. Tarayıcı panelinde: açılışta parçalar sırayla gelir, sayılar 0'dan sayar ve 7/3/2/2'de durur. "Hareketi azalt" panelde taklit edilemediği için onun testi Task 6'daki Playwright testidir; burada yalnızca `hareketli` sınıfı kaldırılınca (`classList.remove`) her şeyin görünür ve sabit olduğu kontrol edilir.
- [ ] **Step 3: Commit** — `git commit -m "Site hareketi: açılış, sayaç, ışık ve dokunuş"`

### Task 4: Kaydırınca belirme

**Files:**
- Modify: `Site/css/hareket.css` ("Kaydırınca" bölümü)
- Modify: `Site/js/hareket.js`

**Interfaces:**
- Produces: `.gozuk` (gizli, `translateY(24px)`, `opacity 0`) ve `.gozuk.gorundu` (görünür); geçiş gecikmesi `calc(var(--s) * 90ms)`.

Davranış: `hareketli` varsa JS, giriş bölümü (`#ust`) dışındaki şu öğelere `gozuk` ekler: `.bolum .ust-baslik`, `.bolum .baslik`, `.kart`, `.kart-cizgili`, `.akis-kutu`, `.adimlar li`, `.fiyat-karti`, `.on-izleme`, `#talep-formu`. `--s`, öğenin aynı üst öğedeki kardeşleri arasındaki sırasıdır (en çok 5). `IntersectionObserver` (`threshold: 0.15`) ekrana giren öğeye `gorundu` ekler ve onu bırakır (bir kez). `IntersectionObserver` yoksa hepsine hemen `gorundu`. İşaretleme değişmez; sınıfları yalnızca JS ekler, böylece JS yoksa hiçbir şey gizlenmez.

- [ ] **Step 1: Yaz.**
- [ ] **Step 2: Doğrula** — tarayıcı panelinde aşağı kaydırınca kartlar sırayla gelir; sayfanın en altına atlayınca (`#talep`) form görünür; sayfa sonundaki hiçbir öğe `gozuk` olup `gorundu` olmadan kalmaz (`javascript_tool`: en alta kaydırıp 1 sn sonra `document.querySelectorAll('.gozuk:not(.gorundu)')` içinde ekranda olan öğe sayısı 0).
- [ ] **Step 3: Commit** — `git commit -m "Site hareketi: kaydırınca belirme"`

### Task 5: Kendi kendine çalışan program görseli

**Files:**
- Modify: `Site/index.html` (giriş görseli)
- Modify: `Site/css/hareket.css` ("Döngü" bölümü)
- Modify: `Site/js/hareket.js`
- Test: `Site.Tests/hareket.test.js`

**Interfaces:**
- Consumes: `DONGU_ADIMLARI` (Task 1), `[data-bugun]` (Task 3).
- Produces:
  - İşaretleme: pencere listesinin kabı `id="vitrin-liste"` (3 satırlık `min-height`); SK-00040 satırının durum rozetine `id="vitrin-durum"` ve `durum-devam` sınıfı (bugün SK-00039 "Tamamlandı" olarak kalır); telefondaki "QR okut" kutusuna `class="vitrin-qr"`; `.vitrin` içine sona `<div class="vitrin-bildirim" aria-hidden="true">✓ WhatsApp mesajı hazır: "Cihazınız teslime hazır"</div>`.
  - `donguKontrolcusu(adimlar, isle, zaman = { setTimeout, clearTimeout }) -> { baslat(), durdur() }`: `baslat()` her adım için `isle(ad)` zamanlar; `basaDon`'da `isle("basaDon")` çağırır ve kendini yeniden başlatır; `baslat()` çalışırken yeniden çağrılırsa önce durdurur (üst üste döngü olmaz); `durdur()` bekleyen zamanlayıcıları siler ve `isle("basaDon")` ile görseli başa sarar. `module.exports`'a eklenir.

`isle(ad)` (tarayıcı bloğunda, DOM'a bağlı):
- `yeniKayit`: listenin başına `SK-00041 · Galaxy A54 · Mert Aydın`, rozet "Yeni" (`durum-yeni`, vurgu rengi) satırı, `satirGel` animasyonuyla; `[data-bugun]` 3 olur.
- `taramaBasla`: `.vitrin-qr`'ye `tara` sınıfı (taslaktaki tarama çizgisi, 1,2 sn × 2).
- `durumTamam`: `tara` kalkar; `#vitrin-durum` "Tamamlandı", `durum-tamam` ve bir kez `parla`.
- `bildirimGoster` / `bildirimGizle`: `.vitrin-bildirim`'e `goster` ekle / çıkar.
- `basaDon`: yeni satır silinir, rozet "Devam ediyor" ve `durum-devam`, `[data-bugun]` 2, `tara` ve `goster` kalkar.

Başlatma: yalnızca `hareketli` varsa. `.vitrin` ekrandayken (`IntersectionObserver`) ve `document.visibilityState === "visible"` iken `baslat()`, değilse `durdur()`. Bildirim dar ekranda pencerenin altında, taslaktaki konumda (sağ alt); telefon gizliyse `taramaBasla` görünmez, sorun değil.

- [ ] **Step 1: `donguKontrolcusu` testlerini yaz** (sahte zamanlayıcı: `setTimeout` çağrıları bir listede, testte elle tetiklenir)
  - `"donguKontrolcusu: adımları sırayla işler ve başa dönünce yeniden başlar"`: bütün zamanlayıcılar sırayla tetiklenince `isle` çağrıları `DONGU_ADIMLARI` adları olur ve ardından yeni bir tur zamanlanmış olur (bekleyen 6 zamanlayıcı).
  - `"donguKontrolcusu: durdur bekleyenleri siler ve başa sarar"`: `baslat(); durdur();` → bekleyen zamanlayıcı 0, son `isle` çağrısı `"basaDon"`.
  - `"donguKontrolcusu: iki kez baslat üst üste döngü kurmaz"`: `baslat(); baslat();` → bekleyen zamanlayıcı 6.
- [ ] **Step 2: Çalıştır, düştüğünü gör** — Beklenen: `donguKontrolcusu is not a function`.
- [ ] **Step 3: `donguKontrolcusu`'nu yaz.**
- [ ] **Step 4: Çalıştır, geçtiğini gör.**
- [ ] **Step 5: İşaretleme, CSS ve `isle` + başlatmayı yaz.**
- [ ] **Step 6: Doğrula** — tarayıcı panelinde 1280 px: bir tur boyunca dört olay sırayla olur, giriş bölümünün yüksekliği tur boyunca değişmez (`javascript_tool` ile `#ust` yüksekliği 0. ve 2. saniyede eşit); aşağı kaydırınca döngü durur (yeni satır yok), yukarı gelince baştan başlar. 375 px: pencere, yeni satır, durum ve bildirim görünür, taşma yok.
- [ ] **Step 7: Commit** — `git commit -m "Site hareketi: kendi kendine çalışan program görseli"`

### Task 6: Son kontrol, README, sunucuya yükleme

**Files:**
- Test: `Site.Tests/tarayici/anasayfa.test.js`
- Modify: `README.md` ("vulu web sitesi" bölümüne bir paragraf)

- [ ] **Step 1: Tarayıcı testlerini yaz**
  - `"hareketi azalt açıkken her şey sabit"`: `tarayici.newPage({ reducedMotion: "reduce" })` ile açılan sayfada `html` `hareketli` sınıfı yok, `[data-say]` değerleri 7/3/2/2, 11 sn içinde `#vitrin-liste` satır sayısı değişmez.
  - `"JavaScript kapalıyken içerik görünür"`: `javaScriptEnabled: false` ile `#talep-formu` ve `.fiyat-karti` görünür, 375 px'te `#ust-menu a[href='#ozellikler']` görünür.
- [ ] **Step 2: README** — "vulu web sitesi" bölümüne: ana sayfadaki hareketler `css/hareket.css` ve `js/hareket.js`'te; "hareketi azalt" açıksa ve JavaScript yoksa sayfa sabit görünür; döngüdeki metinler `hareket.js`'te.
- [ ] **Step 3: Bütün testler** — Node testleri (sunucuda) ve `dotnet test SiteApi.Tests` geçer; tarayıcı testleri çalıştırılamadığı bildirilir.
- [ ] **Step 4: Commit** — `git commit -m "Site hareketi: README ve son testler"`
- [ ] **Step 5: Sunucuya yükle** — `tar -C Site -cf - . | ssh vulu 'tar -C /srv/vulu-iys-site/site -xf - --no-same-owner && chown -R root:root /srv/vulu-iys-site/site && find /srv/vulu-iys-site/site -type f -exec chmod 644 {} +'`; ardından https://iys.vuluvulu.com.tr/ tarayıcı panelinde masaüstü ve 375 px'te açılıp döngü ve menü görülür; `free -m` değişmez (sunucu değişmedi).
- [ ] **Step 6: `master`'a göndermeden önce proje sahibine sor.**
