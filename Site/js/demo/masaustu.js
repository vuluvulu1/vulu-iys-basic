// Canlı demonun masaüstü programı görünümü: menü, sayfalar ve pencereler.
// Ekranın durumu masaustuEkrani'nda, veriler demo.js'teki demoDurumu'ndadır. Masaüstünde giriş yapan yöneticidir.

if (typeof require !== "undefined") Object.assign(globalThis, require("../yardimci.js"), require("./kurallar.js"));

const MASAUSTU_KULLANICI = "admin";

const MASAUSTU_SAYFALARI = [
  ["ozet", "Özet"],
  ["musteriler", "Müşteriler"],
  ["kayitlar", "Servis kayıtları"],
  ["stok", "Stok"],
  ["personel", "Personel"],
  ["raporlar", "Raporlar"],
];

const RAPOR_DONEMLERI = ["Bu ay", "Son 30 gün", "Bu yıl"];

var masaustuEkrani = null;

function acikMi(kayit) {
  return kayit.durum === "Beklemede" || kayit.durum === "Devam ediyor";
}

function enYeniAcikKayitId() {
  const kayitlar = kayitAra(demoDurumu, "", "Tümü");
  const acik = kayitlar.find(acikMi) || kayitlar[0];
  return acik ? acik.id : null;
}

function masaustuSifirla() {
  masaustuEkrani = {
    sayfa: "kayitlar",
    seciliKayitId: enYeniAcikKayitId(),
    arama: "",
    filtre: "Tümü",
    pencere: null,
    bilgi: "",
    musteriArama: "",
    raporDonemi: "Bu ay",
  };
}

function seciliKayit() {
  return demoDurumu.kayitlar.find((k) => k.id === masaustuEkrani.seciliKayitId) || null;
}

function kisaTeknisyenAdi(kayit) {
  return kayit.teknisyenAdi ? kayit.teknisyenAdi.split(" ")[0] : "Atanmadı";
}

// ---------- Eylemler ----------

function masaustuEylem(eylem, oge) {
  const e = masaustuEkrani;
  const kayit = seciliKayit();
  switch (eylem) {
    case "sayfa":
      e.sayfa = oge.dataset.sayfa;
      e.bilgi = "";
      e.pencere = null;
      break;
    case "filtre":
      e.filtre = oge.dataset.filtre;
      break;
    case "kayit-sec":
      e.seciliKayitId = oge.dataset.id;
      e.sayfa = "kayitlar";
      e.bilgi = "";
      e.detayaKaydir = true;
      break;
    case "donem":
      e.raporDonemi = oge.dataset.donem;
      break;
    case "pencere": {
      // Yeni kayıt penceresinden müşteri eklemeye geçerken yazılanlar kaybolmasın.
      const form = oge.closest("form");
      const onceki = e.pencere && form ? { tur: e.pencere.tur, veri: formVerisi(form) } : null;
      e.pencere = { tur: oge.dataset.pencere, kayitId: kayit ? kayit.id : null, hata: "", veri: {}, onceki: onceki };
      e.bilgi = "";
      break;
    }
    case "pencere-kapat":
      if (e.pencere && e.pencere.onceki) {
        e.pencere = { tur: e.pencere.onceki.tur, kayitId: e.pencere.kayitId, hata: "", veri: e.pencere.onceki.veri };
      } else {
        e.pencere = null;
      }
      break;
    case "parca-cikar": {
      const hata = parcaCikar(demoDurumu, kayit.id, oge.dataset.id, MASAUSTU_KULLANICI, new Date());
      e.bilgi = hata || "Parça çıkarıldı; stoğa geri döndü.";
      break;
    }
  }
}

function masaustuGirisi(ad, deger) {
  if (ad === "arama") masaustuEkrani.arama = deger;
  if (ad === "musteri-arama") masaustuEkrani.musteriArama = deger;
}

function masaustuFormu(tur, veri) {
  const e = masaustuEkrani;
  const p = e.pencere;
  const zaman = new Date();
  let hata = null;
  let bilgi = "";

  if (tur === "yeni-kayit") {
    const sonuc = kayitAc(demoDurumu, {
      musteriId: veri.musteriId, teknisyenKullaniciAdi: veri.teknisyen, cihaz: veri.cihaz,
      seriNo: veri.seriNo, sorun: veri.sorun, aksesuarlar: veri.aksesuarlar,
    }, MASAUSTU_KULLANICI, zaman);
    hata = sonuc.hata;
    if (!hata) {
      e.seciliKayitId = sonuc.kayit.id;
      e.filtre = "Tümü";
      e.arama = "";
      bilgi = sonuc.kayit.no + " numaralı kayıt açıldı.";
    }
  } else if (tur === "yeni-musteri") {
    const sonuc = musteriEkle(demoDurumu, veri);
    hata = sonuc.hata;
    if (!hata && p.onceki) {
      // Yeni kayıt penceresine, yeni müşteri seçili olarak dönülür.
      e.pencere = { tur: p.onceki.tur, kayitId: p.kayitId, hata: "", veri: { ...p.onceki.veri, musteriId: sonuc.musteri.id } };
      return;
    }
    if (!hata) bilgi = sonuc.musteri.adSoyad + " eklendi.";
  } else if (tur === "parca-ekle") {
    hata = parcaEkle(demoDurumu, p.kayitId, veri.parcaId, veri.adet, MASAUSTU_KULLANICI, zaman);
    if (!hata) bilgi = "Parça eklendi; stoktan düştü.";
  } else if (tur === "durum") {
    hata = durumDegistir(demoDurumu, p.kayitId, veri.durum, MASAUSTU_KULLANICI, zaman);
    if (!hata) bilgi = "Durum değişti; geçmişe yazıldı.";
  } else if (tur === "not") {
    hata = notEkle(demoDurumu, p.kayitId, veri.metin, MASAUSTU_KULLANICI, zaman);
    if (!hata) bilgi = "Not eklendi.";
  } else if (tur === "teslim") {
    hata = teslimEt(demoDurumu, p.kayitId, {
      yapilanIslem: veri.yapilanIslem, iscilikUcreti: veri.iscilikUcreti, odendiMi: veri.odendiMi, imza: null,
    }, MASAUSTU_KULLANICI, zaman);
    if (!hata) bilgi = "Kayıt teslim edildi; geçmişe yazıldı.";
  }

  if (hata) {
    p.hata = hata;
    p.veri = veri;
  } else {
    e.pencere = null;
    e.bilgi = bilgi;
  }
}

// ---------- Çizim ----------

function masaustuCiz(kok) {
  const e = masaustuEkrani;
  const menu = MASAUSTU_SAYFALARI.map(([ad, etiket]) =>
    '<button type="button" class="program-menu-dugmesi" data-eylem="sayfa" data-sayfa="' + ad + '" data-odak="menu-' + ad + '"' +
    (e.sayfa === ad ? ' aria-current="page"' : "") + ">" + etiket + "</button>").join("");

  kok.innerHTML =
    '<div class="program-penceresi">' +
    '<div class="program-baslik-cubugu"><span>' + kacis(demoDurumu.isletmeAdi) + ' · vulu İYS</span><span aria-hidden="true" class="pencere-simgeleri">–□×</span></div>' +
    '<div class="program-govdesi">' +
    '<nav class="program-menusu" aria-label="Program menüsü">' +
    '<div class="program-isletme">' + kacis(demoDurumu.isletmeAdi) + "</div>" + menu +
    '<p class="program-kullanici">Hoş geldin, Yönetici (Yönetici)</p>' +
    "</nav>" +
    '<div class="program-icerigi">' + sayfaHtml() + "</div>" +
    "</div></div>" +
    masaustuPencereHtml();

  // Dar ekranda kayıt ayrıntısı listenin altında kalır; seçilince oraya kaydırılır.
  if (e.detayaKaydir) {
    e.detayaKaydir = false;
    const detay = kok.querySelector(".kayit-detayi");
    if (detay && window.matchMedia("(max-width: 720px)").matches) detay.scrollIntoView({ block: "start" });
  }
}

function sayfaHtml() {
  switch (masaustuEkrani.sayfa) {
    case "ozet": return ozetSayfasi();
    case "musteriler": return musterilerSayfasi();
    case "stok": return stokSayfasi();
    case "personel": return personelSayfasi();
    case "raporlar": return raporlarSayfasi();
    default: return kayitlarSayfasi();
  }
}

function bilgiSatiri() {
  return '<p class="program-bilgisi" role="status">' + kacis(masaustuEkrani.bilgi) + "</p>";
}

function sayfaBasligi(baslik, dugme) {
  return '<div class="sayfa-basligi"><h2>' + baslik + "</h2>" + (dugme || "") + "</div>";
}

function ozetSayfasi() {
  const o = ozet(demoDurumu, new Date());
  const kart = (baslik, deger) => '<div class="ozet-karti"><span>' + baslik + "</span><strong>" + deger + "</strong></div>";
  const sonKayitlar = kayitAra(demoDurumu, "", "Tümü").slice(0, 5).map((k) =>
    '<li><button type="button" class="kayit-no" data-eylem="kayit-sec" data-id="' + kacis(k.id) + '" data-odak="ozet-' + kacis(k.id) + '">' + kacis(k.no) + "</button>" +
    "<span>" + kacis(k.cihaz) + ' · <span class="soluk">' + kacis(k.musteriAdi) + "</span></span>" + durumRozeti(k.durum) + "</li>").join("");
  return sayfaBasligi("Özet") +
    '<p class="soluk">Bugünün özeti</p>' +
    '<div class="ozet-kartlari">' +
    kart("Açık iş", o.acikIs) + kart("Teslim bekleyen", o.teslimBekleyen) + kart("Bugün açılan", o.bugunAcilan) +
    kart("Kritik stoktaki parça", o.kritikStok) + kart("Ödenmemiş tutar (teslim edilenler)", para(o.odenmemisTutar)) +
    "</div>" +
    '<h3 class="ara-baslik">Son kayıtlar</h3><ul class="son-kayitlar">' + sonKayitlar + "</ul>";
}

function kayitlarSayfasi() {
  const e = masaustuEkrani;
  const d = demoDurumu;
  const sayilar = { "Tümü": d.kayitlar.length };
  for (const durum of SERVIS_DURUMLARI) sayilar[durum] = d.kayitlar.filter((k) => k.durum === durum).length;

  const filtreler = ["Tümü"].concat(SERVIS_DURUMLARI).map((f) =>
    '<button type="button" class="suzgec" data-eylem="filtre" data-filtre="' + kacis(f) + '" data-odak="filtre-' + kacis(f) + '" aria-pressed="' + (e.filtre === f) + '">' +
    kacis(f) + " · " + sayilar[f] + "</button>").join("");

  const liste = kayitAra(d, e.arama, e.filtre);
  const satirlar = liste.map((k) => {
    const secili = k.id === e.seciliKayitId;
    return '<tr class="' + (secili ? "secili" : "") + '">' +
      '<td><button type="button" class="kayit-no" data-eylem="kayit-sec" data-id="' + kacis(k.id) + '" data-odak="kayit-' + kacis(k.id) + '"' +
      (secili ? ' aria-current="true"' : "") + ">" + kacis(k.no) + "</button></td>" +
      '<td class="musteri-hucresi">' + kacis(k.musteriAdi) + "</td>" +
      '<td class="cihaz-hucresi">' + kacis(k.cihaz) + "</td>" +
      '<td class="soluk">' + kacis(kisaTeknisyenAdi(k)) + "</td>" +
      '<td class="durum-hucresi">' + durumRozeti(k.durum) + "</td>" +
      '<td class="sayi">' + para(toplamTutar(k)) + "</td></tr>";
  }).join("");

  const tablo = liste.length === 0
    ? '<p class="bos-liste">Bu aramaya uyan kayıt yok.</p>'
    : '<div class="tablo-kutusu"><table class="program-tablosu kayit-tablosu">' +
      '<thead><tr><th scope="col">Kayıt no</th><th scope="col">Müşteri</th><th scope="col">Cihaz</th><th scope="col">Teknisyen</th><th scope="col">Durum</th><th scope="col" class="sayi">Tutar</th></tr></thead>' +
      "<tbody>" + satirlar + "</tbody></table></div>";

  const kayit = seciliKayit();
  return '<div class="kayitlar-duzeni"><div class="kayit-listesi">' +
    sayfaBasligi("Servis kayıtları", '<button type="button" class="dugme dugme-ana dugme-kucuk" data-eylem="pencere" data-pencere="yeni-kayit" data-odak="yeni-kayit">+ Yeni kayıt</button>') +
    '<input type="search" class="girdi arama-kutusu" aria-label="Kayıt ara" placeholder="Kayıt no, müşteri, cihaz ya da telefon" data-giris="arama" data-odak="arama" value="' + kacis(e.arama) + '">' +
    '<div class="suzgecler" role="group" aria-label="Duruma göre süz">' + filtreler + "</div>" +
    tablo + "</div>" +
    (kayit ? kayitDetayi(kayit) : '<aside class="kayit-detayi" aria-label="Seçili kayıt"><p class="soluk">Bir kayıt seçin.</p>' + bilgiSatiri() + "</aside>") +
    "</div>";
}

function kayitDetayi(k) {
  const kapali = k.durum === "Teslim edildi" || k.durum === "İptal edildi";
  const parcalar = k.parcalar.length === 0 ? "Yok" : '<ul class="parca-listesi">' + k.parcalar.map((s) =>
    "<li><span>" + kacis(s.ad) + " × " + s.adet + "</span>" +
    '<span class="parca-sag">' + para(s.adet * s.birimFiyat) +
    '<button type="button" class="dugme-mini" data-eylem="parca-cikar" data-id="' + kacis(s.id) + '" aria-label="' + kacis(s.ad) + ' parçasını çıkar">Çıkar</button></span></li>').join("") + "</ul>";
  const dugme = (pencere, yazi, ek) =>
    '<button type="button" class="dugme dugme-cizgili dugme-kucuk" data-eylem="pencere" data-pencere="' + pencere + '" data-odak="detay-' + pencere + '"' + (ek || "") + ">" + yazi + "</button>";
  const gecmis = k.gecmis.map((g) =>
    '<li><div class="soluk-2">' + tarihSaat(g.tarih) + " · " + kacis(g.adSoyad) + "</div><div>" + kacis(g.aciklama) + "</div>" + fotograflarHtml(g.fotograflar) + "</li>").join("");

  return '<aside class="kayit-detayi" aria-label="Seçili kayıt">' +
    '<div class="detay-ust"><span class="detay-no">' + kacis(k.no) + "</span>" + durumRozeti(k.durum) + "</div>" +
    '<div class="detay-cihaz">' + kacis(k.cihaz) + ' · <span class="soluk">' + kacis(k.musteriAdi) + "</span></div>" +
    '<div class="soluk-2 detay-kucuk">' + kacis(k.musteriTelefon || "Telefon yok") + " · Seri no " + kacis(k.seriNo || "-") + "</div>" +
    '<dl class="detay-bilgileri">' +
    "<dt>Şikâyet</dt><dd>" + kacis(k.sorun) + "</dd>" +
    "<dt>Yanında</dt><dd>" + kacis(k.aksesuarlar || "Yok") + "</dd>" +
    "<dt>Yapılan</dt><dd>" + kacis(k.yapilanIslem || "Henüz yazılmadı") + "</dd>" +
    "<dt>Parçalar</dt><dd>" + parcalar + "</dd>" +
    "<dt>Teknisyen</dt><dd>" + kacis(k.teknisyenAdi || "Atanmadı") + "</dd>" +
    "<dt>Tutar</dt><dd><strong>" + para(toplamTutar(k)) + '</strong> <span class="soluk-2">· ' + (k.odendiMi ? "Ödendi" : "Ödenmedi") + "</span></dd>" +
    "</dl>" +
    '<div class="detay-dugmeleri">' +
    dugme("durum", "Durum değiştir") +
    dugme("parca-ekle", "Parça ekle", kapali ? " disabled" : "") +
    dugme("not", "Not ekle") +
    dugme("whatsapp", "WhatsApp ile bildir") +
    dugme("kabul-formu", "Kabul formu") +
    (k.durum === "Teslim edildi" ? dugme("teslim-formu", "Teslim formu") : "") +
    '<button type="button" class="dugme dugme-ana dugme-kucuk" data-eylem="pencere" data-pencere="teslim" data-odak="detay-teslim"' +
    (k.durum === "Teslim edildi" ? " disabled" : "") + ">Teslim et</button>" +
    "</div>" +
    (kapali ? '<p class="soluk-2 detay-kucuk">Teslim edilmiş ya da iptal edilmiş kayda parça eklenemez.</p>' : "") +
    bilgiSatiri() +
    '<h3 class="ara-baslik">İşlem geçmişi</h3><ol class="gecmis-listesi">' + gecmis + "</ol>" +
    "</aside>";
}

function musterilerSayfasi() {
  const e = masaustuEkrani;
  const liste = musteriAra(demoDurumu, e.musteriArama);
  const kayitSayisi = (m) => demoDurumu.kayitlar.filter((k) => k.musteriId === m.id).length;
  const satirlar = liste.map((m) =>
    "<tr><td>" + kacis(m.adSoyad) + "</td><td>" + kacis(m.telefon || "-") + "</td><td>" + kacis(m.email || "-") + "</td><td>" + kacis(m.adres || "-") + '</td><td class="sayi">' + kayitSayisi(m) + "</td></tr>").join("");
  return sayfaBasligi("Müşteriler", '<button type="button" class="dugme dugme-ana dugme-kucuk" data-eylem="pencere" data-pencere="yeni-musteri" data-odak="yeni-musteri">+ Yeni müşteri</button>') +
    '<input type="search" class="girdi arama-kutusu" aria-label="Müşteri ara" placeholder="Ad soyad ya da telefon" data-giris="musteri-arama" data-odak="musteri-arama" value="' + kacis(e.musteriArama) + '">' +
    bilgiSatiri() +
    (liste.length === 0 ? '<p class="bos-liste">Bu aramaya uyan müşteri yok.</p>'
      : '<div class="tablo-kutusu"><table class="program-tablosu"><thead><tr><th scope="col">Ad soyad</th><th scope="col">Telefon</th><th scope="col">E-posta</th><th scope="col">Adres</th><th scope="col" class="sayi">Kayıt</th></tr></thead><tbody>' + satirlar + "</tbody></table></div>");
}

function stokSayfasi() {
  const satirlar = demoDurumu.parcalar.map((p) => {
    const kritik = p.stokAdedi <= p.kritikSeviye;
    return '<tr class="' + (kritik ? "kritik-satir" : "") + '"><td>' + kacis(p.kod) + "</td><td>" + kacis(p.ad) + '</td><td class="sayi">' + para(p.birimFiyat) + "</td>" +
      '<td class="sayi stok-adedi">' + p.stokAdedi + '</td><td class="sayi">' + p.kritikSeviye + "</td>" +
      "<td>" + (kritik ? '<span class="kritik-etiketi">Kritik</span>' : "") + "</td></tr>";
  }).join("");
  return sayfaBasligi("Stok") +
    '<p class="soluk">Stoğu kritik seviyeye inen parçalar işaretlidir. Kayda eklenen parça stoktan düşer, çıkarılınca geri döner.</p>' +
    '<div class="tablo-kutusu"><table class="program-tablosu"><thead><tr><th scope="col">Kod</th><th scope="col">Parça</th><th scope="col" class="sayi">Birim fiyat</th><th scope="col" class="sayi">Stok</th><th scope="col" class="sayi">Kritik seviye</th><th scope="col">Durum</th></tr></thead><tbody>' +
    satirlar + "</tbody></table></div>";
}

function personelSayfasi() {
  const satirlar = demoDurumu.personel.filter((p) => p.aktifMi).map((p) =>
    "<tr><td>" + kacis(p.adSoyad) + "</td><td>" + kacis(p.kullaniciAdi) + "</td><td>" + kacis(p.rol) + "</td><td>" + kacis(p.telefon || "-") + "</td><td>" +
    (p.rol === "Yönetici" || p.stokYetkisi ? "Var" : "Yok") + "</td></tr>").join("");
  return sayfaBasligi("Personel") +
    '<p class="soluk">Demoda personel yalnızca görüntülenir.</p>' +
    '<div class="tablo-kutusu"><table class="program-tablosu"><thead><tr><th scope="col">Ad soyad</th><th scope="col">Kullanıcı adı</th><th scope="col">Rol</th><th scope="col">Telefon</th><th scope="col">Stok yetkisi</th></tr></thead><tbody>' +
    satirlar + "</tbody></table></div>";
}

// Dönemin başlangıcı ve bitişi; bitiş günü dahil değildir.
function raporAraligi(donem, bugun) {
  if (donem === "Bu yıl") return [new Date(bugun.getFullYear(), 0, 1), new Date(bugun.getFullYear() + 1, 0, 1)];
  if (donem === "Son 30 gün") {
    return [new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - 29), new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + 1)];
  }
  return [new Date(bugun.getFullYear(), bugun.getMonth(), 1), new Date(bugun.getFullYear(), bugun.getMonth() + 1, 1)];
}

function raporlarSayfasi() {
  const e = masaustuEkrani;
  const [bas, bit] = raporAraligi(e.raporDonemi, new Date());
  const r = rapor(demoDurumu, bas, bit);
  const donemler = RAPOR_DONEMLERI.map((d) =>
    '<button type="button" class="suzgec" data-eylem="donem" data-donem="' + kacis(d) + '" data-odak="donem-' + kacis(d) + '" aria-pressed="' + (e.raporDonemi === d) + '">' + kacis(d) + "</button>").join("");
  const kart = (baslik, deger) => '<div class="ozet-karti"><span>' + baslik + "</span><strong>" + deger + "</strong></div>";
  const teknisyenler = r.teknisyenler.map((t) => "<tr><td>" + kacis(t.teknisyenAdi) + '</td><td class="sayi">' + t.isSayisi + '</td><td class="sayi">' + para(t.tutar) + "</td></tr>").join("");
  const parcalar = r.enCokKullanilanParcalar.map((p) => "<tr><td>" + kacis(p.parcaAdi) + '</td><td class="sayi">' + p.adet + "</td></tr>").join("");
  const sonGun = new Date(bit.getTime() - 1);
  return sayfaBasligi("Raporlar") +
    '<div class="suzgecler" role="group" aria-label="Rapor dönemi">' + donemler + "</div>" +
    '<p class="soluk-2">' + tarihSaat(bas).slice(0, 10) + " – " + tarihSaat(sonGun).slice(0, 10) + "</p>" +
    '<div class="ozet-kartlari">' +
    kart("Açılan iş", r.acilanIs) + kart("Tamamlanan iş", r.tamamlananIs) + kart("İptal edilen iş", r.iptalEdilenIs) +
    kart("Toplam tutar", para(r.toplamTutar)) + kart("Tahsil edilen", para(r.tahsilEdilen)) +
    "</div>" +
    '<div class="rapor-tablolari">' +
    '<div><h3 class="ara-baslik">Teknisyen başına iş</h3>' +
    (teknisyenler ? '<div class="tablo-kutusu"><table class="program-tablosu dar-tablo"><thead><tr><th scope="col">Teknisyen</th><th scope="col" class="sayi">İş</th><th scope="col" class="sayi">Tutar</th></tr></thead><tbody>' + teknisyenler + "</tbody></table></div>"
      : '<p class="bos-liste">Bu dönemde iş yok.</p>') + "</div>" +
    '<div><h3 class="ara-baslik">En çok kullanılan parçalar</h3>' +
    (parcalar ? '<div class="tablo-kutusu"><table class="program-tablosu dar-tablo"><thead><tr><th scope="col">Parça</th><th scope="col" class="sayi">Adet</th></tr></thead><tbody>' + parcalar + "</tbody></table></div>"
      : '<p class="bos-liste">Bu dönemde parça kullanılmadı.</p>') + "</div>" +
    "</div>";
}

// ---------- Pencereler ----------

function masaustuPencereHtml() {
  const p = masaustuEkrani.pencere;
  if (!p) return "";
  const k = demoDurumu.kayitlar.find((x) => x.id === p.kayitId) || null;
  const v = p.veri || {};
  const anahtar = p.tur + ":" + (p.kayitId || "");

  if (p.tur === "yeni-kayit") {
    const musteriler = musteriAra(demoDurumu, "").map((m) => [m.id, m.adSoyad + (m.telefon ? " · " + m.telefon : "")]);
    const teknisyenler = [["", "Atanmadı"]].concat(demoDurumu.personel.filter((x) => x.aktifMi && x.rol === "Teknisyen").map((x) => [x.kullaniciAdi, x.adSoyad]));
    return pencereCiz({
      anahtar, baslik: "Yeni servis kaydı", form: "yeni-kayit", hata: p.hata,
      govde: secimAlani("Müşteri", "musteriId", musteriler, v.musteriId) +
        '<button type="button" class="dugme-baglanti" data-eylem="pencere" data-pencere="yeni-musteri">+ Listede yoksa yeni müşteri ekle</button>' +
        girdiAlani("Cihaz", "cihaz", v.cihaz, 'placeholder="Örn. iPhone 11"') +
        girdiAlani("Seri no / IMEI", "seriNo", v.seriNo) +
        girdiAlani("Yanında gelenler", "aksesuarlar", v.aksesuarlar, 'placeholder="Örn. kılıf, şarj aleti"') +
        metinAlani("Şikâyet", "sorun", v.sorun) +
        secimAlani("Teknisyen", "teknisyen", teknisyenler, v.teknisyen || ""),
    });
  }
  if (p.tur === "yeni-musteri") {
    return pencereCiz({
      anahtar, baslik: "Yeni müşteri", form: "yeni-musteri", hata: p.hata,
      govde: girdiAlani("Ad soyad", "adSoyad", v.adSoyad, 'autocomplete="off"') +
        girdiAlani("Telefon", "telefon", v.telefon, 'inputmode="tel" autocomplete="off"') +
        girdiAlani("E-posta", "email", v.email, 'type="email" autocomplete="off"') +
        girdiAlani("Adres", "adres", v.adres, 'autocomplete="off"'),
    });
  }
  if (!k) return "";
  if (p.tur === "parca-ekle") {
    const parcalar = demoDurumu.parcalar.map((x) => [x.id, x.ad + " · stokta " + x.stokAdedi + " · " + para(x.birimFiyat)]);
    return pencereCiz({
      anahtar, baslik: "Parça ekle · " + k.no, form: "parca-ekle", hata: p.hata,
      govde: secimAlani("Parça", "parcaId", parcalar, v.parcaId) +
        girdiAlani("Adet", "adet", v.adet || "1", 'type="number" min="1" step="1" inputmode="numeric"') +
        '<p class="pencere-notu">Eklenen parça stoktan düşer.</p>',
    });
  }
  if (p.tur === "durum") {
    const durumlar = SERVIS_DURUMLARI.filter((d) => d !== "Teslim edildi").map((d) => [d, d]);
    return pencereCiz({
      anahtar, baslik: "Durum değiştir · " + k.no, form: "durum", hata: p.hata,
      govde: secimAlani("Yeni durum", "durum", durumlar, v.durum || k.durum) +
        '<p class="pencere-notu">Teslim için "Teslim et" düğmesini kullanın; yapılan işlem ve ücret orada yazılır.</p>',
    });
  }
  if (p.tur === "not") {
    return pencereCiz({ anahtar, baslik: "Not ekle · " + k.no, form: "not", hata: p.hata, govde: metinAlani("Not", "metin", v.metin) });
  }
  if (p.tur === "teslim") {
    const parcaToplami = toplamTutar(k) - (Number(k.iscilikUcreti) || 0);
    return pencereCiz({
      anahtar, baslik: "Teslim et · " + k.no, form: "teslim", hata: p.hata, dugme: "Kaydet",
      govde: metinAlani("Yapılan işlem", "yapilanIslem", v.yapilanIslem !== undefined ? v.yapilanIslem : k.yapilanIslem) +
        girdiAlani("İşçilik ücreti (₺)", "iscilikUcreti", v.iscilikUcreti !== undefined ? v.iscilikUcreti : String(k.iscilikUcreti || 0), 'inputmode="decimal"') +
        '<p class="soluk-2">Parçalar: ' + para(parcaToplami) + "</p>" +
        onayAlani("Ödendi", "odendiMi", v.odendiMi !== undefined ? v.odendiMi : k.odendiMi),
    });
  }
  if (p.tur === "whatsapp") {
    return pencereCiz({ anahtar, baslik: "WhatsApp ile bildir · " + k.no, govde: whatsappOnizlemesi(k) });
  }
  if (p.tur === "kabul-formu") {
    return pencereCiz({ anahtar, baslik: "Kabul formu · " + k.no, govde: formOnizlemesi(k, false), genis: true });
  }
  if (p.tur === "teslim-formu") {
    return pencereCiz({ anahtar, baslik: "Teslim formu · " + k.no, govde: formOnizlemesi(k, true), genis: true });
  }
  return "";
}

if (typeof module !== "undefined") module.exports = { raporAraligi };
