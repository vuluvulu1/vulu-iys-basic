# vulu İYS Web: tanıtım ve satış sitesi (tasarım)

Tarih: 2026-12-24

Görsel taslaklar (yalnızca proje sahibine açık): https://claude.ai/artifact/1z9YueTk7TL3dS9xfeotmE
Taslakta dört sayfa var: koyu ana sayfa (seçilen), açık ana sayfa (elendi), canlı demo (tıklanabilir), vulu yönetim.

## Ne ve neden

Site, **vulu yazılım şirketinin** sitesidir. Amacı ürünü, yani vulu İYS'yi, teknik servis ve onarım dükkânlarına tanıtıp
satmaktır. Ziyaretçi bir dükkân sahibidir; site onu müşteri yapmak için vardır.

Dükkânlar günlük işlerini sitede yapmaz. Onun için masaüstü programı ve teknisyenin Android uygulaması var. Site bu
ikisine ve işletmelerin API'lerine hiç bağlanmaz.

Ziyaretçinin müşteri olma yolları üçtür: programı sitede hemen denemek (canlı demo), WhatsApp ya da telefonla ulaşmak,
demo talep formunu doldurmak. Formdan gelen talepleri vulu çalışanları şifreyle girilen bir yönetim sayfasında takip
eder.

## Hedefler

- **Ana sayfa** (taslaktaki koyu sayfa): üst menü, giriş bölümü (başlık, açıklama, "Canlı demoyu dene" ve
  "WhatsApp'tan yazın" butonları, program ve telefon görseli), kimler için, "Tanıdık geldi mi?" (üç dert ve çözümü),
  özellikler (6 kart), nasıl çalışır (masaüstü, bulut, telefon ve 3 adım), canlı demo tanıtımı, güvenlik, fiyat,
  sık sorulanlar, demo talep formu, alt bilgi.
- **Canlı demo**: masaüstü programının ve teknisyen uygulamasının ekranlarının tarayıcıda çalışan kopyası. Örnek bir
  servisin (Düzce Bilişim) verileriyle açılır. Ziyaretçinin yaptığı her şey yalnızca kendi tarayıcısında kalır;
  sayfayı yenileyince ya da "Baştan başlat"a basınca her şey başa döner. Kapsamı aşağıda.
- **İletişim**: her sayfada WhatsApp ve telefon. WhatsApp bağlantısı hazır bir mesajla açılır.
- **Demo talep formu**: ad soyad, işletme adı, telefon, şehir, teknisyen sayısı (1 / 2–3 / 4 ve üzeri), not, KVKK
  onayı. Gönderilen talep vulu'nun veritabanına kaydedilir.
- **vulu yönetim sayfası**: vulu çalışanları şifreyle girer. Talepler en yenisi üstte listelenir; ad, işletme, telefon
  ya da şehre göre aranır, duruma göre süzülür. Her talebin durumu değiştirilir (Yeni, Arandı, Demo kuruldu, Satıldı,
  Vazgeçti) ve not eklenir. Menüde "Yeni" durumdaki talep sayısı görünür.
- **KVKK aydınlatma metni** sayfası. Metni vulu verir.
- Bütün sayfalar telefonda da düzgün görünür.

## Kapsam dışı

- Dükkânların siteyi kullanması, işletmeler için web paneli.
- Siteden satın alma, ödeme, abonelik, fatura.
- Satılan işletmelerin ya da lisansların takibi.
- Demo programını indirme (exe ya da APK).
- Yeni talep gelince e-posta ya da başka bir bildirim gönderme.
- Ziyaretçi takibi ve istatistik (çerez yok, çerez uyarısı da gerekmez).
- Blog, çok dil.

## Olmaması gerekenler (anti-hedefler)

- **Yavaş açılan site.** Satış sitesinde ilk izlenim her şeydir; sayfalar ve demo beklemeden açılmalı.
- **Uydurma iddia.** Sahte müşteri yorumu, uydurma rakam ya da programda olmayan bir özellik yazılmaz. Sitedeki
  her iddia programın gerçekten yaptığı bir şeydir (README'deki özellikler).
- **Demoda gerçek veri** ya da ziyaretçilerin birbirinin demo verisini görmesi.
- **Formdaki kişisel bilgilerin açıkta kalması.** Talepler yalnızca giriş yapmış vulu çalışanlarına görünür.
- **Karmaşık kod.** Projenin geri kalanı gibi düz ve anlatılabilir kod; yeni başlayan birinin okuyup anlatabileceği gibi.

## Arayüz

Koyu tema, programın kahve paleti:

| Ad | Renk | Kullanım |
|---|---|---|
| Arka | `#1a110a` | sayfa zemini |
| Yüzey | `#2b1a10` | kartlar, paneller |
| Kutu | `#3a2416` | seçili satır, iç kutular |
| Yazı | `#f3e6d6` | ana metin |
| Soluk yazı | `#b89a7c`, `#d9c3ab` | açıklamalar |
| Vurgu | `#b5804f` | ana butonlar (üstünde koyu yazı) |
| Durum renkleri | mavi `#8fb3d9`, yeşil `#8bc48a`, kırmızı `#e5604d` | Devam ediyor, Tamamlandı, kritik stok |

Başlıklarda Space Grotesk, metinde Inter. Fontlar sitenin kendi dosyaları olarak sunulur (Google'a istek gitmez).
Program görselleri ekran görüntüsü değil, taslaktaki gibi HTML ile çizilir.

Sayfalar:

```text
index.html     Ana sayfa (tanıtım, fiyat, sık sorulanlar, form)
demo.html      Canlı demo: [Masaüstü programı | Teknisyen telefonu] arasında geçiş
yonetim.html   vulu çalışanları: giriş ekranı, sonra demo talepleri
kvkk.html      KVKK aydınlatma metni
```

## Canlı demo: kapsamı ve kuralları

İki görünüm aynı verileri paylaşır: telefonda teslim edilen kayıt masaüstünde de teslim edilmiş görünür.

**Masaüstü programı görünümü**

- **Özet:** açık iş, teslim bekleyen, bugün açılan, kritik stok, ödenmemiş tutar.
- **Servis kayıtları:**
  - Liste: arama ve duruma göre süzme.
  - Kayıt detayı: işlem geçmişi de burada.
  - Yeni kayıt: müşteri seçilir ya da eklenir; cihaz, seri no, yanında gelenler ve şikâyet girilir.
  - Parça ekleme ve çıkarma, durum değiştirme, teslim (yapılan işlem, işçilik, ödendi).
- **Müşteriler:** liste, arama, yeni müşteri.
- **Stok:** liste; kritik seviyedeki parçalar işaretli.
- **Raporlar:** dönem özeti, teknisyen başına iş, en çok kullanılan parçalar.
- **Personel:** yalnızca görüntülenir.

**Teknisyen telefonu görünümü**

- **Ana ekran:** yeni kayıt, QR okut, arama, açık kayıtlar. QR okut örnek bir kaydı açar.
- **Kayıt detayı:** Ara, WhatsApp ve Form butonları.
- **Rapor ekle:** açıklama, yeni durum ve hazır örnek fotoğraflardan seçim.
- **Parça ekle.**
- **Teslim:** müşteri imzası parmakla ya da fareyle ekrana çizilir.

**Kurallar programla aynıdır:**
- Kayda eklenen parça stoktan düşer, çıkarılınca geri döner; stok eksiye inmez.
- Her değişiklik işlem geçmişine kim ve ne zaman bilgisiyle yazılır.
- Kayıt numaraları SK-2026-xxxxx biçimindedir.

Programda dışarıya dokunan eylemler demoda yalnızca ne olacağını gösterir:
- **WhatsApp:** hazırlanacak mesajın önizlemesi.
- **Kabul ve teslim formu:** formun basit bir HTML önizlemesi.
- **Arama:** ne olacağını söyleyen kısa bir bilgi.

**Veriler:** eski OrnekVeri programındaki Düzce Bilişim verileri kullanılır (4 personel, 12 stok kartı, 15 müşteri,
20 servis kaydı). Veriler git geçmişinde: `git show 7c1a4b8^:OrnekVeri/Program.cs`. Pasif hesap (oguz) demoda
gösterilmez. Veriler demonun JavaScript dosyasında sabittir. Sayfa açıkken bellekte tutulur, hiçbir yere
kaydedilmez; tarayıcı deposu da kullanılmaz.
Kayıtların tarihleri ziyaret gününe göre kaydırılır; böylece "bugün açılan" ve son kayıtlar her zaman yeni görünür.
Rapor eklerken seçilen "örnek fotoğraflar" gerçek fotoğraf değildir; sitede çizilmiş basit cihaz görselleridir (SVG).

## Yaklaşımlar

1. **Statik site ve küçük, ayrı bir vulu sunucusu (seçilen).**
   - Bütün sayfalar ve demo düz HTML, CSS ve JavaScript dosyalarıdır; uyumayan ücretsiz bir statik barındırmada durur
     ve anında açılır.
   - Form ve yönetim sayfası için mevcut API'ye benzeyen küçük bir C# sunucusu ve Atlas'ta ayrı bir veritabanı kurulur.
   - Sunucu ücretsiz planda uyuyabilir; site açılınca arka planda uyandırılır.
   - Bedeli: iki ayrı kurulum.
2. **Her şey tek sunucuda.** Tek kurulum, en basit yol. Ama ücretsiz planda sitenin tamamı uyur ve ziyaretçi ilk açılışta
   bir dakika kadar bekler. Ücretli plan gerektirir. Elendi.
3. **React ya da Next.js ve Vercel.** Hızlı, ama projeye yeni bir dil ve araç zinciri (TypeScript, Node) girer; mevcut
   C# koduyla ortak yanı kalmaz, anlatması zorlaşır. Elendi.

Kullanıcı nasıl yapılacağını bana bıraktı; ilk yol, satış sitesinin hızlı açılması ve masrafsız olması için seçildi.

## Kararlar (kullanıcının)

- Site vulu yazılımın sitesidir; önceliği vulu İYS'yi tanıtıp satmaktır.
- Dükkânlar siteyi kullanmaz; günlük iş masaüstü ve telefonda kalır.
- Müşteri olma yolları: WhatsApp ve telefon, demo talep formu, canlı demo.
- Demo indirilmez, sitede çalışır. Veriler ziyaretçinin tarayıcısında durur.
- "Personel kısmı", vulu çalışanlarının demo taleplerini takip ettiği yönetim sayfasıdır.
- Koyu tema.

## Kararlar (benim; düzeltilebilir)

- **Klasörler:**
  - `Site/`: statik dosyalar (sayfalar, `css/`, `js/`, `fontlar/`, `img/`).
  - `SiteApi/`: ASP.NET Core, net10.0, mevcut `Api` gibi controller'lı. Çözüme eklenir.
  - `Api`, `Masaustu`, `Mobil`, `Modeller` ve `Paketleyici` değişmez.
- **Çatı ve derleme adımı yok.** Sayfalar ve demo düz HTML, CSS ve JavaScript ile yazılır; npm ya da paketleyici
  kullanılmaz.
- **SiteApi kendi başına durur.** `Modeller` projesine bağlanmaz. Mevcut API'deki giriş kodu (`Oturumlar`,
  `GirisKilidi`, BCrypt kullanımı) iki tarafı birbirine bağlamamak için kopyalanıp uyarlanır.
- **Barındırma:**
  - `Site/` Render'ın statik site hizmetinde durur (ücretsiz, uyumaz). `SiteApi` Render'da Docker ile çalışan bir web
    servisidir (ücretsiz plan).
  - Bugünkü `render.yaml` her işletme kurulumunda kullanılır, bu yüzden vulu sitesi ona eklenmez. vulu için ayrı bir
    Blueprint dosyası (`render-vulu.yaml`) yazılır; olmazsa Render panelinden elle kurulur. `SiteApi`'nin Dockerfile'ı
    kendi klasöründe durur.
- **Veritabanı:** aynı Atlas kümesinde ayrı bir veritabanı, `vulu_site`; koleksiyonlar `talepler` ve `calisanlar`.
  Bağlantı dizesi yalnızca Render ortam değişkeninde durur (mevcut API'deki gibi `appsettings.Local.json` ile yerel
  çalışma).
- **SiteApi adresi** sitede tek bir ayar dosyasında durur (`Site/js/ayarlar.js`); yerel denemede `localhost` adresine çevrilir.
- **Uyandırma:**
  - Site açılınca arka planda `GET /api/saglik` çağrılır.
  - Form gönderilirken sunucu henüz uyanmadıysa butonda "Gönderiliyor..." yazar ve istek 90 saniyeye kadar bekler.
  - Yine olmazsa ziyaretçiye WhatsApp ve telefon önerilir.
  - Yönetim sayfası açılırken "Sunucu hazırlanıyor" yazar.
- **Form güvenliği:**
  - Sunucu bütün alanları doğrular; telefon ve KVKK onayı zorunludur.
  - Botlar için gizli bir tuzak alan olur; doluysa talep sessizce yok sayılır.
  - Aynı IP adresinden saatte en fazla 5 talep kabul edilir.
  - CAPTCHA yok: ek bir hesap gerektirir.
- **CORS:** SiteApi yalnızca sitenin adresinden gelen tarayıcı isteklerine izin verir; adres ayardan okunur.
- **Yönetim girişi:**
  - Mevcut API'deki gibi: BCrypt ile saklanan şifre, bellekte tutulan token (8 saat kullanılmazsa geçersiz), 5 yanlış
    denemede 5 dakika kilit.
  - İlk hesap ortam değişkenlerinden oluşturulur (`IlkCalisan__KullaniciAdi`, `IlkCalisan__Sifre`).
  - Tek tür hesap vardır: giriş yapan çalışan başka bir çalışan ekleyebilir ya da pasif yapabilir ve kendi şifresini
    değiştirebilir.
  - Token tarayıcıda `sessionStorage`'da tutulur; sekme kapanınca oturum biter.
- **Talep geçmişi:**
  - Durum değişiklikleri ve notlar talebin geçmişine kim ve ne zaman bilgisiyle yazılır; değiştirilemez.
  - Kişi KVKK kapsamında silinmesini isterse bir talep onay sorulduktan sonra silinebilir.
- **Gizlilik:** yönetim sayfası arama motorlarına kapalıdır (`noindex`) ve ana sayfadan ona bağlantı verilmez.
- **Yer tutucular:**
  - Fiyat, dönem, WhatsApp numarası, telefon, e-posta, adres ve KVKK metni henüz bilinmiyor; sayfalarda köşeli
    parantezli yer tutucu olarak kalır.
  - Kolay doldurulmaları için hepsinin nerede olduğu README'de listelenir.
- **WhatsApp:** bağlantılar `https://wa.me/<numara>` biçimindedir ve "Merhaba, vulu İYS hakkında bilgi almak
  istiyorum." mesajıyla açılır.
- **Yeni talep bildirimi:** bildirim gönderilmez. Yönetim sayfasının menüsünde "Yeni" durumdaki taleplerin sayısı görünür.

## Kurucuya kalanlar

- Taslağa yakın kalmak şartıyla görsel ayrıntılar: boşluklar, ikonlar, küçük animasyonlar (hareket azaltma ayarına uyarak).
- Demonun JavaScript'inin dosyalara nasıl bölüneceği; demo içindeki formların ayrıntıları.
- Hata mesajlarının metni.
- Test yaklaşımı (plan yazılırken belirlenir).
- Render Blueprint dosyasının tam içeriği ve servis adları.
- Sayfa başlıkları, açıklama etiketleri ve paylaşım görseli.
- SiteApi uç noktalarının tam adları (aşağıdakiler yön gösterir):
  - Herkese açık: `GET api/saglik`, `POST api/talepler`.
  - Yalnızca giriş yapan çalışan: `POST api/kimlik/giris`, `POST api/kimlik/cikis`, `POST api/kimlik/sifre-degistir`,
    `GET api/talepler`, `PUT api/talepler/{id}/durum`, `POST api/talepler/{id}/notlar`, `DELETE api/talepler/{id}`,
    `GET/POST/PUT api/calisanlar`.

## vulu'dan gelecek bilgiler

Fiyat ve dönem, WhatsApp numarası, telefon, e-posta, adres, KVKK aydınlatma metni ve (isteğe bağlı) bir alan adı.
Alan adı yoksa site Render'ın verdiği adresle çalışır.
