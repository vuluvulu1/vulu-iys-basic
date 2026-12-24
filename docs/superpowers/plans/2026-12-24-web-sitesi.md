# vulu İYS Web Sitesi Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** vulu yazılımın vulu İYS'yi tanıtıp sattığı statik siteyi (ana sayfa, tarayıcıda çalışan demo, KVKK, vulu yönetim) ve form ile yönetim sayfasının konuştuğu küçük `SiteApi` sunucusunu kurmak.

**Architecture:** `Site/` düz HTML/CSS/JavaScript dosyalarıdır, Render'ın statik site hizmetinde durur. Demo bütün verisini tarayıcı belleğinde tutar; kuralları `Site/js/demo/kurallar.js` içindeki saf fonksiyonlardır. `SiteApi/` mevcut `Api`'ye benzeyen ama ondan bağımsız bir ASP.NET Core sunucusudur: demo taleplerini ve vulu çalışanlarını Atlas'taki `vulu_site` veritabanında tutar.

**Tech Stack:** .NET 10 (ASP.NET Core, MongoDB.Driver 3.12.0, BCrypt.Net-Next 4.2.0, xUnit), düz JavaScript (Node 22 yerleşik `node --test` ile birim testleri, Playwright ile tarayıcı testleri), Render (static site + Docker web service).

**Spec:** `docs/superpowers/specs/2026-12-24-web-sitesi-design.md`
**Onaylanan taslaklar:** `docs/superpowers/taslaklar/web-sitesi/` (`Main.dc.html` ana sayfa, `Demo.dc.html` demo, `Yonetim.dc.html` yönetim). Bu dosyalar bir tasarım aracının biçimindedir (`<x-dc>`, `{{...}}`); metinleri ve görünümü buradan alınır, dosyaların kendisi siteye konmaz.

## Global Constraints

- Adlar ve yorumlar Türkçe, mevcut projedeki gibi (`Musteri`, `ParcaEkle`, `kayitAra`). Kod düz ve anlatılabilir: JS'de çatı, sınıf hiyerarşisi, npm bağımlılığı ya da derleme adımı yok.
- JS dosya kalıbı: her dosya tarayıcıda global fonksiyonlar tanımlar ve en sonda `if (typeof module !== "undefined") module.exports = { ...adlar };` ile Node testlerine açılır. Başka bir dosyanın fonksiyonlarını kullanan dosya en başta `if (typeof require !== "undefined") Object.assign(globalThis, require("./kurallar.js"));` (ilgili yol) satırını taşır.
- JS testleri `Site/` dışında, `Site.Tests/` klasöründedir (statik siteyle yayımlanmasın diye). Birim: `node --test "Site.Tests/*.test.js"`. Tarayıcı: `node --test "Site.Tests/tarayici/*.test.js"` (Playwright gerekir; bu ortamda `require("playwright")` hazırdır, tarayıcı indirilmez).
- .NET: `net10.0`; `MongoDB.Driver` 3.12.0 ve `BCrypt.Net-Next` 4.2.0 (Api ile aynı sürümler). `SiteApi`, `Modeller` projesine referans vermez.
- Renkler (spec): arka `#1a110a`, yüzey `#2b1a10`, kutu `#3a2416`, çizgi `#4a3020`, yazı `#f3e6d6`, soluk `#d9c3ab` ve `#b89a7c`, vurgu `#b5804f` (üstünde `#1a110a` yazı), açık vurgu `#c99463`, mavi `#8fb3d9`, yeşil `#8bc48a`, kırmızı `#e5604d`.
- Fontlar: Inter (metin), Space Grotesk (başlık), `Site/fontlar/` içinden (latin + latin-ext). Sitenin dışarıya yaptığı tek istek `SiteApi`'yedir; Google Fonts, analiz, çerez yok.
- Para biçimi `3.750,00 ₺` (tr-TR, 2 ondalık; programdaki `N2 + " ₺"`). Servis no `SK-<yıl>-<5 hane>`, ör. `SK-2026-00021`. Tarih-saat `24.12.2026 09:05`.
- Yer tutucular köşeli parantezle, büyük harfle: `[FİYAT]`, `[DÖNEM]`, `[FİYATLANDIRMA AÇIKLAMASI]`, `[EK HİZMET]`, `[WHATSAPP_NUMARASI]`, `[TELEFON]`, `[E-POSTA]`, `[ADRES]`, `[KVKK_METNİ]`.
- Metinler taslaktan birebir alınır; programda olmayan bir özellik, uydurma rakam ya da müşteri yorumu yazılmaz.
- Demo verisi yalnızca bellekte; `localStorage`, `sessionStorage`, çerez kullanılmaz. Tek istisna: yönetim sayfasının token'ı `sessionStorage`'da.
- Değişmeyecekler: `Api/`, `Masaustu/`, `Mobil/`, `Modeller/`, `Paketleyici/`, kök `Dockerfile`, `render.yaml`.
- Erişilebilirlik: gerçek `<button>`, `<a href>`, `<label>`; dokunma hedefi en az 44 px; metin kontrastı en az 4.5:1; renkle verilen bilgi yazıyla da verilir (ör. kritik stok satırında "Kritik" etiketi); `prefers-reduced-motion: reduce` altında animasyon yok.
- 390 px genişlikte bütün sayfalar kullanılır, sayfa yatay kaymaz; geniş tablolar kendi kutularında (`overflow-x: auto`) kayar.

## Review Focus

- **Türkçe harflerle arama:** "İPHONE", "ıphone", "ŞAHİN", "şahin" doğru kaydı bulmalı (`toLocaleLowerCase("tr")`). Testler: Task 6 `kayitAra`, Task 9 `talepleriSuz`.
- **Telefonun farklı yazılışları:** "0555 201 11 01", "+90 555 201 11 01", "05552011101", "(0555) 201-11-01" formda geçerli; demoda ve yönetimde rakamlarla aranınca bulunur; WhatsApp numarasına doğru çevrilir. Testler: Task 1, Task 4 `whatsappNumarasi`, Task 6, Task 9.
- **Uyuyan sunucuya form gönderme:** ilk istek bir dakika sürebilir; buton kilitli kalır, ikinci tıklama ikinci talep göndermez, 90 sn sonra anlaşılır bir mesaj çıkar. Testler: Task 5 `tekSeferlik`, zaman aşımı.
- **Ziyaretçinin yazdığı HTML karakterleri** (`<img onerror>`, `"`, `&`) demoda ve yönetim sayfasında yazı olarak görünür, çalışmaz. Testler: Task 4 `kacis`, Task 7 ve Task 9 tarayıcı testleri.
- **Oturumun düşmesi:** token süresi dolar ya da SiteApi yeniden başlarsa (tokenlar bellekte), yönetim sayfası 401 alınca giriş ekranına "Oturumunuz kapandı, tekrar giriş yapın." ile döner. Test: Task 9 tarayıcı testi.

---

### Task 1: SiteApi projesi, modeller ve saf kurallar

**Files:**
- Create: `SiteApi/SiteApi.csproj`, `SiteApi/Program.cs`, `SiteApi/Controllers/SaglikController.cs`, `SiteApi/Talep.cs`, `SiteApi/Calisan.cs`, `SiteApi/Istekler.cs`, `SiteApi/TalepDogrulama.cs`, `SiteApi/IpSiniri.cs`, `SiteApi/appsettings.json`, `SiteApi/Properties/launchSettings.json`
- Create: `SiteApi.Tests/SiteApi.Tests.csproj`, `SiteApi.Tests/TalepDogrulamaTestleri.cs`, `SiteApi.Tests/IpSiniriTestleri.cs`, `SiteApi.Tests/TalepDurumlariTestleri.cs`
- Modify: `vulu-iys-basic.slnx` (iki projeyi ekle)

**Interfaces:**
- Produces (namespace `SiteApi`; JSON alanları ASP.NET varsayılanıyla camelCase döner):
  - `static class TalepDurumlari { const string Yeni = "Yeni", Arandi = "Arandı", DemoKuruldu = "Demo kuruldu", Satildi = "Satıldı", Vazgecti = "Vazgeçti"; static readonly string[] Hepsi; static bool GecerliMi(string durum) }`
  - `class Talep { string Id; DateTime Tarih; string AdSoyad, Isletme, Telefon, Sehir, TeknisyenSayisi, Not; string Durum = TalepDurumlari.Yeni; List<TalepGecmisSatiri> Gecmis = []; }`
  - `class TalepGecmisSatiri { DateTime Tarih; string KullaniciAdi; string Aciklama; }`
  - `class Calisan { string Id; string KullaniciAdi; [JsonIgnore] string SifreHash; string AdSoyad; bool AktifMi = true; }`
  - `Istekler.cs`: `TalepIstegi { AdSoyad, Isletme, Telefon, Sehir, TeknisyenSayisi, Not: string; KvkkOnay: bool; Website: string }` (Website = bot tuzağı), `GirisIstegi { KullaniciAdi, Sifre }`, `GirisCevabi { Token: string; Calisan: Calisan }`, `DurumIstegi { Durum }`, `NotIstegi { Metin }`, `SifreDegistirIstegi { EskiSifre, YeniSifre }`, `CalisanIstegi { KullaniciAdi, AdSoyad, Sifre }`, `AktiflikIstegi { AktifMi: bool }`. Bütün string alanlar `= ""`.
  - `static class TalepDogrulama { static string? Hata(TalepIstegi istek); static bool TuzakDoluMu(TalepIstegi istek); static Talep TalebeCevir(TalepIstegi istek, DateTime simdi) }`
  - `static class IpSiniri { const int SaatlikHak = 5; static bool IzinVer(string ip, DateTime simdi) }`
  - `GET api/saglik` → 200, gövde `hazır`.

- [ ] **Step 1: .NET 10 SDK'yı hazırla**

Run: `dotnet --version || (curl -sSL https://builds.dotnet.microsoft.com/dotnet/scripts/v1/dotnet-install.sh -o /tmp/dotnet-install.sh && bash /tmp/dotnet-install.sh --channel 10.0 --install-dir $HOME/.dotnet)`; sonra `export PATH=$HOME/.dotnet:$PATH; dotnet --version`
Expected: `10.` ile başlayan bir sürüm.

- [ ] **Step 2: Projeleri oluştur**

`SiteApi/SiteApi.csproj`: `Api/Api.csproj` gibi (`Microsoft.NET.Sdk.Web`, net10.0, Nullable, ImplicitUsings, iki paket; `appsettings.Local.json;appsettings.Local.ornek.json` yayımlanmaz). Test projesi: `dotnet new xunit -n SiteApi.Tests -o SiteApi.Tests -f net10.0`, varsayılan `UnitTest1.cs` silinir, `dotnet add SiteApi.Tests reference SiteApi`. İkisi de `vulu-iys-basic.slnx`'e eklenir. `launchSettings.json`: tek profil `http`, `http://localhost:5060`, Development. `appsettings.json`: `Mongo:BaglantiDizesi` = `mongodb://localhost:27017`, `Mongo:VeritabaniAdi` = `vulu_site`, `IlkCalisan:KullaniciAdi` = `vulu`, `IlkCalisan:Sifre` = `vulu1234`, `Site:Adres` = `http://localhost:5500,http://127.0.0.1:5500`.

- [ ] **Step 3: Failing testleri yaz**

```csharp
// TalepDogrulamaTestleri.cs
static TalepIstegi Gecerli() => new() { Telefon = "0555 201 11 01", KvkkOnay = true };

[Fact] public void GecerliTalep_HataYok() => Assert.Null(TalepDogrulama.Hata(Gecerli()));

[Theory]
[InlineData("0555 201 11 01")] [InlineData("+90 555 201 11 01")]
[InlineData("05552011101")] [InlineData("(0555) 201-11-01")]
public void TelefonYazilislari_Gecerli(string tel) { var i = Gecerli(); i.Telefon = tel; Assert.Null(TalepDogrulama.Hata(i)); }

[Theory] [InlineData("")] [InlineData("555 11")] [InlineData("12345678901234")]
public void TelefonGecersiz_Hata(string tel) { var i = Gecerli(); i.Telefon = tel;
    Assert.Equal("Geçerli bir telefon numarası yazın.", TalepDogrulama.Hata(i)); }

[Fact] public void KvkkOnaysiz_Hata() { var i = Gecerli(); i.KvkkOnay = false;
    Assert.Equal("KVKK aydınlatma metnini onaylamanız gerekiyor.", TalepDogrulama.Hata(i)); }

[Fact] public void UzunAlanlar_Hata() {
    var i = Gecerli(); i.AdSoyad = new string('a', 101); Assert.Equal("Ad soyad çok uzun.", TalepDogrulama.Hata(i));
    i = Gecerli(); i.Isletme = new string('a', 101); Assert.Equal("İşletme adı çok uzun.", TalepDogrulama.Hata(i));
    i = Gecerli(); i.Sehir = new string('a', 51); Assert.Equal("Şehir çok uzun.", TalepDogrulama.Hata(i));
    i = Gecerli(); i.Not = new string('a', 1001); Assert.Equal("Not en fazla 1000 karakter olabilir.", TalepDogrulama.Hata(i)); }

[Theory] [InlineData("")] [InlineData("1")] [InlineData("2–3")] [InlineData("4 ve üzeri")]
public void TeknisyenSayisi_Gecerli(string s) { var i = Gecerli(); i.TeknisyenSayisi = s; Assert.Null(TalepDogrulama.Hata(i)); }

[Fact] public void TeknisyenSayisi_Gecersiz() { var i = Gecerli(); i.TeknisyenSayisi = "10";
    Assert.Equal("Teknisyen sayısı geçerli değil.", TalepDogrulama.Hata(i)); }

[Fact] public void Tuzak() { var i = Gecerli(); Assert.False(TalepDogrulama.TuzakDoluMu(i));
    i.Website = "http://spam"; Assert.True(TalepDogrulama.TuzakDoluMu(i)); }

[Fact] public void TalebeCevir_KirpilirVeYeniOlur() {
    var simdi = new DateTime(2026, 12, 24, 9, 0, 0, DateTimeKind.Utc);
    var i = Gecerli(); i.AdSoyad = "  Kemal Arı "; i.Not = " Fiyat ";
    Talep t = TalepDogrulama.TalebeCevir(i, simdi);
    Assert.Equal("Kemal Arı", t.AdSoyad); Assert.Equal("Fiyat", t.Not); Assert.Equal("Yeni", t.Durum);
    Assert.Equal(simdi, t.Tarih); Assert.Empty(t.Gecmis); Assert.False(string.IsNullOrEmpty(t.Id)); }
```

`"2–3"` içindeki çizgi U+2013'tür (formdaki seçenekle aynı). Telefon kuralı: rakam sayısı 10 ile 13 arası. Kontrol sırası: telefon, KVKK, uzunluklar, teknisyen sayısı.

```csharp
// IpSiniriTestleri.cs — her test kendi IP'sini kullanır (sınıf statik durum tutar)
static readonly DateTime T0 = new(2026, 12, 24, 9, 0, 0, DateTimeKind.Utc);
[Fact] public void IlkBesKabul_AltinciRed() { for (int n = 0; n < 5; n++) Assert.True(IpSiniri.IzinVer("10.0.0.1", T0));
    Assert.False(IpSiniri.IzinVer("10.0.0.1", T0)); }
[Fact] public void PencereKayar() { for (int n = 0; n < 5; n++) IpSiniri.IzinVer("10.0.0.2", T0);
    Assert.False(IpSiniri.IzinVer("10.0.0.2", T0.AddMinutes(59)));
    Assert.True(IpSiniri.IzinVer("10.0.0.2", T0.AddMinutes(61))); }
[Fact] public void FarkliIpEtkilenmez() { for (int n = 0; n < 5; n++) IpSiniri.IzinVer("10.0.0.3", T0);
    Assert.True(IpSiniri.IzinVer("10.0.0.4", T0)); }

// TalepDurumlariTestleri.cs
[Fact] public void Hepsi_Sirali() => Assert.Equal(new[] { "Yeni", "Arandı", "Demo kuruldu", "Satıldı", "Vazgeçti" }, TalepDurumlari.Hepsi);
[Fact] public void GecerliMi() { Assert.True(TalepDurumlari.GecerliMi("Arandı")); Assert.False(TalepDurumlari.GecerliMi("arandı"));
    Assert.False(TalepDurumlari.GecerliMi("")); }
```

- [ ] **Step 4: Testlerin başarısız olduğunu gör**

Run: `dotnet test SiteApi.Tests`
Expected: derleme hatası (`TalepDogrulama`, `IpSiniri`, `TalepDurumlari` yok).

- [ ] **Step 5: Modelleri, `TalepDogrulama`, `IpSiniri`, `SaglikController` ve `Program.cs`'i yaz**

`IpSiniri`: `ConcurrentDictionary<string, List<DateTime>>`; her çağrıda bir saatten eski zamanlar atılır; kalan sayı 5 ise `false` döner ve kaydetmez, değilse zamanı ekleyip `true`. `TalebeCevir`: alanları `Trim()` eder, `Id = ObjectId.GenerateNewId().ToString()`. `Program.cs` bu adımda yalnızca `AddControllers` / `MapControllers` (veritabanı Task 2'de gelir).

- [ ] **Step 6: Testlerin geçtiğini gör**

Run: `dotnet test SiteApi.Tests`
Expected: bütün testler PASS.

- [ ] **Step 7: Commit**

```bash
git add SiteApi SiteApi.Tests vulu-iys-basic.slnx
git commit -m "SiteApi: proje, talep modelleri ve doğrulama kuralları"
```

---

### Task 2: Veritabanı, çalışan girişi ve çalışan yönetimi

**Files:**
- Create: `SiteApi/Veritabani.cs`, `SiteApi/Oturumlar.cs`, `SiteApi/GirisKilidi.cs`, `SiteApi/CalisanDogrulama.cs`, `SiteApi/Controllers/KimlikController.cs`, `SiteApi/Controllers/CalisanlarController.cs`, `SiteApi/appsettings.Local.ornek.json`
- Modify: `SiteApi/Program.cs`
- Test: `SiteApi.Tests/GirisKilidiTestleri.cs`, `SiteApi.Tests/CalisanDogrulamaTestleri.cs`

**Interfaces:**
- Consumes: Task 1 modelleri.
- Produces:
  - `static class Veritabani { static IMongoCollection<Talep> Talepler; static IMongoCollection<Calisan> Calisanlar; static Task Baslat(IConfiguration ayarlar); static string YeniId() }`. Koleksiyon adları `talepler`, `calisanlar`. `KullaniciAdi` üzerinde benzersiz index. Hiç çalışan yoksa `IlkCalisan:KullaniciAdi` / `IlkCalisan:Sifre` ile, `AdSoyad = "vulu"` olan ilk hesap açılır.
  - `static class Oturumlar { static string Ac(string calisanId); static void Kapat(HttpRequest istek); static Task<Calisan?> CalisaniBul(HttpRequest istek) }`: `Api/Oturumlar.cs`'nin kopyası (8 saat boşta kalma, her istekte hesap veritabanından okunur, pasif hesap null).
  - `static class GirisKilidi`: `Api/GirisKilidi.cs`'nin kopyası (5 hak, 5 dakika), namespace `SiteApi`.
  - `static class CalisanDogrulama { static string? Hata(CalisanIstegi istek) }`
  - Uç noktalar (hepsi giriş ister, `giris` hariç; token yoksa 401):
    - `POST api/kimlik/giris` → `GirisCevabi`; hatalar `Api/Controllers/KimlikController.cs` ile aynı metinler.
    - `POST api/kimlik/cikis`, `POST api/kimlik/sifre-degistir` (Api ile aynı kurallar ve metinler).
    - `GET api/calisanlar` → `KullaniciAdi`'na göre sıralı liste.
    - `POST api/calisanlar` (`CalisanIstegi`) → eklenen `Calisan`; aynı ad varsa 400 `Bu kullanıcı adı zaten var.`
    - `PUT api/calisanlar/{id}/aktif` (`AktiflikIstegi`) → 200; kendi hesabını pasif yapmaya çalışırsa 400 `Kendi hesabınızı pasif yapamazsınız.`

- [ ] **Step 1: Failing testleri yaz**

```csharp
// GirisKilidiTestleri.cs — her test farklı kullanıcı adı
[Fact] public void DortYanlis_KilitYok() { for (int n = 0; n < 4; n++) GirisKilidi.YanlisGirildi("t1");
    Assert.Equal(0, GirisKilidi.KalanDakika("t1")); }
[Fact] public void BesinciYanlis_BesDakikaKilit() { for (int n = 0; n < 5; n++) GirisKilidi.YanlisGirildi("t2");
    Assert.Equal(5, GirisKilidi.KalanDakika("t2")); }
[Fact] public void DogruGiris_SayaciSifirlar() { for (int n = 0; n < 4; n++) GirisKilidi.YanlisGirildi("t3");
    GirisKilidi.DogruGirildi("t3"); GirisKilidi.YanlisGirildi("t3"); Assert.Equal(0, GirisKilidi.KalanDakika("t3")); }

// CalisanDogrulamaTestleri.cs
static CalisanIstegi C(string ad) => new() { KullaniciAdi = ad, AdSoyad = "Ayşe K", Sifre = "12345678" };
[Theory] [InlineData("ayse.k")] [InlineData("AYSE")] [InlineData("ali_12")]
public void KullaniciAdi_Gecerli(string ad) => Assert.Null(CalisanDogrulama.Hata(C(ad)));
[Theory] [InlineData("ab")] [InlineData("ayşe")] [InlineData("ali veli")] [InlineData("abcdefghijklmnopqrstuvwxyz12345")]
public void KullaniciAdi_Gecersiz(string ad) => Assert.Equal(
    "Kullanıcı adı 3-30 karakter olmalı; yalnızca harf, rakam, nokta ve alt çizgi.", CalisanDogrulama.Hata(C(ad)));
[Fact] public void AdSoyadBos() { var c = C("ayse"); c.AdSoyad = " "; Assert.Equal("Ad soyad boş olamaz.", CalisanDogrulama.Hata(c)); }
[Fact] public void SifreKisa() { var c = C("ayse"); c.Sifre = "1234567"; Assert.Equal("Şifre en az 8 karakter olmalı.", CalisanDogrulama.Hata(c)); }
```

Kullanıcı adı kuralı kırpılıp küçük harfe çevrilmiş değere uygulanır: `^[a-z0-9._]{3,30}$`.

- [ ] **Step 2: Testlerin başarısız olduğunu gör**

Run: `dotnet test SiteApi.Tests`
Expected: derleme hatası (`GirisKilidi`, `CalisanDogrulama` yok).

- [ ] **Step 3: Sınıfları ve controller'ları yaz**

`Program.cs`: `Api/Program.cs` gibi `appsettings.Local.json` okunur, `await Veritabani.Baslat(builder.Configuration)`. `appsettings.Local.ornek.json`: `Api/appsettings.Local.ornek.json` biçiminde, `VeritabaniAdi` `vulu_site`. `POST api/calisanlar` kullanıcı adını kırpar ve küçük harfe çevirir, şifreyi BCrypt ile saklar.

- [ ] **Step 4: Testlerin geçtiğini gör**

Run: `dotnet test SiteApi.Tests`
Expected: PASS.

- [ ] **Step 5: Elle dene (yerel MongoDB ile)**

Run: `docker run -d --rm --name vulu-mongo -p 27017:27017 mongo:8` (Docker yoksa yerel `mongod`; ikisi de yoksa bu adımı durup bildir). Sonra `dotnet run --project SiteApi --launch-profile http &` ve:
- `curl -s localhost:5060/api/saglik` → `hazır`
- 5 kez `curl -s -X POST localhost:5060/api/kimlik/giris -H 'Content-Type: application/json' -d '{"kullaniciAdi":"vulu","sifre":"yanlis"}'` → `Kullanıcı adı ya da şifre yanlış.`; 6. deneme → `Çok fazla yanlış deneme yapıldı. 5 dakika sonra tekrar deneyin.` (API'yi yeniden başlatıp devam et.)
- Doğru şifreyle giriş → JSON içinde `token` ve `calisan.kullaniciAdi` = `vulu`; `sifreHash` alanı YOK.
- `curl -s -o /dev/null -w '%{http_code}' localhost:5060/api/calisanlar` → `401`; token ile → `vulu` içeren dizi.
- `ayse` eklenir → 200; tekrar → 400 `Bu kullanıcı adı zaten var.`; kendi id'siyle `PUT .../aktif {"aktifMi":false}` → 400 `Kendi hesabınızı pasif yapamazsınız.`

- [ ] **Step 6: Commit**

```bash
git add SiteApi SiteApi.Tests
git commit -m "SiteApi: veritabanı, çalışan girişi ve çalışan yönetimi"
```

---

### Task 3: Talep uç noktaları, CORS ve ziyaretçi IP'si

**Files:**
- Create: `SiteApi/Controllers/TaleplerController.cs`
- Modify: `SiteApi/Program.cs`

**Interfaces:**
- Consumes: `TalepDogrulama`, `IpSiniri`, `Veritabani.Talepler`, `Oturumlar.CalisaniBul`.
- Produces:
  - `POST api/talepler` (herkese açık, `TalepIstegi`): sıra tuzak → doğrulama → IP sınırı → kaydet. Tuzak doluysa kaydetmeden `200 {}`; doğrulama hatası 400 + metin; sınır aşılırsa 429 + `Kısa sürede çok fazla talep gönderildi. Bir süre sonra tekrar deneyin ya da WhatsApp'tan yazın.`; başarı `200 { "id": "..." }`.
  - `GET api/talepler` → `Tarih`'e göre yeniden eskiye `Talep[]`.
  - `PUT api/talepler/{id}/durum` (`DurumIstegi`) → güncel `Talep`. Geçersizse 400 `Geçersiz durum.`; yoksa 404 `Talep bulunamadı.`; durum aynıysa geçmişe yazmadan döner; değiştiyse geçmişe `Durum: <eski> → <yeni>` satırı (`KullaniciAdi` = giriş yapan).
  - `POST api/talepler/{id}/notlar` (`NotIstegi`) → güncel `Talep`. Kırpılmış metin boşsa 400 `Not boş olamaz.`; 1000 karakteri aşarsa 400 `Not en fazla 1000 karakter olabilir.`; geçmişe `Not: <metin>`.
  - `DELETE api/talepler/{id}` → 200; yoksa 404 `Talep bulunamadı.`
  - CORS: `Site:Adres` (virgülle ayrılmış) dışındaki kaynaklara izin yok; `Content-Type` ve `Authorization` başlıkları ile GET, POST, PUT, DELETE serbest.
  - IP: `HttpContext.Connection.RemoteIpAddress`. Render'ın vekilinin arkasında doğru IP için Dockerfile `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` verir (Task 10).

- [ ] **Step 1: Controller'ı ve CORS'u yaz**

Geçmiş satırı eklemek `Builders<Talep>.Update.Push` ile; satır hiçbir uçtan değiştirilmez ya da silinmez.

- [ ] **Step 2: Derle ve birim testlerini çalıştır**

Run: `dotnet build SiteApi && dotnet test SiteApi.Tests`
Expected: hata yok, PASS.

- [ ] **Step 3: Elle dene**

SiteApi'yi yeniden başlat (IP sayacı sıfırlansın). `T` = giriş token'ı.
- Geçerli talep `{"adSoyad":"Kemal Arı","isletme":"Arı GSM","telefon":"0532 000 00 01","sehir":"Bolu","teknisyenSayisi":"1","not":"Fiyat","kvkkOnay":true}` → 200 ve `id`.
- Aynısı `"website":"x"` ile → 200; ama `GET api/talepler` listesinde ikinci kayıt YOK.
- `kvkkOnay:false` → 400 `KVKK aydınlatma metnini onaylamanız gerekiyor.`
- Geçerli talep 4 kez daha → 200; bir kez daha → 429 ve sınır metni.
- Token'sız `GET api/talepler` → 401; `T` ile → en yenisi başta.
- `PUT .../durum {"durum":"Arandı"}` → `durum` = `Arandı`, `gecmis[0].aciklama` = `Durum: Yeni → Arandı`, `gecmis[0].kullaniciAdi` = `vulu`. `{"durum":"Bilinmeyen"}` → 400 `Geçersiz durum.`
- `POST .../notlar {"metin":"  "}` → 400 `Not boş olamaz.`; `{"metin":"Yarın aranacak"}` → geçmişte `Not: Yarın aranacak`.
- `DELETE` → 200; listede yok.
- `curl -si -X OPTIONS localhost:5060/api/talepler -H 'Origin: http://localhost:5500' -H 'Access-Control-Request-Method: POST'` → `Access-Control-Allow-Origin: http://localhost:5500`; `Origin: http://kotu.example` ile bu başlık yok.

- [ ] **Step 4: Commit**

```bash
git add SiteApi
git commit -m "SiteApi: demo talepleri, durum, not ve CORS"
```

---

### Task 4: Site temeli: stiller, fontlar, ortak yardımcılar, KVKK sayfası

**Files:**
- Create: `Site/css/site.css`, `Site/fontlar/` (4 woff2 + `OFL-Inter.txt`, `OFL-SpaceGrotesk.txt`), `Site/js/ayarlar.js`, `Site/js/yardimci.js`, `Site/kvkk.html`, `Site/robots.txt`, `Site/favicon.ico`
- Test: `Site.Tests/yardimci.test.js`

**Interfaces:**
- Produces:
  - `site.css`: Global Constraints'teki renkler CSS değişkeni olarak (`--arka`, `--yuzey`, `--kutu`, `--cizgi`, `--yazi`, `--soluk`, `--soluk-2`, `--vurgu`, `--vurgu-acik`, `--mavi`, `--yesil`, `--kirmizi`); `@font-face` (`font-display: swap`, fontsource'un `unicode-range` değerleri); ortak sınıflar: `.kap` (en fazla 1200 px, yan boşluk 24 px), `.dugme`, `.dugme-ana`, `.dugme-cizgili`, `.bolum`, `.bolum-koyu`, `.kart`, `.ust-baslik` (bölüm etiketi), `.alan` (form alanı), `.ust-cubuk`, `.alt-bilgi`; `:focus-visible` çerçevesi `2px solid var(--vurgu)`; `prefers-reduced-motion` kuralı.
  - `ayarlar.js`: `var VULU_AYARLAR = { apiAdresi }`. Sayfa `localhost` ya da `127.0.0.1`'den açıldıysa `http://localhost:5060`, değilse `https://vulu-site-api.onrender.com` (Render adresi farklı çıkarsa Task 10'da güncellenir).
  - `yardimci.js`: `kacis(metin) → string`, `para(tutar) → string`, `tarihSaat(tarih: Date | ISO dizgisi) → string`, `rakamlar(metin) → string`, `whatsappNumarasi(telefon) → string`, `trKucuk(metin) → string` (`toLocaleLowerCase("tr")`).

- [ ] **Step 1: Failing testleri yaz**

```js
// Site.Tests/yardimci.test.js
const test = require("node:test"); const assert = require("node:assert");
const y = require("../Site/js/yardimci.js");
test("kacis", () => assert.strictEqual(y.kacis(`<b>"Ali" & 'Veli'</b>`),
  "&lt;b&gt;&quot;Ali&quot; &amp; &#39;Veli&#39;&lt;/b&gt;"));
test("para", () => { assert.strictEqual(y.para(3750), "3.750,00 ₺"); assert.strictEqual(y.para(0), "0,00 ₺");
  assert.strictEqual(y.para(1234567.5), "1.234.567,50 ₺"); });
test("tarihSaat", () => { const t = new Date(2026, 11, 24, 9, 5);
  assert.strictEqual(y.tarihSaat(t), "24.12.2026 09:05"); assert.strictEqual(y.tarihSaat(t.toISOString()), "24.12.2026 09:05"); });
test("rakamlar", () => assert.strictEqual(y.rakamlar("+90 (555) 201-11-01"), "905552011101"));
test("whatsappNumarasi", () => { for (const t of ["0532 000 00 01", "+90 532 000 00 01", "5320000001", "05320000001"])
  assert.strictEqual(y.whatsappNumarasi(t), "905320000001"); });
test("trKucuk", () => assert.strictEqual(y.trKucuk("İPHONE ŞAHİN"), "iphone şahin"));
```

`whatsappNumarasi`: rakamlar `90` ile başlayıp 12 haneyse olduğu gibi; `0` ile başlayıp 11 haneyse başına `9`; 10 haneyse başına `90`; değilse rakamların kendisi (masaüstündeki `WhatsAppNumarasi` ile aynı mantık, 10 hane kuralı eklenmiş).

- [ ] **Step 2: Testlerin başarısız olduğunu gör**

Run: `node --test "Site.Tests/*.test.js"`
Expected: FAIL, `Cannot find module '../Site/js/yardimci.js'`.

- [ ] **Step 3: `yardimci.js`'i yaz**

- [ ] **Step 4: Testlerin geçtiğini gör**

Run: `node --test "Site.Tests/*.test.js"`
Expected: PASS.

- [ ] **Step 5: Fontları, stilleri ve sabit dosyaları ekle**

Fontlar (geçici klasörde): `npm pack @fontsource-variable/inter @fontsource-variable/space-grotesk`, arşivlerden `files/inter-latin-wght-normal.woff2`, `inter-latin-ext-wght-normal.woff2`, `space-grotesk-latin-wght-normal.woff2`, `space-grotesk-latin-ext-wght-normal.woff2` ve lisans dosyaları `Site/fontlar/`'a kopyalanır; `unicode-range` değerleri paketlerin `index.css`'inden alınır. `favicon.ico` = `Masaustu/logo.ico`'nun kopyası. `robots.txt`: `User-agent: *` ve `Disallow: /yonetim.html`. `kvkk.html`: `Main.dc.html`'deki üst çubuk (logo, menü, WhatsApp düğmesi) ve alt bilgi (telefon, e-posta, adres, KVKK) işaretlemesiyle; menü bağlantıları `index.html#...`; `<h1>KVKK Aydınlatma Metni</h1>`, gövdede `[KVKK_METNİ]`. Task 5 ve Task 7 aynı üst çubuk ve alt bilgi işaretlemesini kopyalar.

- [ ] **Step 6: Gözle kontrol**

Run: `python3 -m http.server 5500 --directory Site` ve Playwright ile `http://localhost:5500/kvkk.html` ekran görüntüsü (1440 ve 390 genişlik).
Expected: koyu zemin, Space Grotesk başlık, Türkçe harfler (İ, ş, ğ, ı) yedek fonta düşmeden çizilmiş; ağ kaydında `fonts.googleapis.com` isteği yok.

- [ ] **Step 7: Commit**

```bash
git add Site Site.Tests
git commit -m "Site: stiller, fontlar, ortak yardımcılar ve KVKK sayfası"
```

---

### Task 5: Ana sayfa ve demo talep formu

**Files:**
- Create: `Site/index.html`, `Site/js/site.js`, `Site.Tests/site.test.js`, `Site.Tests/tarayici/sunucu.js`, `Site.Tests/tarayici/anasayfa.test.js`

**Interfaces:**
- Consumes: `site.css` sınıfları, `VULU_AYARLAR.apiAdresi`, `kacis`.
- Produces:
  - `sunucuyuUyandir(apiAdresi, fetchFn) → void`: `GET <api>/api/saglik`, hata yutulur.
  - `talepGonder(apiAdresi, veri, fetchFn, zamanAsimiMs = 90000) → Promise<{ tamam: boolean, mesaj: string }>`: `POST <api>/api/talepler`, JSON. 200 → `{ tamam: true, mesaj: "Talebiniz alındı. En kısa sürede sizi arayacağız." }`; 400/429 → sunucunun metni; ağ hatası ya da zaman aşımı (`AbortController`) → `"Talebiniz şu an gönderilemedi. Lütfen WhatsApp'tan ya da telefonla ulaşın."`
  - `tekSeferlik(fn) → fn`: önceki çağrının Promise'i bitmeden gelen çağrılar `fn`'i çalıştırmaz, bekleyen Promise'i döner.
  - `formuBagla(form, apiAdresi) → void` (yalnız tarayıcı).
  - `Site.Tests/tarayici/sunucu.js`: `siteSunucusuAc(port) → Promise<{ adres: string, kapat: () => Promise<void> }>`: `node:http` ile `Site/` klasörünü sunar (Task 7–9 da kullanır).

- [ ] **Step 1: Failing birim testlerini yaz (`Site.Tests/site.test.js`)**

Sahte `fetch`, `(url, secenekler) => Promise<{ ok, status, text() }>` biçimindedir.
- `talepGonder` 200: sonuç `{ tamam: true, mesaj: "Talebiniz alındı. En kısa sürede sizi arayacağız." }`; sahte fetch `http://x/api/talepler`, `method: "POST"`, `Content-Type: application/json` ve `JSON.parse(body).telefon === "0532 000 00 01"` aldı.
- 400, gövde `KVKK aydınlatma metnini onaylamanız gerekiyor.` → `{ tamam: false, mesaj: "KVKK aydınlatma metnini onaylamanız gerekiyor." }`.
- 429, sınır metni → `mesaj` aynı metin.
- fetch reddeder → `mesaj` = gönderilemedi metni.
- fetch hiç bitmez ama `signal` iptal edilince reddeder; `zamanAsimiMs = 20` → gönderilemedi metni.
- `tekSeferlik`: bekleyen bir çağrı varken ikinci çağrı `fn`'i ikinci kez çalıştırmaz (sayaç 1); ilki bitince yeni çağrı çalışır (sayaç 2).
- `sunucuyuUyandir` reddeden fetch ile hata fırlatmaz ve yakalanmamış Promise reddi bırakmaz (`process.on("unhandledRejection")` ile kontrol).

- [ ] **Step 2: Testlerin başarısız olduğunu gör**

Run: `node --test "Site.Tests/*.test.js"`
Expected: `site.test.js` FAIL (modül yok); `yardimci.test.js` PASS.

- [ ] **Step 3: `site.js`'i yaz**

`formuBagla`: gönderimde önce tarayıcıda telefon ve KVKK kontrolü (Task 1 ile aynı metinler); butonu kilitleyip yazısını `Gönderiliyor...` yapar; sonucu `role="status"` alana yazar; başarıda formu temizler; gönderilemedi durumunda mesajın altına WhatsApp bağlantısı ve telefon numarası konur. Sayfa yüklenince `sunucuyuUyandir` ve `formuBagla` çağrılır.

- [ ] **Step 4: Testlerin geçtiğini gör**

Run: `node --test "Site.Tests/*.test.js"`
Expected: PASS.

- [ ] **Step 5: `index.html`'i yaz**

`docs/superpowers/taslaklar/web-sitesi/Main.dc.html`'deki bölümler, metinler ve görünüm birebir; satır içi stiller tekrar ediyorsa `site.css` sınıflarına taşınır. Taslaktan farklar:
- `<html lang="tr">`, `<title>vulu İYS · Teknik servisler için yönetim programı</title>`, `<meta name="description">` ve `og:title` / `og:description` (giriş paragrafı), `favicon.ico`. Paylaşım görseli yok.
- WhatsApp bağlantıları `https://wa.me/[WHATSAPP_NUMARASI]?text=Merhaba%2C%20vulu%20%C4%B0YS%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum.`
- "Canlı demoyu dene" ve "Demoyu başlat" → `demo.html`. Demo bölümündeki "Masaüstü programı" / "Teknisyen telefonu" düğmeleri bağlantı olur: `demo.html#masaustu`, `demo.html#telefon`.
- KVKK bağlantıları → `kvkk.html`.
- Form `id="talep-formu"`; alan adları `adSoyad`, `isletme`, `telefon`, `sehir`, `teknisyenSayisi` (seçenekler `1`, `2–3`, `4 ve üzeri`), `not`, `kvkkOnay`; tuzak alan `website` görünmez kutuda (`aria-hidden="true"`, `tabindex="-1"`, `autocomplete="off"`); altında `role="status"` sonuç alanı.
- Scriptler en altta: `js/ayarlar.js`, `js/yardimci.js`, `js/site.js`.

- [ ] **Step 6: Tarayıcı testini yaz (`Site.Tests/tarayici/anasayfa.test.js`)**

`siteSunucusuAc(5500)`; `page.route("http://localhost:5060/api/**", ...)` ile sahte SiteApi (saglik 200, talepler 200 `{}`):
- Sayfa açılınca `/api/saglik` isteği gider.
- KVKK işaretlenmeden gönder → sonuç alanı `KVKK aydınlatma metnini onaylamanız gerekiyor.`; hiç `POST` yok.
- Doldurup gönder → sonuç alanı `Talebiniz alındı. En kısa sürede sizi arayacağız.`; `POST` gövdesinde `kvkkOnay: true`, `website: ""`.
- Sahte `POST` 2 sn gecikmeli; butona hızlıca iki kez tıklanınca tek `POST` gider ve buton yazısı `Gönderiliyor...`.
- Sahte `POST` ağ hatası verince sonuç alanında gönderilemedi metni ve `wa.me` bağlantısı.
- Sayfada `yonetim.html`'e giden bağlantı yok.
- 390×844 görünümde `document.documentElement.scrollWidth <= 390`.

- [ ] **Step 7: Tarayıcı testini çalıştır**

Run: `node --test "Site.Tests/tarayici/*.test.js"`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add Site Site.Tests
git commit -m "Site: ana sayfa ve demo talep formu"
```

---

### Task 6: Demo verisi ve kuralları

**Files:**
- Create: `Site/js/demo/kurallar.js`, `Site/js/demo/veri.js`
- Test: `Site.Tests/kurallar.test.js`, `Site.Tests/veri.test.js`

**Interfaces:**
- Consumes: `yardimci.js` (`para`, `rakamlar`, `trKucuk`).
- Produces: demo durumu (tek nesne, fonksiyonlar onu yerinde değiştirir):

```js
durum = {
  isletmeAdi: "Düzce Bilişim", yil: 2026 /* bugun'ün yılı */, sonNo: 20,
  personel:   [{ kullaniciAdi, adSoyad, rol /* "Yönetici" | "Teknisyen" */, stokYetkisi, aktifMi }],
  parcalar:   [{ id, kod, ad, birimFiyat, stokAdedi, kritikSeviye }],
  musteriler: [{ id, adSoyad, telefon, email, adres }],
  kayitlar:   [{ id, no, musteriId, musteriAdi, musteriTelefon, teknisyenKullaniciAdi, teknisyenAdi, cihaz, seriNo, sorun,
                 aksesuarlar, yapilanIslem, durum, iscilikUcreti, odendiMi, imza /* data URL | null */, acilisTarihi /* Date */,
                 parcalar: [{ id, parcaId, ad, adet, birimFiyat }],
                 gecmis:   [{ tarih /* Date */, kullaniciAdi, aciklama, fotograflar /* string[] */ }] }]
}
```

Servis durumları programdakiyle aynı: `Beklemede`, `Devam ediyor`, `Tamamlandı`, `Teslim edildi`, `İptal edildi` (`SERVIS_DURUMLARI` dizisi). `kim` giriş yapan kullanıcı adıdır, `zaman` bir `Date`. Hata dönen fonksiyonlar hiçbir şeyi değiştirmez.

| Fonksiyon | Döner | Kural ve tam metinler |
|---|---|---|
| `toplamTutar(kayit)` | number | işçilik + Σ adet × birimFiyat |
| `ozet(durum, bugun)` | `{ acikIs, teslimBekleyen, bugunAcilan, kritikStok, odenmemisTutar }` | `Api/Controllers/RaporlarController.cs` `Ozet` ile aynı |
| `kayitAra(durum, metin, durumFiltresi)` | kayit[] | metin no, müşteri adı, cihaz (`trKucuk` ile içerir) ya da telefon (rakamlarla içerir); filtre `"Tümü"` ya da bir durum; açılışa göre yeniden eskiye |
| `kayitBulNo(durum, no)` | kayit \| null | |
| `musteriAra(durum, metin)` | musteri[] | ad (`trKucuk` ile içerir) ya da telefon (rakamlarla içerir); ada göre sıralı (`localeCompare(…, "tr")`) |
| `musteriEkle(durum, { adSoyad, telefon, email, adres })` | `{ hata, musteri }` | ad boşsa `Ad soyad boş olamaz.`; alanlar kırpılır |
| `kayitAc(durum, { musteriId, teknisyenKullaniciAdi, cihaz, seriNo, sorun, aksesuarlar }, kim, zaman)` | `{ hata, kayit }` | sırayla `Müşteri bulunamadı.`, `Cihaz bilgisi boş olamaz.`, `Sorun boş olamaz.`, `Teknisyen bulunamadı.`, `Pasif personele iş atanamaz.` (teknisyen boş olabilir); no = `"SK-" + durum.yil + "-" + 5 haneli (sonNo + 1)`; durum `Beklemede`; geçmiş `Kayıt açıldı.` |
| `parcaEkle(durum, kayitId, parcaId, adet, kim, zaman)` | string \| null | `Adet en az 1 olmalı.`; teslim/iptal kayda `Teslim edilmiş ya da iptal edilmiş kayda parça eklenemez.`; `Stokta yeterli <ad> yok.`; geçmiş `Parça eklendi: <ad> (<adet> adet)` |
| `parcaCikar(durum, kayitId, satirId, kim, zaman)` | string \| null | `Parça satırı bulunamadı.`; stok geri döner; geçmiş `Parça çıkarıldı: <ad> (<adet> adet)` |
| `durumDegistir(durum, kayitId, yeniDurum, kim, zaman)` | string \| null | `Geçersiz durum.`; aynıysa değişiklik yok; geçmiş `Durum: <eski> → <yeni>` |
| `teslimEt(durum, kayitId, { yapilanIslem, iscilikUcreti, odendiMi, imza }, kim, zaman)` | string \| null | `Bu kayıt zaten teslim edildi.`, `Cihaza yapılan işlemi yazın; teslim formunda yer alır.`, `Ücret eksi olamaz.` (metinler `Mobil/.../TeslimActivity.java` ve `Dogrula`'dan); `imza` null olabilir (masaüstü); geçmiş `Durum: <eski> → Teslim edildi` |
| `raporEkle(durum, kayitId, { aciklama, yeniDurum, fotograflar }, kim, zaman)` | string \| null | açıklama ve fotoğraf ikisi de yoksa `Açıklama yazın ya da fotoğraf seçin.`; tek geçmiş satırı: açıklama, durum değiştiyse sonuna ` Durum: <eski> → <yeni>`, `fotograflar` dolu |
| `notEkle(durum, kayitId, metin, kim, zaman)` | string \| null | `Not boş olamaz.`; geçmiş = metin |
| `whatsappMesaji(kayit)` | string | `Masaustu/ServisKaydiFormu.cs` `MusteriMesaji` ile birebir, tutar `para()` ile |
| `rapor(durum, baslangic, bitis)` | `{ acilanIs, tamamlananIs, iptalEdilenIs, toplamTutar, tahsilEdilen, teknisyenler: [{ teknisyenAdi, isSayisi, tutar }], enCokKullanilanParcalar: [{ parcaAdi, adet }] }` | `RaporlarController.Rapor` ile aynı (bitiş hariç, iptal tutara girmez, boş teknisyen `(Atanmamış)`, parçalar en çok 10) |
| `demoVerisiniOlustur(bugun)` (veri.js) | durum | her çağrıda yepyeni nesne |

`veri.js`, verileri `git show 7c1a4b8^:OrnekVeri/Program.cs` dosyasındaki Düzce Bilişim verilerinden kurar: OrnekVeri'nin girdiği yönetici hesabı `admin` (rol `Yönetici`, ad "Yönetici") ve 4 personel (emre, selin (stok yetkili), burak, oguz), 12 parça, 15 müşteri, 20 kayıt. `yil = bugun.getFullYear()`. Kayıtlar OrnekVeri'nin yaptığı gibi **kurallar.js fonksiyonlarıyla** adım adım kurulur (`kayitAc` → `parcaEkle` → durum adımları → `teslimEt` / `durumDegistir` → `notEkle`). Böylece stok, numaralar ve geçmiş kendiliğinden tutarlı olur. İşlemi kayda atanan teknisyen yapar, atanmamış kaydı `admin` yapar. En son oguz pasif yapılır. Kayıtlar listedeki sırayla 28 gün öncesinden bugüne yayılır; son iki kayıt bugün açılır; hiçbir tarih `bugun`'den sonra olamaz.

- [ ] **Step 1: Failing testleri yaz (`Site.Tests/kurallar.test.js`)**

Testler küçük, elle kurulmuş bir `ornekDurum()` kullanır (`yil: 2026`): 2 müşteri (`Ahmet Şahin` `0555 201 11 01`, `Mehmet Öztürk` `0555 201 11 03`), 2 parça (`iPhone 11 Ekran (Orijinal)` 3250 ₺ stok 6 kritik 2; `Laptop HDMI Portu` 150 ₺ stok 1 kritik 3), personel emre (aktif) ve oguz (pasif), `sonNo: 2`, kayıtlar `SK-2026-00001` (iPhone 11, Ahmet, Beklemede, bugün) ve `SK-2026-00002` (Samsung Galaxy A54, Mehmet, Tamamlandı, işçilik 350, parça yok, 2 gün önce). Her senaryo yukarıdaki tablodaki her hata metnini ve başarı yolunu tam değerle sınar. Bunlara ek olarak:
- `toplamTutar({ iscilikUcreti: 500, parcalar: [{ adet: 1, birimFiyat: 3250 }] }) === 3750`
- `ozet`: Beklemede(bugün), Devam ediyor, Tamamlandı, Teslim edildi ödenmemiş toplam 1850, Teslim edildi ödenmiş ve stok 2/kritik 2 + stok 5/kritik 2 içeren bir durumda `{ acikIs: 2, teslimBekleyen: 1, bugunAcilan: 1, kritikStok: 1, odenmemisTutar: 1850 }`
- `kayitAra`: `"İPHONE"` ve `"ıphone"` → SK-2026-00001; `"ŞAHİN"` → SK-2026-00001; `"5552011103"` → SK-2026-00002; `"SK-2026-00002"` → o kayıt; filtre `"Tamamlandı"` → yalnız 00002; boş metin + `"Tümü"` → `[00001, 00002]` (yeniden eskiye).
- `musteriAra(d, "ŞAHİN")` → [Ahmet Şahin]; `"5552011103"` → [Mehmet Öztürk]; `""` → ikisi, ada göre.
- `kayitAc` başarı: no `SK-2026-00003`, `musteriAdi` kopyalanır, teknisyen yoksa `teknisyenAdi === ""`, `geçmiş[0].aciklama === "Kayıt açıldı."`, `sonNo === 3`.
- `parcaEkle(…, "Laptop HDMI Portu" id, 2, …)` → `"Stokta yeterli Laptop HDMI Portu yok."` ve stok hâlâ 1.
- `raporEkle({ aciklama: "Ekran söküldü.", yeniDurum: "Devam ediyor", fotograflar: ["img/ornek-ekran.svg"] })` → son satır `aciklama === "Ekran söküldü. Durum: Beklemede → Devam ediyor"`, `fotograflar` dolu, kayıt durumu `Devam ediyor`.
- `whatsappMesaji(00002)` → `"Merhaba Mehmet Öztürk, SK-2026-00002 numaralı kayıttaki Samsung Galaxy A54 cihazınız hazır. Toplam tutar: 350,00 ₺. Cihazınızı teslim alabilirsiniz."`; Beklemede, Devam ediyor, Teslim edildi ve İptal edildi metinleri de birebir sınanır.
- `rapor`: biri iptal, biri ödenmiş teslim, biri atanmamış kayıt içeren durumda bütün alanlar tam değerle; bitiş günündeki kayıt sayılmaz.

- [ ] **Step 2: `Site.Tests/veri.test.js`'i yaz**

`const d = demoVerisiniOlustur(new Date(2026, 11, 24, 12, 0));`
- Aktif personel 4 (admin, emre, selin, burak); oguz `aktifMi === false`. 12 parça, 15 müşteri, 20 kayıt, `sonNo === 20`; numaralar `SK-2026-00001`…`SK-2026-00020`, hepsi farklı.
- Her parça satırının `parcaId`'si parçalarda var; her `stokAdedi >= 0`.
- 24.12.2026'da açılan tam 2 kayıt var; en eski açılış 26.11.2026'dan önce değil; geçmişteki hiçbir tarih `bugun`'den sonra değil.
- Her kaydın ilk geçmiş satırı `Kayıt açıldı.`; her teslim edilmiş kaydın geçmişinde `Durum: Tamamlandı → Teslim edildi` var.
- `ozet(d, bugun).bugunAcilan === 2`.
- İki çağrı bağımsızdır: birinde `parcaEkle` yapmak diğerinin stoğunu değiştirmez.

- [ ] **Step 3: Testlerin başarısız olduğunu gör**

Run: `node --test "Site.Tests/*.test.js"`
Expected: `kurallar.test.js` ve `veri.test.js` FAIL (modül yok).

- [ ] **Step 4: `kurallar.js` ve `veri.js`'i yaz**

Id'ler `"k" + sayi` gibi basit artan dizgiler olabilir.

- [ ] **Step 5: Testlerin geçtiğini gör**

Run: `node --test "Site.Tests/*.test.js"`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add Site/js/demo Site.Tests
git commit -m "Demo: örnek veriler ve program kuralları"
```

---

### Task 7: Demo sayfası ve masaüstü programı görünümü

**Files:**
- Create: `Site/demo.html`, `Site/css/demo.css`, `Site/js/demo/demo.js`, `Site/js/demo/masaustu.js`
- Test: `Site.Tests/tarayici/demo-masaustu.test.js`

**Interfaces:**
- Consumes: Task 6'daki bütün fonksiyonlar; `kacis`, `para`, `tarihSaat`; `siteSunucusuAc`.
- Produces:
  - `demo.js`: global `demoDurumu`, `gorunum` (`"masaustu"` | `"telefon"`, başlangıçta `location.hash`'ten, yoksa masaüstü), `demoyuBaslat()` (yeni veri, ekran durumları sıfır, `ciz()`), `ciz()` (seçili görünümü `#demo-alani`'na çizer, geçiş düğmelerinin `aria-pressed`'ini günceller). "Baştan başlat" → `demoyuBaslat()`.
  - `masaustu.js`: `masaustuEkrani = { sayfa, seciliKayitId, arama, filtre, pencere, bilgi }`, başlangıç `sayfa: "kayitlar"`, seçili kayıt = en yeni açık kayıt; `masaustuCiz(kok)`; `masaustuSifirla()`. Masaüstünde giriş yapan `admin` (Yönetici).

- [ ] **Step 1: Failing tarayıcı testini yaz**

`siteSunucusuAc(0)` ile `demo.html` açılır:
- `Servis kayıtları` başlığı görünür; tablo 20 satır; "Tümü · 20" süzgeci basılı.
- "Tamamlandı" süzgeci → satır sayısı süzgeçteki sayıya eşit, hepsi `Tamamlandı`.
- Aramaya `şahin` → yalnız Ahmet Şahin satırları.
- Tamamlandı bir kayıt seçilir → "Teslim et" → yapılan işlem yazılır → Kaydet → durum `Teslim edildi`, geçmişte `Durum: Tamamlandı → Teslim edildi`.
- Devam eden bir kayda "Parça ekle" ile 1 adet `Samsung Şarj Soketi (Type-C)` → "Stok" sayfasında o parçanın stoğu 1 azalmış.
- "Yeni kayıt": ilk müşteri, cihaz `<img src=x onerror="window.xss=1">`, sorun `Test` → tabloda `SK-<bu yıl>-00021`; cihaz hücresinde metin olduğu gibi görünür ve `window.xss` tanımsız.
- "WhatsApp ile bildir" → pencerede `whatsappMesaji` metni ve "Gerçek programda bu mesaj WhatsApp'ta hazır açılır." Hiçbir yeni sekme açılmaz.
- "Baştan başlat" → yine 20 satır, eklenen kayıt yok.
- Menüden Özet, Müşteriler, Stok (kritik satırlarda `Kritik` etiketi), Raporlar ("Bu ay", "Son 30 gün", "Bu yıl"), Personel (oguz yok) açılır ve her birinin başlığı görünür.
- Müşteriler'de `öztürk` araması yalnız Mehmet Öztürk'ü bırakır; "Yeni müşteri" ile eklenen müşteri listede ve yeni kayıt penceresinin müşteri seçiminde görünür.
- Teslim edilmiş bir kayıtta "Teslim formu" önizlemesi yapılan işlemi ve toplam tutarı gösterir.
- Üst çubukta `wa.me` bağlantısı ve `index.html#form`'a giden "Demo talep et" var.
- 390×844'te `document.documentElement.scrollWidth <= 390`.

- [ ] **Step 2: Testin başarısız olduğunu gör**

Run: `node --test "Site.Tests/tarayici/demo-masaustu.test.js"`
Expected: FAIL (`demo.html` yok).

- [ ] **Step 3: `demo.html`, `demo.css`, `demo.js`, `masaustu.js`'i yaz**

Görünüm: `docs/superpowers/taslaklar/web-sitesi/Demo.dc.html`. Scriptler: `ayarlar.js` yok, `yardimci.js`, `demo/kurallar.js`, `demo/veri.js`, `demo/masaustu.js`, `demo/telefon.js` (Task 8'e kadar boş `telefonCiz` yeter), `demo/demo.js`. Çizim kalıbı:
- Her eylemden sonra `ciz()` bütün görünümü şablon dizgilerden yeniden çizer. Ziyaretçinin yazdığı her değer `kacis()`'ten geçer.
- Tıklamalar kök öğede tek dinleyiciyle `data-eylem` / `data-id` üzerinden yakalanır.
- Yeniden çizimden sonra odak, aynı `data-odak` değerli öğeye imleç konumuyla geri verilir (arama kutusu yazarken odağı kaybetmez).
- Pencereler (yeni kayıt, yeni müşteri, parça ekle, durum, not, teslim, WhatsApp önizleme, kabul formu önizleme) şunlardır: `role="dialog"`, `aria-modal="true"`, başlığa `aria-labelledby`, açılınca ilk alana odak, Esc ile kapanma. Kural hatası pencerede `role="alert"` ile görünür.
- Kabul formu önizlemesinde işletme adı, kayıt no, tarih, müşteri, cihaz, seri no, yanında gelenler, şikâyet ve "QR" yazılı bir kare bulunur. Teslim formu önizlemesi (yalnız teslim edilmiş kayıtta) bunlara ek olarak yapılan işlem, parçalar, işçilik, toplam ve varsa imza resmini gösterir.
- Sayfanın üst çubuğu ana sayfanınkidir (WhatsApp düğmesi dahil), menüde ek olarak "Demo talep et" → `index.html#form`; altında Masaüstü programı / Teknisyen telefonu geçişi ve "Baştan başlat".

- [ ] **Step 4: Testin geçtiğini gör**

Run: `node --test "Site.Tests/tarayici/demo-masaustu.test.js" && node --test "Site.Tests/*.test.js"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add Site Site.Tests
git commit -m "Demo: masaüstü programı görünümü"
```

---

### Task 8: Demo, teknisyen telefonu görünümü

**Files:**
- Create: `Site/js/demo/telefon.js`, `Site/js/demo/imza.js`, `Site/img/ornek-ekran.svg`, `Site/img/ornek-kasa.svg`, `Site/img/ornek-etiket.svg`
- Modify: `Site/css/demo.css`, `Site/demo.html` (script `demo/imza.js`)
- Test: `Site.Tests/tarayici/demo-telefon.test.js`

**Interfaces:**
- Consumes: Task 6 fonksiyonları, `demoDurumu`, `ciz()`.
- Produces:
  - `telefonEkrani = { ekran /* "ana" | "detay" | "yeniKayit" | "rapor" | "parca" | "teslim" */, seciliKayitId, arama, bilgi }`; `telefonCiz(kok)`, `telefonSifirla()`. Telefonda giriş yapan `emre`.
  - `imzaAlaniKur(canvas) → { bosMu(): boolean, temizle(): void, veri(): string }`: Pointer Events ile parmak ya da fareyle çizim; `veri()` = `canvas.toDataURL("image/png")`.

- [ ] **Step 1: Failing tarayıcı testini yaz**

- `demo.html#telefon` açılınca `Merhaba Emre`; açık kayıtlar listesinde Teslim edildi ve İptal edildi yok.
- "QR OKUT" → en yeni açık kaydın detayı ve `Kabul formundaki QR okutuldu: SK-...` bilgisi.
- "Rapor ekle": açıklama `Ekran söküldü.`, durum `Devam ediyor`, ilk örnek fotoğraf → kaydedince detay geçmişinde metin ve küçük resim (`alt` metinli `<img>`).
- Ana ekranda arama `şahin` → yalnız Ahmet Şahin'in açık kayıtları.
- "Parça ekle": `Arctic MX-4 Termal Macun` 1 adet → detayda parça satırı; masaüstünde Stok'ta stoğu 1 azalmış. Stoktan fazla adet → `Stokta yeterli Arctic MX-4 Termal Macun yok.`
- "Teslim et": yapılan işlem yazmadan gönder → `Cihaza yapılan işlemi yazın; teslim formunda yer alır.`; yazıp imza çizmeden gönder → `Müşteri teslim aldığını imzayla onaylamalı.`; tuvalde fareyle çizgi çizip gönder → ana ekrana dönülür ve kayıt açık kayıtlarda yok.
- "Masaüstü programı"na geçince aynı kayıt `Teslim edildi`; detayında `alt="Müşteri imzası"` olan imza resmi.
- "Yeni kayıt": telefonla müşteri arama `5552011101` → Ahmet Şahin bulunur; bulunamayan numarada ad soyad ve telefonla yeni müşteri açılır; kayıt açılınca detayı gösterilir.
- 390×844'te telefon çerçevesi ekrana sığar, sayfa yatay kaymaz.

- [ ] **Step 2: Testin başarısız olduğunu gör**

Run: `node --test "Site.Tests/tarayici/demo-telefon.test.js"`
Expected: FAIL.

- [ ] **Step 3: `telefon.js`, `imza.js` ve SVG'leri yaz**

Ekranlar Task 7'nin çizim kalıbını kullanır; görünüm `Demo.dc.html`'deki telefon. Teslim düğmesi telefondaki sırayla denetler: önce yapılan işlem ve ücret (metinler `teslimEt` ile aynı), sonra imza (`imzaAlani.bosMu()`); hepsi tamamsa `teslimEt` çağrılır. Ara, WhatsApp ve Form düğmeleri yalnızca bilgi gösterir (Demo.dc.html'deki metinler). SVG'ler basit, tek renkli cihaz çizimleridir (telefon ekranı, laptop kasası, seri no etiketi); gerçek fotoğraf değildir.

- [ ] **Step 4: Testin geçtiğini gör**

Run: `node --test "Site.Tests/tarayici/*.test.js" && node --test "Site.Tests/*.test.js"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add Site Site.Tests
git commit -m "Demo: teknisyen telefonu görünümü ve ekranda imza"
```

---

### Task 9: vulu yönetim sayfası

**Files:**
- Create: `Site/yonetim.html`, `Site/css/yonetim.css`, `Site/js/yonetim.js`, `Site/js/yonetim-kurallar.js`
- Test: `Site.Tests/yonetim-kurallar.test.js`, `Site.Tests/tarayici/yonetim.test.js`

**Interfaces:**
- Consumes: Task 2–3'teki uç noktalar (JSON camelCase), `VULU_AYARLAR.apiAdresi`, `kacis`, `tarihSaat`, `rakamlar`, `trKucuk`, `whatsappNumarasi`.
- Produces:
  - `talepleriSuz(talepler, metin, secim) → talep[]`: `secim` ∈ `"Tümü"`, `"Yeni"`, `"Arandı"`, `"Demo kuruldu"`, `"Sonuçlananlar"` (= Satıldı + Vazgeçti); metin ad soyad, işletme ya da şehirde `trKucuk` ile, telefonda rakamlarla aranır.
  - `durumSayilari(talepler) → { "Yeni": n, "Arandı": n, "Demo kuruldu": n, "Satıldı": n, "Vazgeçti": n }`
  - `apiIstegi(apiAdresi, yol, secenekler, token, fetchFn) → Promise<{ durum: number, veri: any, mesaj: string }>`: token varsa `Authorization: Bearer <token>`; JSON gövdeyi `veri`'ye, metin gövdeyi `mesaj`'a koyar; ağ hatasında `{ durum: 0, mesaj: "Sunucuya ulaşılamadı. Biraz sonra tekrar deneyin." }`.
  - `yonetim.js` ekranları: hazırlanıyor (`/api/saglik` beklenirken "Sunucu hazırlanıyor..."), giriş, talepler, çalışanlar, şifre değiştir. Token `sessionStorage["vuluToken"]`, çalışan `sessionStorage["vuluCalisan"]`. Herhangi bir 401'de ikisi silinir ve giriş ekranı `Oturumunuz kapandı, tekrar giriş yapın.` ile açılır.

- [ ] **Step 1: Failing birim testlerini yaz (`yonetim-kurallar.test.js`)**

Örnek liste: `Kemal Arı / Arı GSM / Bolu / 0532 000 00 01 / Yeni`, `Gül Sarı / Sarı Elektronik / Zonguldak / 0532 000 00 04 / Arandı`, `Cem Kara / Kara Servis / Düzce / … / Satıldı`, `İpek Uçar / Uçar Tamir / Sakarya / … / Vazgeçti`.
- `talepleriSuz(l, "BOLU", "Tümü")` → [Kemal]; `"ipek"` → [İpek]; `"5320000004"` → [Gül]; `("", "Sonuçlananlar")` → [Cem, İpek]; `("", "Arandı")` → [Gül].
- `durumSayilari(l)` → `{ "Yeni": 1, "Arandı": 1, "Demo kuruldu": 0, "Satıldı": 1, "Vazgeçti": 1 }`.
- `apiIstegi` 200 JSON → `{ durum: 200, veri: […] }` ve `Authorization: Bearer abc` gönderildi; 401 → `durum: 401`; 400 metin → `mesaj` = metin; reddeden fetch → `{ durum: 0, mesaj: "Sunucuya ulaşılamadı. Biraz sonra tekrar deneyin." }`.

- [ ] **Step 2: Testlerin başarısız olduğunu gör**

Run: `node --test "Site.Tests/*.test.js"`
Expected: `yonetim-kurallar.test.js` FAIL.

- [ ] **Step 3: `yonetim-kurallar.js`'i yaz, testleri geçir**

Run: `node --test "Site.Tests/*.test.js"`
Expected: PASS.

- [ ] **Step 4: Failing tarayıcı testini yaz (`tarayici/yonetim.test.js`)**

`siteSunucusuAc(5500)`; SiteApi `page.route` ile sahtelenir:
- Token yokken önce "Sunucu hazırlanıyor...", sağlık cevabından sonra giriş ekranı.
- Giriş 400 `Kullanıcı adı ya da şifre yanlış.` → metin ekranda.
- Başarılı giriş → tablo sahte listedeki kadar satır; menüde "Demo talepleri" yanında Yeni sayısı.
- "Arandı" süzgeci ve `bolu` araması tabloyu daraltır.
- Bir talep seçilip "Arandı"ya basılınca `PUT /api/talepler/<id>/durum` gövdesi `{"durum":"Arandı"}`; detay, sahte cevaptaki durum ve geçmişle güncellenir.
- Not ekle → `POST …/notlar`; geçmişte not görünür.
- "Ara" bağlantısı `tel:05320000001`, WhatsApp bağlantısı `https://wa.me/905320000001`.
- `adSoyad` değeri `<img src=x onerror="window.xss=1">` olan talep yazı olarak görünür, `window.xss` tanımsız.
- Sil → `confirm` kabul edilince `DELETE` gider ve satır kaybolur.
- `GET /api/talepler` 401 dönerse giriş ekranı ve `Oturumunuz kapandı, tekrar giriş yapın.`; `sessionStorage` boş.
- Çalışanlar: liste görünür, yeni çalışan ekleme `POST /api/calisanlar` gönderir; başka bir çalışanda "Pasif yap" → `PUT /api/calisanlar/<id>/aktif` gövdesi `{"aktifMi":false}`; giriş yapanın satırında bu düğme yok.
- Şifre değiştir: yeni şifre ile tekrarı farklıysa `Yeni şifreler aynı değil.` ve istek gitmez; aynıysa `POST /api/kimlik/sifre-degistir` gider ve `Şifreniz değiştirildi.` görünür.
- Sayfada `<meta name="robots" content="noindex, nofollow">` var.

- [ ] **Step 5: Testin başarısız olduğunu gör**

Run: `node --test "Site.Tests/tarayici/yonetim.test.js"`
Expected: FAIL.

- [ ] **Step 6: `yonetim.html`, `yonetim.css`, `yonetim.js`'i yaz**

Görünüm: `docs/superpowers/taslaklar/web-sitesi/Yonetim.dc.html` (sayaç kartları, arama, süzgeçler, tablo, sağda detay paneli). Taslaktan farklar:
- "Giriş yapan" adı oturumdaki çalışanın `adSoyad`'ı.
- Menü: Demo talepleri, Çalışanlar, Şifre değiştir, Çıkış yap.
- Detayda "Talebi sil (KVKK)" düğmesi; onay metni `Bu talep ve geçmişi kalıcı olarak silinsin mi?`
- Geçmiş yeniden eskiye, `tarihSaat · kullanıcı adı` ve açıklama.
- Ziyaretçinin yazdığı her alan `kacis()`'ten geçer.
- Ana sayfadan bu sayfaya bağlantı yok.

- [ ] **Step 7: Bütün testleri çalıştır**

Run: `node --test "Site.Tests/*.test.js" && node --test "Site.Tests/tarayici/*.test.js"`
Expected: PASS.

- [ ] **Step 8: Gerçek SiteApi ile bir kez dene**

Task 2'deki gibi MongoDB ve SiteApi'yi başlat, `python3 -m http.server 5500 --directory Site`, Playwright ile: ana sayfadan talep gönder → `yonetim.html`'de `vulu` / `vulu1234` ile gir → talep listede; durumu "Arandı" yap; sayfayı yenile → durum kalıcı.
Expected: hepsi görünür; tarayıcı konsolunda CORS hatası yok.

- [ ] **Step 9: Commit**

```bash
git add Site Site.Tests
git commit -m "Site: vulu yönetim sayfası"
```

---

### Task 10: Yayına hazırlık ve belgeler

**Files:**
- Create: `SiteApi/Dockerfile`, `render-vulu.yaml`
- Modify: `README.md`, gerekirse `Site/js/ayarlar.js`

**Interfaces:**
- Consumes: bütün projeler.
- Produces: Render'da iki servis: `vulu-site-api` (Docker web service, free) ve `vulu-site` (static site, `Site/` yayımlanır).

- [ ] **Step 1: `SiteApi/Dockerfile`'ı yaz**

Kök `Dockerfile`'ın aynısı ama `SiteApi` için (yalnız `SiteApi/` kopyalanır, `Modeller` yok), son aşamada `ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`. Derleme bağlamı depo köküdür (kök `.dockerignore` geçerli).

- [ ] **Step 2: İmajı derle**

Run: `docker build -f SiteApi/Dockerfile -t vulu-site-api .` (Docker servisi yoksa `dotnet publish SiteApi -c Release -o /tmp/siteapi-yayin`)
Expected: başarılı; Docker çalışıyorsa `docker run --rm -e PORT=8080 -e Mongo__BaglantiDizesi=mongodb://host.docker.internal:27017 -p 8080:8080 vulu-site-api` ile `curl localhost:8080/api/saglik` → `hazır`.

- [ ] **Step 3: `render-vulu.yaml`'ı yaz**

`vulu-site-api`: `runtime: docker`, `plan: free`, `dockerfilePath: ./SiteApi/Dockerfile`, `dockerContext: .`, `healthCheckPath: /api/saglik`, ortam değişkenleri `Mongo__BaglantiDizesi`, `IlkCalisan__KullaniciAdi`, `IlkCalisan__Sifre`, `Site__Adres` (hepsi `sync: false`) ve `Mongo__VeritabaniAdi: vulu_site`. `vulu-site`: `runtime: static`, `staticPublishPath: ./Site`. Alan adları Render'ın güncel Blueprint belgesiyle karşılaştırılır. Dosyanın başına bir yorum: bu dosya işletme API'sinin `render.yaml`'ından ayrıdır ve Render'da Blueprint dosya yolu olarak verilir.

- [ ] **Step 4: README'ye "vulu web sitesi" bölümünü ekle**

İçerik:
- Ne olduğu: tanıtım sitesi, demo, yönetim; işletme API'lerine bağlanmadığı.
- Yerel çalıştırma: MongoDB, `dotnet run --project SiteApi --launch-profile http`, `python3 -m http.server 5500 --directory Site`; ilk hesap `vulu` / `vulu1234`, girişten sonra şifre değiştirilir.
- Testler: `dotnet test SiteApi.Tests`, `node --test "Site.Tests/*.test.js"`, `node --test "Site.Tests/tarayici/*.test.js"` (Playwright gerekir).
- Render kurulumu: Blueprint dosyası `render-vulu.yaml`; `Site__Adres` = statik sitenin adresi; `Site/js/ayarlar.js`'teki `apiAdresi` = `vulu-site-api`'nin adresi.
- Yer tutucular tablosu: her yer tutucunun hangi dosyada olduğu (`[FİYAT]`, `[DÖNEM]`, `[FİYATLANDIRMA AÇIKLAMASI]`, `[EK HİZMET]` → `Site/index.html`; `[WHATSAPP_NUMARASI]`, `[TELEFON]`, `[E-POSTA]`, `[ADRES]` → `Site/index.html`, `Site/kvkk.html`; `[KVKK_METNİ]` → `Site/kvkk.html`).
- Demo verilerinin kaynağı ve "verileri yalnızca ziyaretçinin tarayıcısında durur" kuralı.

- [ ] **Step 5: Son doğrulama**

Run: `dotnet test SiteApi.Tests && node --test "Site.Tests/*.test.js" && node --test "Site.Tests/tarayici/*.test.js" && git status --short`
Expected: bütün testler PASS; `Api/`, `Masaustu/`, `Mobil/`, `Modeller/`, `Paketleyici/`, kök `Dockerfile`, `render.yaml` değişiklik listesinde yok (`git diff --stat main -- Api Masaustu Mobil Modeller Paketleyici Dockerfile render.yaml` boş).

- [ ] **Step 6: Commit**

```bash
git add SiteApi/Dockerfile render-vulu.yaml README.md Site/js/ayarlar.js
git commit -m "vulu web sitesi: Render kurulumu ve README"
```
