// Canlı demonun örnek verileri: eski OrnekVeri programındaki "Düzce Bilişim" servisi.
// Kayıtlar, OrnekVeri'nin yaptığı gibi kural fonksiyonlarıyla adım adım kurulur; böylece stok, kayıt numaraları
// ve işlem geçmişi kendiliğinden tutarlı olur. Tarihler ziyaret gününe göre kaydırılır.

if (typeof require !== "undefined") Object.assign(globalThis, require("../yardimci.js"), require("./kurallar.js"));

const ORNEK_PERSONEL = [
  { kullaniciAdi: "admin", adSoyad: "Yönetici", telefon: "", rol: "Yönetici", stokYetkisi: false },
  { kullaniciAdi: "emre", adSoyad: "Emre Yılmaz", telefon: "0555 101 01 01", rol: "Teknisyen", stokYetkisi: false },
  { kullaniciAdi: "selin", adSoyad: "Selin Aydın", telefon: "0555 101 01 02", rol: "Teknisyen", stokYetkisi: true },
  { kullaniciAdi: "burak", adSoyad: "Burak Kaya", telefon: "0555 101 01 03", rol: "Teknisyen", stokYetkisi: false },
  { kullaniciAdi: "oguz", adSoyad: "Oğuz Demir", telefon: "0555 101 01 04", rol: "Teknisyen", stokYetkisi: false },
];

// [kod, ad, birim fiyat, stok, kritik seviye]
const ORNEK_PARCALAR = [
  ["IP11-EKR", "iPhone 11 Ekran (Orijinal)", 3250, 6, 2],
  ["IP13-BAT", "iPhone 13 Batarya", 1450, 8, 3],
  ["SM-A54-EKR", "Samsung Galaxy A54 Ekran", 2850, 4, 2],
  ["SM-SOKET", "Samsung Şarj Soketi (Type-C)", 180, 15, 5],
  ["XR12-EKR", "Redmi Note 12 Ekran", 1650, 3, 2],
  ["SSD-500", "Samsung 870 EVO SSD 500 GB", 2100, 10, 3],
  ["RAM-8GB", "Kingston 8 GB DDR4 RAM", 950, 12, 4],
  ["KLV-LNV", "Lenovo Laptop Klavyesi", 850, 3, 2],
  ["TRM-MX4", "Arctic MX-4 Termal Macun", 220, 20, 5],
  ["FAN-HP", "HP Laptop Fanı", 480, 2, 2],
  ["ADP-65W", "65W Laptop Adaptörü", 690, 5, 2],
  ["HDMI-PRT", "Laptop HDMI Portu", 150, 1, 3],
];

// [ad soyad, telefon, e-posta, adres]
const ORNEK_MUSTERILER = [
  ["Ahmet Şahin", "0555 201 11 01", "ahmet.sahin@ornek.com", "Cumhuriyet Mah., Merkez / Düzce"],
  ["Ayşe Kaplan", "0555 201 11 02", "ayse.kaplan@ornek.com", "Kültür Mah., Merkez / Düzce"],
  ["Mehmet Öztürk", "0555 201 11 03", "", "Akçakoca / Düzce"],
  ["Fatma Arslan", "0555 201 11 04", "fatma.arslan@ornek.com", "Gölyaka / Düzce"],
  ["Mustafa Koç", "0555 201 11 05", "", "Cedidiye Mah., Merkez / Düzce"],
  ["Zeynep Doğan", "0555 201 11 06", "zeynep.dogan@ornek.com", "Kaynaşlı / Düzce"],
  ["Hüseyin Aksoy", "0555 201 11 07", "", "Çilimli / Düzce"],
  ["Elif Yıldırım", "0555 201 11 08", "elif.yildirim@ornek.com", "Konuralp, Merkez / Düzce"],
  ["Ali Kılıç", "0555 201 11 09", "", "Gümüşova / Düzce"],
  ["Hatice Çetin", "0555 201 11 10", "", "Cumayeri / Düzce"],
  ["Murat Aslan", "0555 201 11 11", "murat.aslan@ornek.com", "Yörük Mah., Merkez / Düzce"],
  ["Emine Kurt", "0555 201 11 12", "", "Azmimilli Mah., Merkez / Düzce"],
  ["Can Özdemir", "0555 201 11 13", "can.ozdemir@ornek.com", "Konuralp Yerleşkesi, Düzce"],
  ["Deniz Tekin", "0555 201 11 14", "", "Şerefiye Mah., Merkez / Düzce"],
  ["Okan Polat", "0555 201 11 15", "", "Akçakoca / Düzce"],
];

// Teknisyeni boş olan kayıt henüz kimseye atanmamıştır. Parçalar "kod" ya da "kod*adet" biçiminde yazılır.
const ORNEK_KAYITLAR = [
  { musteri: "Ahmet Şahin", teknisyen: "emre", cihaz: "iPhone 11", seriNo: "356789104455221", sorun: "Ekran kırık, dokunmatik çalışmıyor.", aksesuarlar: "Kılıf",
    yapilanIslem: "Ekran değiştirildi, dokunmatik ve Face ID test edildi.", durum: "Teslim edildi", iscilik: 500, odendi: true, parcalar: ["IP11-EKR"],
    notlar: ["Müşteri arandı, cihazın hazır olduğu bildirildi."] },
  { musteri: "Ayşe Kaplan", teknisyen: "burak", cihaz: "Lenovo IdeaPad 3", seriNo: "PF3K8Z21", sorun: "Çok ısınıyor, kendi kendine kapanıyor.", aksesuarlar: "Adaptör",
    yapilanIslem: "Fan ve soğutucu temizlendi, termal macun yenilendi.", durum: "Teslim edildi", iscilik: 600, odendi: true, parcalar: ["TRM-MX4"], notlar: [] },
  { musteri: "Mehmet Öztürk", teknisyen: "emre", cihaz: "Samsung Galaxy A54", seriNo: "R58T30XK2LM", sorun: "Şarj olmuyor.", aksesuarlar: "",
    yapilanIslem: "Şarj soketi değiştirildi.", durum: "Tamamlandı", iscilik: 350, odendi: false, parcalar: ["SM-SOKET"],
    notlar: ["Müşteri cuma günü gelip alacak."] },
  { musteri: "Fatma Arslan", teknisyen: "burak", cihaz: "HP Pavilion 15", seriNo: "5CD1234XYZ", sorun: "Açılıyor ama çok yavaş çalışıyor.", aksesuarlar: "Adaptör, çanta",
    yapilanIslem: "SSD takıldı, RAM 16 GB'a çıkarıldı, Windows kuruldu ve veriler aktarıldı.", durum: "Teslim edildi", iscilik: 750, odendi: true,
    parcalar: ["SSD-500", "RAM-8GB"], notlar: ["Müşteri yedeklenecek klasörleri listeledi: Masaüstü ve Belgeler."] },
  { musteri: "Mustafa Koç", teknisyen: "selin", cihaz: "iPhone 13", seriNo: "353912110987654", sorun: "Batarya çabuk bitiyor, pil sağlığı %72.", aksesuarlar: "",
    yapilanIslem: "Batarya değiştirildi.", durum: "Teslim edildi", iscilik: 400, odendi: false, parcalar: ["IP13-BAT"],
    notlar: ["Ödeme ay sonunda yapılacak."] },
  { musteri: "Zeynep Doğan", teknisyen: "emre", cihaz: "Redmi Note 12", seriNo: "86542301239876", sorun: "Düştü, ekranda çizgiler var.", aksesuarlar: "Kılıf",
    yapilanIslem: "", durum: "Devam ediyor", iscilik: 300, odendi: false, parcalar: ["XR12-EKR"], notlar: ["Parça geldi, montaj yapılıyor."] },
  { musteri: "Hüseyin Aksoy", teknisyen: "burak", cihaz: "Casper Excalibur G770", seriNo: "G770-2203-1188", sorun: "Oyun açarken mavi ekran veriyor.", aksesuarlar: "Adaptör",
    yapilanIslem: "", durum: "Devam ediyor", iscilik: 0, odendi: false, parcalar: [], notlar: ["Bellek testi yapılıyor."] },
  { musteri: "Elif Yıldırım", teknisyen: "", cihaz: "Samsung Galaxy S21", seriNo: "R5CR20ABC12", sorun: "Kamera bulanık çekiyor.", aksesuarlar: "",
    yapilanIslem: "", durum: "Beklemede", iscilik: 0, odendi: false, parcalar: [], notlar: ["Ön kamera mı arka kamera mı olduğu müşteriye soruldu."] },
  { musteri: "Ali Kılıç", teknisyen: "selin", cihaz: "Lenovo ThinkPad E14", seriNo: "PF2ABC34", sorun: "Klavyeye çay döküldü, bazı tuşlar basmıyor.", aksesuarlar: "Adaptör",
    yapilanIslem: "Klavye değiştirildi, anakart temizlendi.", durum: "Tamamlandı", iscilik: 450, odendi: false, parcalar: ["KLV-LNV"], notlar: [] },
  { musteri: "Hatice Çetin", teknisyen: "oguz", cihaz: "HP 250 G8", seriNo: "5CG0987ABC", sorun: "Fan çok ses yapıyor.", aksesuarlar: "",
    yapilanIslem: "Fan değiştirildi.", durum: "Teslim edildi", iscilik: 300, odendi: true, parcalar: ["FAN-HP"], notlar: [] },
  { musteri: "Murat Aslan", teknisyen: "oguz", cihaz: "Asus VivoBook 15", seriNo: "M1NRKD012345", sorun: "Adaptör bozuldu, şarj olmuyor.", aksesuarlar: "",
    yapilanIslem: "Yeni adaptör verildi, şarj test edildi.", durum: "Teslim edildi", iscilik: 0, odendi: true, parcalar: ["ADP-65W"], notlar: [] },
  { musteri: "Emine Kurt", teknisyen: "emre", cihaz: "iPhone 11", seriNo: "356789109988776", sorun: "Ekran kırık.", aksesuarlar: "Kılıf, şarj kablosu",
    yapilanIslem: "", durum: "Devam ediyor", iscilik: 500, odendi: false, parcalar: ["IP11-EKR"], notlar: [] },
  { musteri: "Can Özdemir", teknisyen: "", cihaz: "MSI Modern 14", seriNo: "K2104N0012345", sorun: "HDMI çıkışı görüntü vermiyor.", aksesuarlar: "Adaptör",
    yapilanIslem: "", durum: "Beklemede", iscilik: 0, odendi: false, parcalar: [], notlar: ["Stokta HDMI portu az, sipariş edildi."] },
  { musteri: "Deniz Tekin", teknisyen: "selin", cihaz: "Samsung Galaxy A54", seriNo: "R58T30AB9QW", sorun: "Ekran ara ara kararıyor.", aksesuarlar: "",
    yapilanIslem: "Ekran değiştirildi.", durum: "Tamamlandı", iscilik: 400, odendi: false, parcalar: ["SM-A54-EKR"], notlar: [] },
  { musteri: "Okan Polat", teknisyen: "burak", cihaz: "Toshiba Satellite C55", seriNo: "1F123456Q", sorun: "Hiç açılmıyor.", aksesuarlar: "Adaptör",
    yapilanIslem: "Anakart arızası tespit edildi; onarım ekonomik değil.", durum: "İptal edildi", iscilik: 0, odendi: false, parcalar: [],
    notlar: ["Müşteri onarım istemedi, cihaz iade edilecek."] },
  { musteri: "Ahmet Şahin", teknisyen: "", cihaz: "Lenovo Tab M10", seriNo: "HA1B2C3D", sorun: "Şarj soketi gevşek.", aksesuarlar: "",
    yapilanIslem: "", durum: "Beklemede", iscilik: 0, odendi: false, parcalar: [], notlar: [] },
  { musteri: "Ayşe Kaplan", teknisyen: "selin", cihaz: "iPhone 13", seriNo: "353912119876543", sorun: "Batarya şişti.", aksesuarlar: "",
    yapilanIslem: "Batarya değiştirildi.", durum: "Teslim edildi", iscilik: 400, odendi: true, parcalar: ["IP13-BAT"], notlar: [] },
  { musteri: "Fatma Arslan", teknisyen: "emre", cihaz: "Samsung Galaxy A54", seriNo: "R58T30CD7ZX", sorun: "Şarj kablosu takılınca gevşek duruyor.", aksesuarlar: "",
    yapilanIslem: "", durum: "Devam ediyor", iscilik: 350, odendi: false, parcalar: ["SM-SOKET"], notlar: [] },
  { musteri: "Mehmet Öztürk", teknisyen: "burak", cihaz: "HP Pavilion 15", seriNo: "5CD5678QWE", sorun: "Bellek yetersiz, programlar donuyor.", aksesuarlar: "",
    yapilanIslem: "RAM 8 GB'tan 24 GB'a çıkarıldı.", durum: "Teslim edildi", iscilik: 200, odendi: true, parcalar: ["RAM-8GB*2"], notlar: [] },
  { musteri: "Zeynep Doğan", teknisyen: "oguz", cihaz: "Casper Nirvana C350", seriNo: "C350-1911-7744", sorun: "Windows açılmıyor.", aksesuarlar: "Adaptör",
    yapilanIslem: "Windows yeniden kuruldu, sürücüler yüklendi.", durum: "Tamamlandı", iscilik: 400, odendi: false, parcalar: [], notlar: [] },
];

const SAAT = 3600 * 1000;

// Kayıt son durumuna gerçekteki gibi adım adım gelir.
function durumAdimlari(sonDurum) {
  if (sonDurum === "Devam ediyor") return ["Devam ediyor"];
  if (sonDurum === "Tamamlandı") return ["Devam ediyor", "Tamamlandı"];
  if (sonDurum === "Teslim edildi") return ["Devam ediyor", "Tamamlandı", "Teslim edildi"];
  if (sonDurum === "İptal edildi") return ["İptal edildi"];
  return [];
}

// i. kaydın açılış zamanı: ilk 18 kayıt 28 gün öncesinden düne yayılır, son ikisi bugün açılır.
function acilisZamani(i, toplam, bugun) {
  const bas = gunBasi(bugun);
  if (i >= toplam - 2) {
    const oran = i === toplam - 2 ? 0.3 : 0.5;
    return new Date(bas.getTime() + (bugun - bas) * oran);
  }
  const gunOnce = 28 - Math.floor((i * 27) / (toplam - 3));
  return new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() - gunOnce, 9, (i % 4) * 50);
}

function demoVerisiniOlustur(bugun) {
  const durum = {
    isletmeAdi: "Düzce Bilişim",
    yil: bugun.getFullYear(),
    sonNo: 0,
    sonId: 0,
    personel: ORNEK_PERSONEL.map((p) => ({ ...p, aktifMi: true })),
    parcalar: ORNEK_PARCALAR.map(([kod, ad, birimFiyat, stokAdedi, kritikSeviye], i) =>
      ({ id: "p" + (i + 1), kod, ad, birimFiyat, stokAdedi, kritikSeviye })),
    musteriler: [],
    kayitlar: [],
  };
  for (const [adSoyad, telefon, email, adres] of ORNEK_MUSTERILER) musteriEkle(durum, { adSoyad, telefon, email, adres });

  ORNEK_KAYITLAR.forEach((ornek, i) => {
    // İşlemleri kayda atanan teknisyen yapar; atanmamış kaydı yönetici açar.
    const kim = ornek.teknisyen || "admin";
    const adimlar = durumAdimlari(ornek.durum);
    const acilis = acilisZamani(i, ORNEK_KAYITLAR.length, bugun);
    const olaySayisi = ornek.parcalar.length + adimlar.length + ornek.notlar.length;
    const aralik = Math.min(4 * SAAT, (bugun - acilis) / (olaySayisi + 1));
    let sira = 0;
    const sonraki = () => new Date(acilis.getTime() + ++sira * aralik);

    const musteri = durum.musteriler.find((m) => m.adSoyad === ornek.musteri);
    const { kayit } = kayitAc(durum, {
      musteriId: musteri.id, teknisyenKullaniciAdi: ornek.teknisyen, cihaz: ornek.cihaz,
      seriNo: ornek.seriNo, sorun: ornek.sorun, aksesuarlar: ornek.aksesuarlar,
    }, kim, acilis);

    // Parçalar teslimden önce eklenir; teslim edilmiş kayda parça eklenemez.
    for (const yazi of ornek.parcalar) {
      const [kod, adet] = yazi.split("*");
      const parca = durum.parcalar.find((p) => p.kod === kod);
      parcaEkle(durum, kayit.id, parca.id, Number(adet || 1), kim, sonraki());
    }

    for (const adim of adimlar) {
      if (adim === "Teslim edildi") {
        teslimEt(durum, kayit.id, { yapilanIslem: ornek.yapilanIslem, iscilikUcreti: ornek.iscilik, odendiMi: ornek.odendi, imza: null }, kim, sonraki());
      } else {
        durumDegistir(durum, kayit.id, adim, kim, sonraki());
      }
    }
    // Teslim edilmemiş kayıtlarda yapılan işlem ve ücret örnek veriden doğrudan yazılır.
    if (ornek.durum !== "Teslim edildi") {
      kayit.yapilanIslem = ornek.yapilanIslem;
      kayit.iscilikUcreti = ornek.iscilik;
      kayit.odendiMi = ornek.odendi;
    }

    for (const metin of ornek.notlar) notEkle(durum, kayit.id, metin, kim, sonraki());
  });

  // Oğuz işten ayrılmış gibi pasif yapılır: eski kayıtlarında adı kalır, yeni iş atanamaz.
  durum.personel.find((p) => p.kullaniciAdi === "oguz").aktifMi = false;
  return durum;
}

if (typeof module !== "undefined") module.exports = { demoVerisiniOlustur };
