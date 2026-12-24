# vulu İYS

Servis ve onarım işletmeleri için küçük bir yönetim programı: müşteriler, servis kayıtları, stok, personel ve rapor.

```text
Masaüstü (WinForms)  --HTTPS-->  Api (Render, Docker)  -->  MongoDB Atlas
```

Masaüstü programı veritabanına hiç bağlanmaz; her şeyi API'den ister. Veritabanının şifresi yalnızca API'nin
çalıştığı yerde (Render) durur, işletmelere verilen pakette yoktur. Her işletmenin kendi Render servisi ve kendi
veritabanı vardır.

## Hızlı test (teslim alan için)

Hazır programlar teslim klasöründeki `Dagitim` klasöründedir (bu klasör GitHub deposunda yoktur, yalnızca teslim
edilen klasörde bulunur). İkisi de kurulum gerektirmez; .NET programların içindedir.

**1. Bulut sürümü:** `Dagitim\Düzce Bilişim.exe`. Render'daki API'ye ve MongoDB Atlas'taki veritabanına bağlanır,
internet gerekir. Sunucu 15 dakika kullanılmadıysa uyur; ilk açılışta giriş ekranının gelmesi bir dakika kadar
sürebilir. Yönetici şifresi teslim eden kişiden alınır.

**2. Yerel sürüm (veritabanı ya da internetle ilgili bir sorun olursa):** `Dagitim\Yedek\Baslat.bat` dosyasına çift
tıklayın. Bu dosya klasördeki taşınabilir MongoDB'yi (27018 portu), API'yi (5050 portu) ve programı sırayla açar;
bilgisayarda MongoDB ya da .NET kurulu olması gerekmez. İçinde örnek bir işletmenin (Düzce Bilişim) verileri
vardır: 4 personel, 12 stok kartı, 15 müşteri, 20 servis kaydı. İş bitince `Kapat.bat` ile kapatın; yalnızca bu
klasörden açılan programlar kapanır.

| Kullanıcı adı | Şifre | Rol |
|---|---|---|
| `admin` | `admin1234` | Yönetici |
| `emre` | `Sunum2026` | Teknisyen |
| `selin` | `Sunum2026` | Teknisyen (stok yetkili) |
| `burak` | `Sunum2026` | Teknisyen |
| `oguz` | `Sunum2026` | Pasif hesap (giriş yapamaz) |

Yerel sürüm için notlar:

- 5050 portunu kullanan başka bir program (örneğin Visual Studio'dan açılmış API) açıksa önce kapatılmalıdır.
- Klasörü USB'den değil, bilgisayara kopyalayıp oradan çalıştırmak daha hızlıdır.
- Çok eski ya da güncellenmemiş bir Windows'ta `mongod.exe` "VCRUNTIME" hatası verirse Microsoft Visual C++
  Redistributable (x64) paketi kurulmalıdır.

## Projeler

- `Modeller`: iki tarafın da kullandığı sınıflar (Musteri, ServisKaydi, Parca, Kullanici ...)
- `Api`: MongoDB'ye bağlanan web API. Her ekranın bir controller'ı var (`Api/Controllers`).
- `Masaustu`: WinForms programı. Her ekran bir form; API ile konuşan tek dosya `Api.cs`.
  Renkler (vulu İYS'nin koyu kahve paleti) formların tasarımında verilir, yani Visual Studio tasarımcısında da
  aynı görünür ve Özellikler penceresinden değiştirilebilir. `Tema.cs` aynı renkleri kodda kullanmak için sabit
  olarak tutar ve tasarımcının yapamadığı birkaç işi yapar (pencere simgesi, koyu başlık çubuğu, menü üzerine
  gelme rengi, pasif butonların soluk görünmesi).
- `Mobil`: teknisyenin Android uygulaması (Java, Android Studio). Aşağıda ayrıca anlatılıyor.
- `Site`, `SiteApi`: vulu yazılımın kendi web sitesi ve onun küçük API'si. İşletme programından ayrıdır;
  aşağıda "vulu web sitesi" bölümünde anlatılıyor.

## Mobil uygulama (teknisyen)

Teknisyen tezgâhta durur; bilgisayara gitmeden işini telefondan yapar. Masaüstüyle aynı API'ye, aynı hesaplarla
bağlanır; telefonda girilen her şey masaüstünde de görünür.

- **Yeni kayıt:** telefon numarasıyla müşteri bulunur ya da yeni müşteri eklenir; cihaz, seri no (barkoddan da
  okunur), yanında gelenler, şikâyet ve cihazın fotoğrafları girilir. Kayıt açılınca kabul formu (QR kodlu PDF)
  müşteriye WhatsApp vb. ile gönderilebilir.
- **QR okut:** kabul formundaki QR kod okutulunca kayıt açılır.
- **Rapor / fotoğraf ekle:** açıklama, yeni durum ve fotoğraflar tek rapor olarak kaydın geçmişine yazılır.
  Raporlar silinemez ve değiştirilemez; işletmenin arşivi olarak kalır. Masaüstünde geçmişte fotoğraflı satıra
  çift tıklayınca fotoğraflar görünür.
- **Parça ekle:** stok görülerek kullanılan parça eklenir, stoktan düşer. Yanlış parça uzun basılarak çıkarılır.
- **Teslim et:** yapılan işlem, işçilik ücreti, ödeme ve müşterinin ekrana attığı imza. İmza teslim formuna basılır.
- **Ara / WhatsApp:** müşteriyi tek dokunuşla arama ya da durumuna uygun mesajı WhatsApp'ta hazır açma.
- **Cihaz hazır:** durum "Tamamlandı" olunca kayıtta büyük bir "müşteriye haber ver" butonu çıkar; tutarı da yazan
  hazır mesajı WhatsApp'ta açılır. Altında müşteriye daha önce ne zaman, kimin haber verdiği yazar (masaüstünden
  verilenler dahil).
- **Liste:** ana ekranda durum çipleriyle (her birinde kayıt sayısı) süzme; liste aşağı çekilince yenilenir.

Fotoğraflar telefonda küçültülüp (en fazla 1600 px) MongoDB'deki `fotograflar` koleksiyonuna yazılır. Telefonun
galerisine düşmez, yüklendikten sonra telefondan silinir. 30 dakika kullanılmayan uygulamada oturum kapanır.

Uygulama varsayılan olarak `https://vulu-iys-basic.onrender.com/` adresindeki API'ye bağlanır; masaüstü
programıyla aynı API'yi ve aynı kayıtları kullanır. `Mobil` klasörünü Android Studio ile açıp çalıştırmak yeterlidir.

Bilgisayarda çalışan API ile denemek için API'yi telefonun erişebileceği şekilde başlatın:

```bash
dotnet run --project Api --launch-profile mobil
```

Sonra giriş ekranının altındaki "Sunucu" yazısına dokunup emülatörde `http://10.0.2.2:5050/`, gerçek telefonda
bilgisayarın ağdaki adresini (örn. `http://192.168.1.20:5050/`) yazın. Şifresiz HTTP yalnızca debug derlemede açıktır.

Render'ın ücretsiz planında sunucu bir süre kullanılmayınca uyur. Giriş ekranı açılınca sunucu uyandırılır ve
altında durumu yazar ("Sunucu uyanıyor…", "Sunucu hazır"); ilk bağlantı bir dakika kadar sürebilir.

### Release APK (gerçek kurulum için imzalı)

Debug APK telefona kurulabilir ama Android'in ortak test anahtarıyla imzalıdır. İşletmede kullanılacak sürüm
kendi anahtarınızla imzalanır. Anahtar bir kere oluşturulur ve **kaybedilmemelidir**: aynı uygulamanın
güncellemeleri yalnızca aynı anahtarla kurulabilir. Anahtar ve şifreleri repoya girmez (`Mobil/.gitignore`).

```bash
cd Mobil
keytool -genkeypair -v -keystore vulu-iys.jks -keyalg RSA -keysize 2048 -validity 10000 -alias vulu
```

Aynı klasörde `keystore.properties` dosyası oluşturun:

```properties
storeFile=vulu-iys.jks
storePassword=anahtar-deposu-sifresi
keyAlias=vulu
keyPassword=anahtar-sifresi
```

Sonra `./gradlew assembleRelease` ile imzalı APK `app/build/outputs/apk/release/app-release.apk` olarak çıkar.
`keystore.properties` yoksa release APK imzasız çıkar; debug derleme her zaman çalışır.

## Güvenlik: neden her şey API'den geçiyor

Masaüstü ve mobil uygulama veritabanını hiç bilmez; MongoDB bağlantı dizesi yalnızca API'de (Render'da ortam
değişkeni olarak) durur. Uygulamalar sadece API'nin izin verdiği işlemleri yapabilir. Tek API iki uygulamaya
birden hizmet verir; kurallar (yetki, stok düşme, geçmişe yazma) tek yerde olduğu için iki tarafta da aynı çalışır.

- Giriş ve işletme adı dışındaki her istek geçerli bir token ister; token 8 saat kullanılmazsa geçersiz olur.
- Şifreler BCrypt ile saklanır ve API cevaplarında hiç gönderilmez.
- Aynı kullanıcı adıyla üst üste 5 yanlış şifre girilirse o kullanıcı adı 5 dakika kilitlenir.
- Rapor ve fotoğraflar sonradan değiştirilemez; kayıt geçmişi arşiv olarak kalır. Bir servis kaydını
  (geçmişi ve fotoğraflarıyla) yalnızca yönetici silebilir.
- Fotoğraflar da token olmadan açılamaz.

## Bu bilgisayarda çalıştırma (geliştirme)

1. Varsayılan olarak bu bilgisayardaki MongoDB kullanılır (`mongodb://localhost:27017`). Atlas'a bağlanmak için
   `Api/appsettings.Local.ornek.json` dosyasını aynı klasöre `appsettings.Local.json` adıyla kopyalayıp Atlas
   bağlantı dizesini yazın. Bu dosya git'e girmez ve yayımlanan dosyalara konmaz.
2. Önce API'yi başlatın:

   ```bash
   dotnet run --project Api --launch-profile http
   ```

3. Sonra masaüstü programını:

   ```bash
   dotnet run --project Masaustu
   ```

   Programın bağlandığı API adresi `Masaustu/Masaustu.csproj` içindeki `ApiAdresi` değeridir (varsayılan
   `http://localhost:5050/`); derlenirken exe'nin içine yazılır.

Visual Studio'da: çözüme sağ tık → "Configure Startup Projects" → "Multiple startup projects" ile `Api` ve
`Masaustu` birlikte başlatılabilir.

İlk açılışta veritabanında hiç kullanıcı yoksa `admin` / `admin1234` hesabı oluşturulur
(`Api/appsettings.json` içindeki `IlkYonetici`). İlk girişten sonra şifreyi "Şifre değiştir" ile değiştirin.

## Bulut kurulumu (her işletme için bir kez)

**Veritabanı (MongoDB Atlas):** bir küme ve bir veritabanı kullanıcısı oluşturulur. "Network Access" listesine
`0.0.0.0/0` eklenir (Render'ın ücretsiz planında sabit çıkış adresi yoktur; veritabanını koruyan şey kullanıcı
şifresidir, uzun ve rastgele olmalıdır). Aynı küme birden çok işletme için kullanılabilir; her işletmeye ayrı
veritabanı adı verilir.

**API (Render):** "New → Blueprint" ile bu depo seçilir; `render.yaml` servisi tanımlar ve şunları ister:

- `Mongo__BaglantiDizesi`: Atlas bağlantı dizesi
- `Mongo__VeritabaniAdi`: bu işletmenin veritabanı, örn. `vulu_yildiz_teknik_servis`
- `Isletme__Ad`: giriş ekranında, menüde ve formlarda görünen ad
- `IlkYonetici__Sifre`: ilk yönetici hesabının şifresi (kullanıcı adı `admin`)

Adres, telefon ve servis koşulları için Render panelinden `Isletme__Adres`, `Isletme__Telefon` ve
`Isletme__ServisKosullari` eklenebilir. Ücretsiz planda servis 15 dakika istek almayınca uyur; sonraki ilk istek
bir dakika kadar sürebilir.

## İşletmeye özel paket hazırlama

`Paketleyici` projesini çalıştırın, işletmenin Render adresini (örn. `https://yildiz-servis.onrender.com`) yazıp
"Paketi hazırla"ya basın. Paketleyici işletmenin adını o API'den öğrenir ve masaüstü programını bu adrese bağlı
tek bir exe olarak `Dagitim/<işletme adı>.exe` yoluna koyar. Exe işletmeye olduğu gibi verilir; .NET ve logo
içindedir (yaklaşık 50 MB), karşı bilgisayarda bir şey kurmak gerekmez. "vulu İYS" yalnızca giriş ekranının altında küçük olarak yazar.

## Kurallar

- Yönetici: personel ekler/düzenler, raporları görür, stoğu düzenler.
- Teknisyen: müşteri ve servis kayıtlarıyla çalışır, stoğu görür. "Stok yetkisi" verilirse stoğu da düzenler.
- Servis kaydına eklenen parça stoktan düşer, çıkarılırsa stoğa geri döner. Stok eksiye inmez.
- Servis kaydı olan müşteri silinemez; parçası olan servis kaydı, parçalar çıkarılmadan silinemez.
- Kaydı kimin, ne zaman, nasıl değiştirdiği işlem geçmişine yazılır (`islemGecmisi` koleksiyonu); personel not da ekler.
- Servis kabul formu ve teslim formu PDF olarak açılır (API'de QuestPDF ile üretilir; Community lisansı yıllık
  geliri 1 milyon doların altındaki işletmeler için ücretsizdir).
- "WhatsApp ile bildir" kaydın durumuna uygun mesajı WhatsApp'ta hazır açar; mesajı personel gönderir.
- Giriş tokenları API'nin belleğinde tutulur; API yeniden başlarsa herkes tekrar giriş yapar.

## vulu web sitesi

vulu yazılımın vulu İYS'yi tanıttığı ve sattığı site. Üç parçası var:

- **Tanıtım sayfası** (`Site/index.html`): ürünün anlatımı, fiyat, sık sorulanlar, WhatsApp/telefon ve demo talep
  formu. Form, talebi `SiteApi`'ye gönderir.
- **Canlı demo** (`Site/demo.html`): masaüstü programı ve teknisyen telefonu, tarayıcıda çalışan bir benzeri.
  Örnek veriler eski OrnekVeri programındaki "Düzce Bilişim" servisidir (`Site/js/demo/veri.js`). Ziyaretçinin
  demoda yaptığı her şey **yalnızca kendi tarayıcısında** durur: sunucuya hiçbir şey gitmez, sayfa yenilenince ya
  da "Baştan başlat"a basılınca örnek veriler geri gelir.
- **vulu yönetim** (`Site/yonetim.html`): vulu çalışanlarının demo taleplerini izlediği sayfa (durum, not, arama,
  KVKK için silme), çalışan hesapları ve şifre değiştirme. Sitenin hiçbir sayfası buraya bağlantı vermez; arama
  motorlarına kapalıdır.

Site düz HTML, CSS ve JavaScript'tir; derleme adımı ve npm paketi yoktur. `SiteApi` kendi veritabanını
(`vulu_site`) kullanır; işletmelerin API'lerine ve veritabanlarına hiç bağlanmaz.

Ana sayfadaki hareketler (kendi kendine çalışan program görseli, açılış, kaydırınca beliren bölümler) ve telefondaki
☰ menüsü `Site/css/hareket.css` ile `Site/js/hareket.js`'tedir; döngüde görünen kayıt ve bildirim metinleri de
`hareket.js`'tedir. Ziyaretçi "hareketi azalt" ayarını açtıysa ya da JavaScript kapalıysa sayfa sabit ve eksiksiz
görünür.

### Bu bilgisayarda çalıştırma

1. MongoDB'yi açın (varsayılan `mongodb://localhost:27017`). Atlas için `SiteApi/appsettings.Local.ornek.json`
   dosyasını `appsettings.Local.json` adıyla kopyalayıp bağlantı dizesini yazın (git'e girmez).
2. API'yi başlatın (5070 portunda açılır):

   ```bash
   dotnet run --project SiteApi --launch-profile http
   ```

3. Siteyi açın ve tarayıcıda `http://localhost:5500` adresine gidin:

   ```bash
   python3 -m http.server 5500 --directory Site
   ```

Site `localhost` üzerinden açıldığında kendiliğinden yerel API'ye (`http://localhost:5070`) bağlanır.
Veritabanında hiç çalışan yoksa ilk açılışta `vulu` / `vulu1234` hesabı oluşturulur (`SiteApi/appsettings.json`
içindeki `IlkCalisan`). `yonetim.html`'de bu hesapla girip hemen **Şifre değiştir** ile yeni şifre belirleyin.

### Testler

```bash
dotnet test SiteApi.Tests                      # sunucunun kuralları (veritabanı gerekmez)
node --test "Site.Tests/*.test.js"             # sitenin ve demonun kuralları
node --test "Site.Tests/tarayici/*.test.js"    # tarayıcıda sayfalar (Playwright ve Chromium gerekir)
```

Tarayıcı testleri siteyi kendileri açar ve API'yi taklit eder; çalışan bir API ya da 5500 portunda açık bir sunucu
gerekmez.

### Render'a kurulum (bir kez)

1. "New → Blueprint" ile bu depo seçilir ve Blueprint dosya yolu olarak `render-vulu.yaml` verilir. İki servis
   açılır: `vulu-site-api` (Docker, `SiteApi/Dockerfile`) ve `vulu-site` (statik site, `Site/` klasörü).
2. Render şu değerleri ister:
   - `Mongo__BaglantiDizesi`: Atlas bağlantı dizesi (işletmelerin kümesi kullanılabilir; veritabanı adı
     `vulu_site` olarak ayrıdır).
   - `IlkCalisan__KullaniciAdi`, `IlkCalisan__Sifre`: ilk vulu çalışanı hesabı. Boş bırakılırsa örnek hesap
     (`vulu` / `vulu1234`) açılır ve sunucu günlüğüne bir uyarı yazılır; o durumda girip hemen şifreyi değiştirin.
   - `Site__Adres`: statik sitenin adresi, örn. `https://vulu-site.onrender.com` (alan adı bağlanırsa o da
     virgülle eklenir). API yalnızca bu adreslerden gelen tarayıcı isteklerine izin verir.
3. Site `*.onrender.com` adresinden açıldığında `Site/js/ayarlar.js` API olarak
   `https://vulu-site-api.onrender.com` adresini kullanır. Render başka bir adres verirse `apiAdresiBul` içindeki bu
   satır değiştirilip gönderilir.

Ücretsiz planda API 15 dakika istek almayınca uyur. Ana sayfa açılır açılmaz API'yi arka planda uyandırır;
yönetim sayfası uyanmasını "Sunucu hazırlanıyor..." yazarak bekler.

### Kendi sunucumuza (VDS) kurulum

Site şu an `https://iys.vuluvulu.com.tr` adresinde, vulu VDS'inde çalışıyor. Sayfalar ve `SiteApi` aynı
adrestedir: Caddy sayfaları sunar, `/api/*` isteklerini yalnızca `127.0.0.1:5070`'te dinleyen `SiteApi`'ye iletir.
`Site/js/ayarlar.js` localhost ve Render dışındaki her adreste API olarak sayfanın kendi adresini kullanır.
Örnek dosyalar `deploy/vds/` klasöründedir (gizli değer içermez):

| Dosya | Sunucuda |
|---|---|
| `vulu-iys-site.service` | `/etc/systemd/system/vulu-iys-site.service` (kısıtlı `vuluiys` kullanıcısı, `MemoryMax=200M`) |
| `site.env.ornek` | `/srv/vulu-iys-site/site.env` (izni 600; bağlantı dizesi ve ilk hesap burada) |
| `Caddyfile.iys` | `/etc/caddy/Caddyfile` sonuna eklenen blok |

VDS'te RAM az olduğu için derleme bu bilgisayarda yapılır. Güncelleme:

```bash
# sunucu (SiteApi) değiştiyse
dotnet publish SiteApi -c Release -r linux-x64 --self-contained true -o bin/vds-api
scp -r bin/vds-api/* vulu:/srv/vulu-iys-site/api/
ssh vulu "systemctl restart vulu-iys-site"
# yalnızca sayfalar değiştiyse
scp -r Site/* vulu:/srv/vulu-iys-site/site/
```

Veritabanı, işletmelerin Atlas kümesinde ayrı `vulu_site` veritabanıdır; yalnızca bu veritabanına yetkili ayrı
bir Atlas kullanıcısı kullanılır. Atlas "Network Access" listesinde VDS'in adresi olmalıdır. Test süresince
Caddy bütün siteye `X-Robots-Tag: noindex` koyar; yayına geçerken `Caddyfile.iys` içindeki o satır silinir.

### Yayından önce doldurulacak yerler

Sitede köşeli parantezli yer tutucular var; yayından önce gerçek bilgilerle değiştirilir:

| Yer tutucu | Dosya |
|---|---|
| `[FİYAT]`, `[DÖNEM]` | `Site/index.html` |
| `[FİYATLANDIRMA AÇIKLAMASI · örn. işletme başına aylık ya da yıllık]` | `Site/index.html` |
| `[EK HİZMET · örn. kurulum desteği]` | `Site/index.html` |
| `[WHATSAPP_NUMARASI]` (ör. `905551112233`, başında + olmadan) | `Site/index.html`, `Site/demo.html`, `Site/kvkk.html`, `Site/js/site.js` |
| `[TELEFON]`, `[E-POSTA]`, `[ADRES]` | `Site/index.html`, `Site/demo.html`, `Site/kvkk.html` (`[TELEFON]` ayrıca `Site/js/site.js`) |
| `[KVKK_METNİ]` | `Site/kvkk.html` (bir hukukçunun hazırlayacağı aydınlatma metni) |

Hepsini bulmak için: `grep -rnIE "\[(FİYAT|DÖNEM|EK HİZMET|WHATSAPP_NUMARASI|TELEFON|E-POSTA|ADRES|KVKK_METNİ)" Site`

## Yönetici şifresi unutulursa

Programda "şifremi unuttum" özelliği yoktur. Başka bir yönetici varsa Personel ekranından şifreyi sıfırlayabilir.
Yoksa şifre veritabanından sıfırlanır:

1. MongoDB Atlas'ta kümenin **Browse Collections** ekranını açın, işletmenin veritabanını (Render'daki
   `Mongo__VeritabaniAdi`) ve `kullanicilar` koleksiyonunu seçin.
2. `KullaniciAdi` değeri `admin` olan belgeyi düzenleyin; `SifreHash` alanına aşağıdaki değeri yapıştırın
   (`admin1234` şifresinin BCrypt özetidir) ve `AktifMi` alanının `true` olduğunu kontrol edip kaydedin:

   ```
   $2a$11$dTTKxEuo9UHqnoZ6qiSPV.grEDYaWy7Jwy5o17adUMYAkuTG.okmW
   ```

3. Programa `admin` / `admin1234` ile girin ve menüdeki **Şifre değiştir** ile hemen yeni bir şifre belirleyin.
   API'nin yeniden başlatılmasına gerek yoktur; şifre her girişte veritabanından okunur.

Başka bir hesabın şifresi de aynı yolla sıfırlanabilir; o hesabın belgesindeki `SifreHash` alanı değiştirilir.
