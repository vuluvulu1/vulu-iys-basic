// Canlı demonun kuralları. Gerçek programdaki (Api) kuralların ve mesajların aynısıdır.
// Bütün veriler tek bir "durum" nesnesinde, tarayıcının belleğinde durur; fonksiyonlar onu yerinde değiştirir.
// Hata dönen fonksiyonlar hiçbir şeyi değiştirmez. "kim" işlemi yapanın kullanıcı adı, "zaman" bir Date'tir.

if (typeof require !== "undefined") Object.assign(globalThis, require("../yardimci.js"));

const SERVIS_DURUMLARI = ["Beklemede", "Devam ediyor", "Tamamlandı", "Teslim edildi", "İptal edildi"];

function yeniId(durum, onEk) {
  durum.sonId = (durum.sonId || 0) + 1;
  return onEk + durum.sonId;
}

function kayitBul(durum, kayitId) {
  return durum.kayitlar.find((x) => x.id === kayitId) || null;
}

function kisiBul(durum, kullaniciAdi) {
  return durum.personel.find((p) => p.kullaniciAdi === kullaniciAdi) || null;
}

// Kaydın işlem geçmişine kim ve ne zaman bilgisiyle bir satır ekler.
function gecmiseYaz(durum, kayit, kim, zaman, aciklama, fotograflar) {
  const kisi = kisiBul(durum, kim);
  kayit.gecmis.push({
    tarih: zaman,
    kullaniciAdi: kim,
    adSoyad: kisi ? kisi.adSoyad : kim,
    aciklama: aciklama,
    fotograflar: fotograflar || [],
  });
}

function gunBasi(tarih) {
  return new Date(tarih.getFullYear(), tarih.getMonth(), tarih.getDate());
}

function toplamTutar(kayit) {
  let toplam = Number(kayit.iscilikUcreti) || 0;
  for (const satir of kayit.parcalar) toplam += satir.adet * satir.birimFiyat;
  return toplam;
}

// Ana ekrandaki özet kartları (Api/Controllers/RaporlarController.cs → Ozet)
function ozet(durum, bugun) {
  const bugunBasi = gunBasi(bugun);
  const sonuc = { acikIs: 0, teslimBekleyen: 0, bugunAcilan: 0, kritikStok: 0, odenmemisTutar: 0 };
  for (const kayit of durum.kayitlar) {
    if (kayit.durum === "Beklemede" || kayit.durum === "Devam ediyor") sonuc.acikIs++;
    if (kayit.durum === "Tamamlandı") sonuc.teslimBekleyen++;
    if (kayit.acilisTarihi >= bugunBasi) sonuc.bugunAcilan++;
    if (kayit.durum === "Teslim edildi" && !kayit.odendiMi) sonuc.odenmemisTutar += toplamTutar(kayit);
  }
  for (const parca of durum.parcalar) {
    if (parca.stokAdedi <= parca.kritikSeviye) sonuc.kritikStok++;
  }
  return sonuc;
}

// Metin harf içermiyorsa telefon numarası olarak da aranır ("iphone 11" telefonlarla karışmasın).
function telefonAramasiMi(metin) {
  return !/\p{L}/u.test(metin) && rakamlar(metin).length >= 3;
}

function metinEslesir(aranan, ...alanlar) {
  const kucuk = aramaMetni(aranan);
  return alanlar.some((alan) => aramaMetni(alan).includes(kucuk));
}

function telefonEslesir(aranan, telefon) {
  return telefonAramasiMi(aranan) && telefonCekirdegi(telefon).includes(telefonCekirdegi(aranan));
}

// Servis kayıtları listesi: kayıt no, müşteri, cihaz ya da telefonla arama ve duruma göre süzme. Yeniden eskiye.
function kayitAra(durum, metin, durumFiltresi) {
  const aranan = String(metin || "").trim();
  return durum.kayitlar
    .filter((kayit) => durumFiltresi === "Tümü" || !durumFiltresi || kayit.durum === durumFiltresi)
    .filter((kayit) => aranan === "" || metinEslesir(aranan, kayit.no, kayit.musteriAdi, kayit.cihaz) || telefonEslesir(aranan, kayit.musteriTelefon))
    .sort((a, b) => b.acilisTarihi - a.acilisTarihi);
}

function kayitBulNo(durum, no) {
  return durum.kayitlar.find((x) => x.no === no) || null;
}

function musteriAra(durum, metin) {
  const aranan = String(metin || "").trim();
  return durum.musteriler
    .filter((m) => aranan === "" || metinEslesir(aranan, m.adSoyad) || telefonEslesir(aranan, m.telefon))
    .sort((a, b) => a.adSoyad.localeCompare(b.adSoyad, "tr"));
}

function musteriEkle(durum, bilgi) {
  const adSoyad = String(bilgi.adSoyad || "").trim();
  if (adSoyad === "") return { hata: "Ad soyad boş olamaz.", musteri: null };
  const musteri = {
    id: yeniId(durum, "m"),
    adSoyad: adSoyad,
    telefon: String(bilgi.telefon || "").trim(),
    email: String(bilgi.email || "").trim(),
    adres: String(bilgi.adres || "").trim(),
  };
  durum.musteriler.push(musteri);
  return { hata: null, musteri: musteri };
}

function kayitAc(durum, bilgi, kim, zaman) {
  const musteri = durum.musteriler.find((m) => m.id === bilgi.musteriId);
  if (!musteri) return { hata: "Müşteri bulunamadı.", kayit: null };
  const cihaz = String(bilgi.cihaz || "").trim();
  if (cihaz === "") return { hata: "Cihaz bilgisi boş olamaz.", kayit: null };
  const sorun = String(bilgi.sorun || "").trim();
  if (sorun === "") return { hata: "Sorun boş olamaz.", kayit: null };

  let teknisyen = null;
  if (bilgi.teknisyenKullaniciAdi) {
    teknisyen = kisiBul(durum, bilgi.teknisyenKullaniciAdi);
    if (!teknisyen) return { hata: "Teknisyen bulunamadı.", kayit: null };
    if (!teknisyen.aktifMi) return { hata: "Pasif personele iş atanamaz.", kayit: null };
  }

  durum.sonNo++;
  const kayit = {
    id: yeniId(durum, "k"),
    no: "SK-" + durum.yil + "-" + String(durum.sonNo).padStart(5, "0"),
    musteriId: musteri.id,
    musteriAdi: musteri.adSoyad,
    musteriTelefon: musteri.telefon,
    teknisyenKullaniciAdi: teknisyen ? teknisyen.kullaniciAdi : "",
    teknisyenAdi: teknisyen ? teknisyen.adSoyad : "",
    cihaz: cihaz,
    seriNo: String(bilgi.seriNo || "").trim(),
    sorun: sorun,
    aksesuarlar: String(bilgi.aksesuarlar || "").trim(),
    yapilanIslem: "",
    durum: "Beklemede",
    iscilikUcreti: 0,
    odendiMi: false,
    imza: null,
    acilisTarihi: zaman,
    parcalar: [],
    gecmis: [],
  };
  gecmiseYaz(durum, kayit, kim, zaman, "Kayıt açıldı.");
  durum.kayitlar.push(kayit);
  return { hata: null, kayit: kayit };
}

// Kayda parça ekler; parça stoktan düşer. Stok eksiye inmez.
function parcaEkle(durum, kayitId, parcaId, adet, kim, zaman) {
  adet = Number(adet);
  if (!Number.isInteger(adet) || adet < 1) return "Adet en az 1 olmalı.";
  const kayit = kayitBul(durum, kayitId);
  if (!kayit) return "Kayıt bulunamadı.";
  if (kayit.durum === "Teslim edildi" || kayit.durum === "İptal edildi") {
    return "Teslim edilmiş ya da iptal edilmiş kayda parça eklenemez.";
  }
  const parca = durum.parcalar.find((p) => p.id === parcaId);
  if (!parca) return "Parça bulunamadı.";
  if (parca.stokAdedi < adet) return "Stokta yeterli " + parca.ad + " yok.";

  parca.stokAdedi -= adet;
  kayit.parcalar.push({ id: yeniId(durum, "s"), parcaId: parca.id, ad: parca.ad, adet: adet, birimFiyat: parca.birimFiyat });
  gecmiseYaz(durum, kayit, kim, zaman, "Parça eklendi: " + parca.ad + " (" + adet + " adet)");
  return null;
}

// Parça satırını kayıttan çıkarır; parça stoğa geri döner.
function parcaCikar(durum, kayitId, satirId, kim, zaman) {
  const kayit = kayitBul(durum, kayitId);
  if (!kayit) return "Kayıt bulunamadı.";
  const satir = kayit.parcalar.find((s) => s.id === satirId);
  if (!satir) return "Parça satırı bulunamadı.";

  kayit.parcalar = kayit.parcalar.filter((s) => s.id !== satirId);
  const parca = durum.parcalar.find((p) => p.id === satir.parcaId);
  if (parca) parca.stokAdedi += satir.adet;
  gecmiseYaz(durum, kayit, kim, zaman, "Parça çıkarıldı: " + satir.ad + " (" + satir.adet + " adet)");
  return null;
}

function durumDegistir(durum, kayitId, yeniDurum, kim, zaman) {
  if (!SERVIS_DURUMLARI.includes(yeniDurum)) return "Geçersiz durum.";
  const kayit = kayitBul(durum, kayitId);
  if (!kayit) return "Kayıt bulunamadı.";
  if (kayit.durum === yeniDurum) return null;
  gecmiseYaz(durum, kayit, kim, zaman, "Durum: " + kayit.durum + " → " + yeniDurum);
  kayit.durum = yeniDurum;
  return null;
}

// Yazılan işçilik ücretini sayıya çevirir: boş 0 sayılır, virgül de ondalık ayırıcıdır. Sayı değilse NaN.
function iscilikSayisi(deger) {
  const metin = String(deger === undefined || deger === null ? "" : deger).trim().replace(",", ".");
  return metin === "" ? 0 : Number(metin);
}

// Teslimin kayda bakmadan yapılan denetimleri. Telefon imzayı bunlardan sonra denetler.
function teslimBilgisiHatasi(bilgi) {
  if (String(bilgi.yapilanIslem || "").trim() === "") return "Cihaza yapılan işlemi yazın; teslim formunda yer alır.";
  const iscilik = iscilikSayisi(bilgi.iscilikUcreti);
  if (Number.isNaN(iscilik)) return "İşçilik ücretini sayı olarak yazın.";
  if (iscilik < 0) return "Ücret eksi olamaz.";
  return null;
}

// Teslim: yapılan işlem, işçilik ve ödeme yazılır, durum "Teslim edildi" olur.
// Telefondan teslimde müşterinin imzası da geçmişe eklenir (gerçek uygulamadaki gibi).
function teslimEt(durum, kayitId, bilgi, kim, zaman) {
  const kayit = kayitBul(durum, kayitId);
  if (!kayit) return "Kayıt bulunamadı.";
  if (kayit.durum === "Teslim edildi") return "Bu kayıt zaten teslim edildi.";
  const hata = teslimBilgisiHatasi(bilgi);
  if (hata) return hata;
  const yapilanIslem = String(bilgi.yapilanIslem).trim();
  const iscilik = iscilikSayisi(bilgi.iscilikUcreti);

  let aciklama = "Durum: " + kayit.durum + " → Teslim edildi";
  const fotograflar = [];
  if (bilgi.imza) {
    aciklama += " — Müşteri imzası alındı";
    fotograflar.push(bilgi.imza);
  }
  kayit.yapilanIslem = yapilanIslem;
  kayit.iscilikUcreti = iscilik;
  kayit.odendiMi = Boolean(bilgi.odendiMi);
  kayit.imza = bilgi.imza || null;
  kayit.durum = "Teslim edildi";
  gecmiseYaz(durum, kayit, kim, zaman, aciklama, fotograflar);
  return null;
}

// Teknisyenin telefondan eklediği rapor: açıklama, isteğe bağlı yeni durum ve fotoğraflar tek satırda.
function raporEkle(durum, kayitId, bilgi, kim, zaman) {
  const kayit = kayitBul(durum, kayitId);
  if (!kayit) return "Kayıt bulunamadı.";
  const metin = String(bilgi.aciklama || "").trim();
  const fotograflar = bilgi.fotograflar || [];
  const yeniDurum = bilgi.yeniDurum || "";
  const durumDegisiyor = yeniDurum !== "" && yeniDurum !== kayit.durum;
  if (durumDegisiyor && !SERVIS_DURUMLARI.includes(yeniDurum)) return "Geçersiz durum.";
  if (metin === "" && fotograflar.length === 0 && !durumDegisiyor) return "Rapor boş olamaz.";

  const parcalar = [];
  if (durumDegisiyor) {
    parcalar.push("Durum: " + kayit.durum + " → " + yeniDurum);
    kayit.durum = yeniDurum;
  }
  if (metin !== "") parcalar.push(metin);
  else if (fotograflar.length > 0) parcalar.push("Fotoğraf eklendi");
  gecmiseYaz(durum, kayit, kim, zaman, parcalar.join(" — "), fotograflar.slice());
  return null;
}

function notEkle(durum, kayitId, metin, kim, zaman) {
  const temiz = String(metin || "").trim();
  if (temiz === "") return "Not boş olamaz.";
  const kayit = kayitBul(durum, kayitId);
  if (!kayit) return "Kayıt bulunamadı.";
  gecmiseYaz(durum, kayit, kim, zaman, temiz);
  return null;
}

// Masaüstü programındaki "WhatsApp ile bildir" mesajı (Masaustu/ServisKaydiFormu.cs → MusteriMesaji)
function whatsappMesaji(kayit) {
  const giris = "Merhaba " + kayit.musteriAdi + ", " + kayit.no + " numaralı kayıttaki " + kayit.cihaz + " cihazınız ";
  switch (kayit.durum) {
    case "Devam ediyor":
      return giris + "üzerinde çalışıyoruz. Hazır olduğunda size haber vereceğiz.";
    case "Tamamlandı":
      return giris + "hazır. Toplam tutar: " + para(toplamTutar(kayit)) + ". Cihazınızı teslim alabilirsiniz.";
    case "Teslim edildi":
      return giris + "teslim edilmiştir. Bizi tercih ettiğiniz için teşekkür ederiz.";
    case "İptal edildi":
      return giris + "için servis kaydı kapatılmıştır. Cihazınızı teslim alabilirsiniz.";
    default:
      return giris + "servisimize alınmıştır. Durumu hakkında sizi bilgilendireceğiz.";
  }
}

// Dönem raporu (Api/Controllers/RaporlarController.cs → Rapor). Bitiş günü dahil değildir.
function rapor(durum, baslangic, bitis) {
  const sonuc = { acilanIs: 0, tamamlananIs: 0, iptalEdilenIs: 0, toplamTutar: 0, tahsilEdilen: 0, teknisyenler: [], enCokKullanilanParcalar: [] };
  const teknisyenler = new Map();
  const parcalar = new Map();

  for (const kayit of durum.kayitlar) {
    if (kayit.acilisTarihi < baslangic || kayit.acilisTarihi >= bitis) continue;
    sonuc.acilanIs++;
    if (kayit.durum === "İptal edildi") {
      sonuc.iptalEdilenIs++;
      continue;
    }
    if (kayit.durum === "Tamamlandı" || kayit.durum === "Teslim edildi") sonuc.tamamlananIs++;

    const tutar = toplamTutar(kayit);
    sonuc.toplamTutar += tutar;
    if (kayit.odendiMi) sonuc.tahsilEdilen += tutar;

    const teknisyenAdi = kayit.teknisyenAdi || "(Atanmamış)";
    if (!teknisyenler.has(teknisyenAdi)) teknisyenler.set(teknisyenAdi, { teknisyenAdi: teknisyenAdi, isSayisi: 0, tutar: 0 });
    teknisyenler.get(teknisyenAdi).isSayisi++;
    teknisyenler.get(teknisyenAdi).tutar += tutar;

    for (const satir of kayit.parcalar) {
      if (!parcalar.has(satir.ad)) parcalar.set(satir.ad, { parcaAdi: satir.ad, adet: 0 });
      parcalar.get(satir.ad).adet += satir.adet;
    }
  }

  sonuc.teknisyenler = [...teknisyenler.values()].sort((a, b) => b.isSayisi - a.isSayisi);
  sonuc.enCokKullanilanParcalar = [...parcalar.values()].sort((a, b) => b.adet - a.adet).slice(0, 10);
  return sonuc;
}

if (typeof module !== "undefined") {
  module.exports = {
    SERVIS_DURUMLARI, gunBasi, toplamTutar, ozet, kayitAra, kayitBulNo, musteriAra, musteriEkle, kayitAc,
    parcaEkle, parcaCikar, durumDegistir, teslimBilgisiHatasi, teslimEt, raporEkle, notEkle, whatsappMesaji, rapor,
  };
}
