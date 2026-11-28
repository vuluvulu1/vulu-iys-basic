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
