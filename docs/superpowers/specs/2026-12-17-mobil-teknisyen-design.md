# vulu İYS Mobil: teknisyen uygulaması (tasarım)

Tarih: 2026-12-17

## Ne ve neden

Ödevin ikinci aşaması: Android Studio'da **Java** ile yazılmış bir mobil uygulama. Masaüstü programın kopyası değil,
teknisyenin asıl çalışma aracı. Teknisyen tezgâhta durur; müşteri geldiğinde kaydı açmak, cihazın durumunu raporlamak,
fotoğraf çekmek, QR okutmak, parça eklemek ve teslim etmek için bilgisayara hiç gitmez. Bilgisayar ofisteki görevli ve
yönetici içindir; ikisi aynı sistemi (aynı API ve veritabanı) kullanır.

İşletme için asıl değer **kayıt altına almak ve arşiv**: teknisyenin girdiği her rapor tarih, saat ve kişiyle saklanır,
silinmez; yönetici masaüstünden görür.

İşletme modeli küçük dükkân: fiyatı teknisyen belirler ve ödemeyi alınca "ödendi" işaretler (masaüstünde bugün de
böyle). Fatura sistemin dışında kalır.

## Hedefler

- Kabul: telefon numarasıyla müşteri bul ya da yeni müşteri ekle; cihaz (marka/model), seri no (yaz ya da barkod
  okut), aksesuarlar, şikâyet; kabul fotoğrafları; kayıt numarası oluşur; kabul formu (PDF) WhatsApp vb. ile müşteriye
  paylaşılır.
- Onarım: kayda **rapor** ekleme (açıklama + isteğe bağlı durum değişikliği + fotoğraflar); kullanılan parçayı ekleme
  (stoğu görerek, stoktan düşer).
- Teslim: yapılan işlem, işçilik ücreti, toplam tutar, ödendi; müşteri ekrana imza atar; durum "Teslim edildi";
  teslim formu paylaşılır.
- Bul: ana ekranda arama (kayıt no, telefon, ad, cihaz) ve QR okutma. Kabul formunda kaydın QR kodu basılı olur.
- İletişim: kayıttan müşteriyi tek dokunuşla arama ve WhatsApp mesajı.
- Masaüstü: servis kaydı ekranında raporların fotoğrafları görülebilir.

## Kapsam dışı

Personel yönetimi, raporlar/ciro, stok kartı düzenleme, fatura, bildirim (push), çevrimdışı çalışma. Bunlar
masaüstünde kalır ya da hiç yoktur.

## Olmaması gerekenler (anti-hedefler)

- Kafa karıştıran arayüz: çok menü, küçük butonlar, gereksiz ekran.
- Karmaşık kod: ödevi yapan kişinin anlatabileceği, yeni başlayan birinin yazacağı gibi düz Java.
- Müşteri fotoğraflarının teknisyenin kişisel galerisine düşmesi.

## Arayüz

Sade, büyük butonlar, tek elle kullanım. Menü yok; ana ekran ve kayıt detayı merkezde.

```text
Ana ekran                         Kayıt detayı
┌──────────────────────────┐      ┌──────────────────────────┐
│ Merhaba Emre     [Çıkış] │      │ SK-2026-00043  Onarımda  │
│ [  + YENİ KAYIT AÇ   ]   │      │ iPhone 11 · Ali Yılmaz   │
│ [  QR OKUT           ]   │      │ [Ara] [WhatsApp] [Form]  │
│ Ara: no / telefon / ad   │      │ Şikâyet, parçalar, tutar │
│ SK-00043 iPhone 11 ...   │      │ Geçmiş (fotoğraflı)      │
│ SK-00042 Galaxy A52 ...  │      │ [Rapor ekle] [Parça]     │
└──────────────────────────┘      │ [Teslim et]              │
                                  └──────────────────────────┘
```

Ekranlar: Giriş, Ana ekran, Yeni kayıt, Kayıt detayı, Rapor ekle, Parça ekle, Teslim, Fotoğraf (tam ekran).

## Yaklaşımlar

1. **Mevcut API'ye bağlanan yerel Android uygulaması + API'ye küçük eklemeler (seçilen).** Masaüstüyle aynı veriler,
   aynı hesaplar, aynı kurallar (stok, geçmiş). Telefonda girilen anında masaüstünde görünür.
2. Telefonda ayrı yerel veritabanı (Room/SQLite). Masaüstüyle bağ kopar; "kayıt altına alma" amacı zayıflar. Elendi.
3. Firebase gibi ayrı bir bulut. İkinci bir sistem ve hesap demek; ilk aşamayla bütünlük kaybolur. Elendi.

Kullanıcı yarın için parça parça ilerlemek yerine uygulamanın doğrudan bütün olarak yazılmasını seçti.

## Kararlar (kullanıcının)

- Java, Android Studio. Kod basit ve açıklaması kolay olacak.
- Teknisyen işini telefondan baştan sona halleder; telefondan kayıt da açılır.
- Küçük dükkân modeli: ücret ve ödeme teknisyende.

## Kararlar (benim; düzeltilebilir)

- **Mobil proje** depoda `Mobil/` klasöründe. Klasik XML ekranlar (Compose Kotlin gerektirir), Activity başına bir
  ekran, fragment yok. Kütüphaneler: Retrofit + Gson (API), Glide (fotoğraf gösterme), zxing-android-embedded (QR ve
  barkod). minSdk 26.
- **Fotoğraflar MongoDB'de**, `fotograflar` koleksiyonunda belge başına bir JPEG (telefonda en fazla ~1600 px'e
  küçültülüp sıkıştırılır, ~300 KB). GridFS ya da ayrı depolama servisi yok: daha basit, yeni hesap gerektirmez.
- **Rapor = işlem geçmişindeki bir satır.** `IslemKaydi`na `FotografIdleri` listesi eklenir. Yeni uç:
  `POST api/servis-kayitlari/{id}/raporlar` (multipart: metin, isteğe bağlı durum, fotoğraflar). Durum değişikliği
  ve fotoğraflar tek satırda birleşir. Geçmiş satırları zaten silinemez/değiştirilemez; arşiv kuralı böyle sağlanır.
- Fotoğraf okuma: `GET api/fotograflar/{id}` (oturum gerekir). Teslim imzası da aynı yolla bir fotoğraf olarak
  saklanır (`Tur = "İmza"`).
- Kabul formu PDF'ine kayıt numarasını taşıyan QR kodu eklenir (QRCoder). Telefon QR'ı okuyunca numarayla kaydı açar.
- Kamera: sistem kamerası, fotoğraf uygulamanın kendi önbellek klasörüne yazılır (galeriye düşmez), yüklendikten
  sonra silinir.
- Oturum: token telefonda saklanır; API 401 dönerse giriş ekranına dönülür; 30 dakika kullanılmazsa çıkış yapılır.
- Sunucu adresi giriş ekranında değiştirilebilir (varsayılan emülatör için `http://10.0.2.2:5050/`). Şifresiz HTTP
  yalnızca debug derlemede açık; gerçek kurulum Render üzerinden HTTPS.
- API'ye telefondan erişilebilmesi için ağdan dinleyen bir başlatma profili (`mobil`) eklenir.
- Masaüstü: servis kaydı ekranındaki geçmişte fotoğraflı satırlar için fotoğrafları gösteren basit bir pencere.

## Kurucuya kalanlar

Ekranların renk ve yerleşim ayrıntıları (masaüstünün koyu kahve paletine yakın), hata mesajlarının metni, liste
sayfalama (gerekmiyor; kayıt sayısı küçük).
