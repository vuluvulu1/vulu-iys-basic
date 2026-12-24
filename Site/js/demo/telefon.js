// Canlı demonun teknisyen telefonu görünümü: ana ekran, kayıt detayı, yeni kayıt, rapor, parça ve imzalı teslim.
// Ekranlar ve metinler Android uygulamasındaki gibidir. Telefonda giriş yapan teknisyen Emre'dir.

if (typeof require !== "undefined") Object.assign(globalThis, require("../yardimci.js"), require("./kurallar.js"));

const TELEFON_KULLANICI = "emre";
const AKSESUARLAR = ["Şarj aleti", "Kablo", "Kılıf", "Kutu", "SIM kart", "Hafıza kartı"];
// Raporda seçilebilen durumlar; teslim yalnızca "Teslim et" ekranından yapılır (uygulamadaki gibi).
const RAPORDA_SECILEBILEN = ["Beklemede", "Devam ediyor", "Tamamlandı", "İptal edildi"];

var telefonEkrani = null;
let telefonImzaAlani = null;
let sonTelefonEkrani = "ana";

function telefonSifirla() {
  telefonEkrani = {
    ekran: "ana", // "ana" | "detay" | "yeniKayit" | "rapor" | "parca" | "teslim"
    seciliKayitId: null,
    arama: "",
    bilgi: "",
    sadeceAcik: true,
    veri: {},
    hata: "",
    musteriAramasi: null,
    parcaArama: "",
    secilenParcaId: null,
    imzaVerisi: "",
    odakla: "",
  };
  sonTelefonEkrani = "ana";
}

function telefondaKapaliMi(kayit) {
  return kayit.durum === "Teslim edildi" || kayit.durum === "İptal edildi";
}

function telefonKaydi() {
  return demoDurumu.kayitlar.find((k) => k.id === telefonEkrani.seciliKayitId) || null;
}

function telefonListesi() {
  const liste = kayitAra(demoDurumu, telefonEkrani.arama, "Tümü");
  return telefonEkrani.sadeceAcik ? liste.filter((k) => !telefondaKapaliMi(k)) : liste;
}

function telefonlaMusteriBul(telefon) {
  const cekirdek = telefonCekirdegi(telefon);
  if (!cekirdek) return null;
  return demoDurumu.musteriler.find((m) => telefonCekirdegi(m.telefon) === cekirdek) || null;
}

function ekranaGec(ekran) {
  const t = telefonEkrani;
  t.ekran = ekran;
  t.veri = {};
  t.hata = "";
  t.imzaVerisi = "";
  t.secilenParcaId = null;
}

// Formlu ekranlarda bir düğmeye basılınca yazılanlar ve imza kaybolmasın: yeniden çizimden önce saklanır.
function telefonFormunuSakla(oge) {
  const form = oge && oge.closest ? oge.closest("form") : null;
  if (form) telefonEkrani.veri = formVerisi(form);
  if (telefonImzaAlani && telefonEkrani.ekran === "teslim") {
    telefonEkrani.imzaVerisi = telefonImzaAlani.bosMu() ? "" : telefonImzaAlani.veri();
  }
}

// ---------- Eylemler ----------

function telefonEylem(eylem, oge) {
  const t = telefonEkrani;
  telefonFormunuSakla(oge);
  switch (eylem) {
    case "cikis":
      t.bilgi = "Gerçek uygulamada oturum kapanır ve giriş ekranı açılır.";
      break;
    case "filtre":
      t.sadeceAcik = oge.dataset.filtre === "acik";
      break;
    case "kayit-sec":
      t.seciliKayitId = oge.dataset.id;
      ekranaGec("detay");
      t.bilgi = "";
      break;
    case "qr": {
      // Demoda QR okutmak, kabul formu en yeni olan açık kaydı açar.
      const kayit = kayitAra(demoDurumu, "", "Tümü").find((k) => !telefondaKapaliMi(k));
      if (kayit) {
        t.seciliKayitId = kayit.id;
        ekranaGec("detay");
        t.bilgi = "Kabul formundaki QR okutuldu: " + kayit.no;
      }
      break;
    }
    case "ana":
    case "detay":
      ekranaGec(eylem);
      t.bilgi = "";
      break;
    case "yeni-kayit":
      ekranaGec("yeniKayit");
      t.musteriAramasi = null;
      t.bilgi = "";
      break;
    case "rapor":
      ekranaGec("rapor");
      break;
    case "parca":
      ekranaGec("parca");
      t.parcaArama = "";
      break;
    case "teslim":
      ekranaGec("teslim");
      break;
    case "ara":
      t.bilgi = "Gerçek uygulamada müşteri tek dokunuşla aranır.";
      break;
    case "whatsapp":
      t.bilgi = "Gerçek programda WhatsApp, kaydın durumuna uygun mesajla açılır.";
      break;
    case "form":
      t.bilgi = "Gerçek programda QR kodlu kabul formu PDF olarak açılır.";
      break;
    case "parca-sec":
      t.secilenParcaId = oge.dataset.id;
      t.hata = "";
      t.veri = { adet: "1" };
      t.odakla = "alan-adet";
      break;
    case "parca-vazgec":
      t.secilenParcaId = null;
      t.hata = "";
      break;
    case "musteri-bul":
      musteriBul();
      break;
    case "imza-temizle":
      t.imzaVerisi = "";
      break;
  }
}

function musteriBul() {
  const t = telefonEkrani;
  t.hata = "";
  if (rakamlar(t.veri.telefon || "").length === 0) {
    t.hata = "Telefon numarasını yazın.";
    t.musteriAramasi = null;
    return;
  }
  const musteri = telefonlaMusteriBul(t.veri.telefon);
  t.musteriAramasi = { bulunanId: musteri ? musteri.id : null };
  t.odakla = musteri ? "alan-cihaz" : "alan-adSoyad";
}

function telefonGirisi(ad, deger) {
  if (ad === "arama") telefonEkrani.arama = deger;
  if (ad === "parca-arama") {
    telefonEkrani.parcaArama = deger;
    telefonEkrani.secilenParcaId = null;
  }
}

function telefonFormu(tur, veri) {
  const t = telefonEkrani;
  const zaman = new Date();
  t.veri = veri;
  t.hata = "";
  const kayit = telefonKaydi();

  if (tur === "rapor") {
    const fotograflar = veri.foto || [];
    const durumDegisiyor = Boolean(veri.durum) && veri.durum !== kayit.durum;
    if (String(veri.aciklama || "").trim() === "" && fotograflar.length === 0 && !durumDegisiyor) {
      t.hata = "Bir açıklama yazın, fotoğraf çekin ya da durumu değiştirin.";
      return;
    }
    t.hata = raporEkle(demoDurumu, kayit.id, { aciklama: veri.aciklama, yeniDurum: veri.durum, fotograflar }, TELEFON_KULLANICI, zaman) || "";
    if (t.hata) return;
    ekranaGec("detay");
    t.bilgi = "Rapor kaydedildi.";
  } else if (tur === "parca") {
    t.hata = parcaEkle(demoDurumu, kayit.id, t.secilenParcaId, veri.adet, TELEFON_KULLANICI, zaman) || "";
    if (t.hata) return;
    const parca = demoDurumu.parcalar.find((p) => p.id === t.secilenParcaId);
    ekranaGec("detay");
    t.bilgi = parca.ad + " eklendi.";
  } else if (tur === "teslim") {
    // Telefondaki sıra: önce yapılan işlem ve ücret, sonra imza; hepsi tamamsa teslim.
    if (telefonImzaAlani) t.imzaVerisi = telefonImzaAlani.bosMu() ? "" : telefonImzaAlani.veri();
    const bilgi = { yapilanIslem: veri.yapilanIslem, iscilikUcreti: veri.iscilikUcreti, odendiMi: veri.odendiMi };
    let hata = teslimBilgisiHatasi(bilgi);
    if (!hata && !t.imzaVerisi) hata = "Müşteri teslim aldığını imzayla onaylamalı.";
    if (!hata) hata = teslimEt(demoDurumu, kayit.id, { ...bilgi, imza: t.imzaVerisi }, TELEFON_KULLANICI, zaman);
    if (hata) {
      t.hata = hata;
      return;
    }
    ekranaGec("ana");
    t.bilgi = "Cihaz müşteriye teslim edildi.";
  } else if (tur === "yeni-kayit") {
    yeniKayitAc(veri, zaman);
  }
}

function yeniKayitAc(veri, zaman) {
  const t = telefonEkrani;
  const bulunan = telefonlaMusteriBul(veri.telefon);
  if (rakamlar(veri.telefon || "").length > 0) t.musteriAramasi = { bulunanId: bulunan ? bulunan.id : null };

  if (!bulunan && (rakamlar(veri.telefon || "").length === 0 || String(veri.adSoyad || "").trim() === "")) {
    t.hata = "Müşterinin telefonunu ve adını yazın.";
    return;
  }
  if (String(veri.cihaz || "").trim() === "") {
    t.hata = "Cihazın marka ve modelini yazın.";
    return;
  }
  if (String(veri.sorun || "").trim() === "") {
    t.hata = "Müşterinin şikâyetini yazın.";
    return;
  }

  let musteri = bulunan;
  if (!musteri) {
    const sonuc = musteriEkle(demoDurumu, { adSoyad: veri.adSoyad, telefon: veri.telefon });
    if (sonuc.hata) {
      t.hata = sonuc.hata;
      return;
    }
    musteri = sonuc.musteri;
  }
  // Kaydı açan teknisyen işi üstlenir.
  const sonuc = kayitAc(demoDurumu, {
    musteriId: musteri.id, teknisyenKullaniciAdi: TELEFON_KULLANICI, cihaz: veri.cihaz,
    seriNo: veri.seriNo, sorun: veri.sorun, aksesuarlar: (veri.aksesuar || []).join(", "),
  }, TELEFON_KULLANICI, zaman);
  if (sonuc.hata) {
    t.hata = sonuc.hata;
    return;
  }
  // Kabul fotoğrafları kaydın geçmişine ilk rapor olarak eklenir.
  if ((veri.foto || []).length > 0) {
    raporEkle(demoDurumu, sonuc.kayit.id, { aciklama: "Kabul fotoğrafları", fotograflar: veri.foto }, TELEFON_KULLANICI, zaman);
  }
  t.seciliKayitId = sonuc.kayit.id;
  ekranaGec("detay");
  t.bilgi = "Kayıt açıldı: " + sonuc.kayit.no;
}

// ---------- Çizim ----------

function telefonCiz(kok) {
  const t = telefonEkrani;
  let kayit = telefonKaydi();
  if (t.ekran !== "ana" && t.ekran !== "yeniKayit" && !kayit) ekranaGec("ana");

  let html;
  switch (t.ekran) {
    case "detay": html = telefonDetayi(kayit); break;
    case "yeniKayit": html = telefonYeniKayit(); break;
    case "rapor": html = telefonRaporu(kayit); break;
    case "parca": html = telefonParcasi(kayit); break;
    case "teslim": html = telefonTeslimi(kayit); break;
    default: html = telefonAnaEkrani();
  }

  // Aynı ekran yeniden çizilirken kaydırma yeri korunur.
  const eskiEkran = kok.querySelector(".telefon-ekrani");
  const kaydirma = eskiEkran && t.ekran === sonTelefonEkrani ? eskiEkran.scrollTop : 0;

  kok.innerHTML = '<div class="telefon-duzeni">' +
    '<div class="telefon-cercevesi"><div class="telefon-ekrani">' + html + "</div></div>" +
    '<div class="telefon-yan-metni">' +
    "<h2>Teknisyen tezgâhtan ayrılmaz.</h2>" +
    "<p>Kaydı telefondan açar, fotoğraf çeker, rapor ve parça ekler, müşteriye ekranda imza attırıp teslim eder. Telefonda yapılan her şey ofisteki programda anında görünür.</p>" +
    '<p class="soluk-2">Burada bir kaydı teslim edip "Masaüstü programı"na geçin: değişiklik orada da görünür.</p>' +
    "</div></div>";

  kok.querySelector(".telefon-ekrani").scrollTop = kaydirma;

  telefonImzaAlani = null;
  const tuval = kok.querySelector("canvas.imza-tuvali");
  if (tuval) telefonImzaAlani = imzaAlaniKur(tuval, t.imzaVerisi);

  // Ekran değişince odak yeni ekranın başlığına geçer; ekran okuyucu da yeni ekranı okur.
  if (t.ekran !== sonTelefonEkrani) {
    sonTelefonEkrani = t.ekran;
    const baslik = kok.querySelector("[data-ekran-basligi]");
    if (baslik) baslik.focus();
  }
  if (t.odakla) {
    const oge = kok.querySelector('[data-odak="' + t.odakla + '"]');
    t.odakla = "";
    if (oge) oge.focus();
  }
}

function telefonBilgisi() {
  return '<p class="tel-bilgi" role="status">' + kacis(telefonEkrani.bilgi) + "</p>";
}

function telefonHatasi() {
  return telefonEkrani.hata ? '<p class="pencere-hatasi" role="alert">' + kacis(telefonEkrani.hata) + "</p>" : "";
}

function geriDugmesi(eylem, yazi) {
  return '<button type="button" class="tel-geri" data-eylem="' + eylem + '" data-odak="tel-geri-' + eylem + '">' + yazi + "</button>";
}

function telefonAnaEkrani() {
  const t = telefonEkrani;
  const liste = telefonListesi();
  const satirlar = liste.map((k) =>
    '<button type="button" class="tel-kayit" data-eylem="kayit-sec" data-id="' + kacis(k.id) + '" data-odak="tel-kayit-' + kacis(k.id) + '">' +
    '<span class="tel-kayit-ust"><span class="tel-no">' + kacis(k.no) + '</span><span class="tel-durum ' + (DURUM_SINIFI[k.durum] || "") + '">' + kacis(k.durum) + "</span></span>" +
    '<span class="tel-cihaz">' + kacis(k.cihaz) + "</span>" +
    '<span class="tel-musteri">' + kacis(k.musteriAdi) + "</span></button>").join("");
  const filtre = (deger, yazi, basili) =>
    '<button type="button" data-eylem="filtre" data-filtre="' + deger + '" data-odak="tel-filtre-' + deger + '" aria-pressed="' + basili + '">' + yazi + "</button>";

  return '<div class="tel-ust"><h2 class="tel-selam" tabindex="-1" data-ekran-basligi>Merhaba Emre</h2>' +
    '<button type="button" class="tel-metin-dugmesi" data-eylem="cikis">Çıkış</button></div>' +
    '<button type="button" class="tel-ana-dugme" data-eylem="yeni-kayit" data-odak="tel-yeni">+ YENİ KAYIT AÇ</button>' +
    '<button type="button" class="tel-ikinci-dugme" data-eylem="qr" data-odak="tel-qr">QR OKUT</button>' +
    telefonBilgisi() +
    '<input type="search" class="girdi" aria-label="Kayıt ara" placeholder="Ara: kayıt no, telefon, ad, cihaz" data-giris="arama" data-odak="tel-arama" value="' + kacis(t.arama) + '">' +
    '<div class="tel-secici" role="group" aria-label="Gösterilen kayıtlar">' + filtre("acik", "Açık işler", t.sadeceAcik) + filtre("tumu", "Tümü", !t.sadeceAcik) + "</div>" +
    '<div class="tel-kucuk-baslik">' + (t.sadeceAcik ? "Açık kayıtlar" : "Bütün kayıtlar") + "</div>" +
    (liste.length === 0 ? '<p class="soluk">Kayıt yok.</p>' : '<div class="tel-liste">' + satirlar + "</div>");
}

function telefonDetayi(k) {
  const kapali = telefondaKapaliMi(k);
  const parcalar = k.parcalar.length === 0 ? "Parça kullanılmadı."
    : k.parcalar.map((s) => kacis(s.ad) + " × " + s.adet).join("<br>");
  const gecmis = k.gecmis.map((g) =>
    '<li><div class="soluk-2">' + tarihSaat(g.tarih) + " · " + kacis(g.adSoyad) + '</div><div class="tel-gecmis-metni">' + kacis(g.aciklama) + "</div>" +
    fotograflarHtml(g.fotograflar) + "</li>").join("");

  return geriDugmesi("ana", "← Kayıtlar") +
    '<div class="tel-detay">' +
    '<div class="tel-satir"><h2 class="tel-detay-no" tabindex="-1" data-ekran-basligi>' + kacis(k.no) + "</h2>" + durumRozeti(k.durum) + "</div>" +
    '<div class="tel-detay-cihaz">' + kacis(k.cihaz) + " · " + kacis(k.musteriAdi) + "</div>" +
    '<div class="tel-uclu">' +
    '<button type="button" data-eylem="ara" data-odak="tel-ara">Ara</button>' +
    '<button type="button" data-eylem="whatsapp" data-odak="tel-whatsapp">WhatsApp</button>' +
    '<button type="button" data-eylem="form" data-odak="tel-form">Form</button>' +
    "</div>" +
    '<div class="tel-kutu">' +
    '<div class="tel-kutu-etiket">Şikâyet</div>' + kacis(k.sorun) +
    '<div class="tel-kutu-etiket">Parçalar</div><div class="tel-parcalar">' + parcalar + "</div>" +
    '<div class="tel-kutu-etiket">Tutar</div>' + para(toplamTutar(k)) + " · " + (k.odendiMi ? "Ödendi" : "Ödenmedi") +
    "</div>" +
    telefonBilgisi() +
    '<div class="tel-alt-dugmeler">' +
    '<button type="button" data-eylem="rapor" data-odak="tel-rapor">Rapor ekle</button>' +
    '<button type="button" data-eylem="parca" data-odak="tel-parca"' + (kapali ? " disabled" : "") + ">Parça ekle</button>" +
    '<button type="button" class="tel-teslim" data-eylem="teslim" data-odak="tel-teslim"' + (k.durum === "Teslim edildi" ? " disabled" : "") + ">Teslim et</button>" +
    "</div>" +
    '<h3 class="tel-kucuk-baslik">Geçmiş ve raporlar</h3>' +
    '<ol class="tel-gecmis">' + gecmis + "</ol>" +
    "</div>";
}

function ornekFotografSecimi(secili) {
  return '<div class="tel-fotolar">' + ORNEK_FOTOGRAFLAR.map((f) =>
    '<label class="tel-foto"><img src="' + f.adres + '" alt="" width="84" height="84">' +
    '<span><input type="checkbox" name="foto[]" value="' + f.adres + '"' + ((secili || []).includes(f.adres) ? " checked" : "") + "> " + f.ad + "</span></label>").join("") +
    '</div><p class="pencere-notu">Demoda fotoğraf yerine hazır çizimler seçilir.</p>';
}

function telefonYeniKayit() {
  const t = telefonEkrani;
  const v = t.veri || {};
  let sonuc = "";
  if (t.musteriAramasi && t.musteriAramasi.bulunanId) {
    const m = demoDurumu.musteriler.find((x) => x.id === t.musteriAramasi.bulunanId);
    sonuc = '<p class="tel-bulundu">✓ Kayıtlı müşteri seçildi.</p><p class="tel-musteri-adi">' + kacis(m.adSoyad) + "</p>";
  } else if (t.musteriAramasi) {
    sonuc = '<p class="soluk">Kayıtlı müşteri yok. Adını yazın, yeni müşteri olarak eklenecek.</p>' + girdiAlani("Ad soyad", "adSoyad", v.adSoyad, 'autocomplete="off"');
  }
  const aksesuarlar = AKSESUARLAR.map((a) =>
    '<label class="tel-cip"><input type="checkbox" name="aksesuar[]" value="' + a + '"' + ((v.aksesuar || []).includes(a) ? " checked" : "") + "> " + a + "</label>").join("");

  return geriDugmesi("ana", "← Kayıtlar") +
    '<h2 class="tel-ekran-basligi" tabindex="-1" data-ekran-basligi>Yeni kayıt</h2>' +
    '<form data-form="yeni-kayit" novalidate>' +
    '<h3 class="tel-adim">1. Müşteri</h3>' +
    '<div class="tel-bul">' + girdiAlani("Telefon", "telefon", v.telefon, 'inputmode="tel" autocomplete="off"') +
    '<button type="button" class="tel-ikinci-dugme" data-eylem="musteri-bul" data-odak="tel-bul">Bul</button></div>' +
    '<p class="pencere-notu">Telefonu yazıp Bul\'a basın. Kayıtlı değilse yeni müşteri olarak eklenir.</p>' +
    sonuc +
    '<h3 class="tel-adim">2. Cihaz</h3>' +
    girdiAlani("Marka / model", "cihaz", v.cihaz, 'placeholder="örn. iPhone 11" autocomplete="off"') +
    girdiAlani("Seri no / IMEI", "seriNo", v.seriNo, 'autocomplete="off"') +
    '<fieldset class="tel-kume"><legend>Yanında gelenler</legend><div class="tel-cipler">' + aksesuarlar + "</div></fieldset>" +
    '<h3 class="tel-adim">3. Müşterinin şikâyeti</h3>' +
    metinAlani("Şikâyet", "sorun", v.sorun, 'placeholder="Sorun ne?"') +
    '<h3 class="tel-adim">4. Cihazın fotoğrafları</h3>' +
    ornekFotografSecimi(v.foto) +
    telefonHatasi() +
    '<button type="submit" class="tel-ana-dugme" data-odak="tel-kaydi-ac">Kaydı aç</button>' +
    "</form>";
}

function telefonRaporu(k) {
  const v = telefonEkrani.veri || {};
  const secili = v.durum || k.durum;
  const durumlar = RAPORDA_SECILEBILEN.map((d) =>
    '<label class="tel-cip"><input type="radio" name="durum" value="' + d + '"' + (d === secili ? " checked" : "") + "> " + d + "</label>").join("");
  return geriDugmesi("detay", "← Kayıt") +
    '<h2 class="tel-ekran-basligi" tabindex="-1" data-ekran-basligi>Rapor ekle · ' + kacis(k.no) + "</h2>" +
    '<form data-form="rapor" novalidate>' +
    metinAlani("Açıklama", "aciklama", v.aciklama, 'placeholder="Ne görüldü, ne yapıldı?"') +
    '<fieldset class="tel-kume"><legend>Durum</legend><div class="tel-cipler">' + durumlar + "</div></fieldset>" +
    '<fieldset class="tel-kume"><legend>Fotoğraflar</legend>' + ornekFotografSecimi(v.foto) + "</fieldset>" +
    telefonHatasi() +
    '<p class="pencere-notu">Rapor kaydedildikten sonra değiştirilemez ve silinemez; kayıt geçmişinde arşiv olarak kalır.</p>' +
    '<button type="submit" class="tel-ana-dugme" data-odak="tel-raporu-kaydet">Raporu kaydet</button>' +
    "</form>";
}

function telefonParcasi(k) {
  const t = telefonEkrani;
  const aranan = aramaMetni(String(t.parcaArama || "").trim());
  const parcalar = demoDurumu.parcalar.filter((p) => aranan === "" || aramaMetni(p.ad).includes(aranan) || aramaMetni(p.kod).includes(aranan));
  const satirlar = parcalar.map((p) => {
    const stok = p.stokAdedi > 0 ? "Stok: " + p.stokAdedi : "Stokta yok";
    if (p.id === t.secilenParcaId) {
      return '<form data-form="parca" class="tel-parca-secili" novalidate>' +
        '<div class="tel-parca-adi">' + kacis(p.ad) + '</div><div class="soluk-2">' + kacis(p.kod) + " · " + stok + "</div>" +
        girdiAlani("Kaç adet kullanıldı? (stokta " + p.stokAdedi + ")", "adet", (t.veri || {}).adet || "1", 'type="number" min="1" step="1" inputmode="numeric"') +
        telefonHatasi() +
        '<div class="tel-iki-dugme"><button type="button" class="tel-ikinci-dugme" data-eylem="parca-vazgec" data-odak="tel-parca-vazgec">Vazgeç</button>' +
        '<button type="submit" class="tel-ana-dugme" data-odak="tel-parca-ekle">Ekle</button></div></form>';
    }
    return '<button type="button" class="tel-parca" data-eylem="parca-sec" data-id="' + kacis(p.id) + '" data-odak="tel-parca-' + kacis(p.id) + '">' +
      '<span class="tel-parca-adi">' + kacis(p.ad) + '</span><span class="soluk-2">' + kacis(p.kod) + " · " + stok + "</span></button>";
  }).join("");

  return geriDugmesi("detay", "← Kayıt") +
    '<h2 class="tel-ekran-basligi" tabindex="-1" data-ekran-basligi>Parça ekle · ' + kacis(k.no) + "</h2>" +
    '<p class="pencere-notu">Kullandığınız parçaya dokunun; stoktan düşülür.</p>' +
    '<input type="search" class="girdi" aria-label="Parça ara" placeholder="Parça ara: ad ya da kod" data-giris="parca-arama" data-odak="tel-parca-arama" value="' + kacis(t.parcaArama) + '">' +
    (parcalar.length === 0 ? '<p class="soluk">Parça bulunamadı.</p>' : '<div class="tel-liste">' + satirlar + "</div>");
}

function telefonTeslimi(k) {
  const v = telefonEkrani.veri || {};
  const parcaToplami = toplamTutar(k) - (Number(k.iscilikUcreti) || 0);
  return geriDugmesi("detay", "← Kayıt") +
    '<h2 class="tel-ekran-basligi" tabindex="-1" data-ekran-basligi>Teslim et · ' + kacis(k.no) + "</h2>" +
    '<div class="soluk">' + kacis(k.cihaz) + " · " + kacis(k.musteriAdi) + "</div>" +
    '<form data-form="teslim" novalidate>' +
    metinAlani("Yapılan işlem", "yapilanIslem", v.yapilanIslem !== undefined ? v.yapilanIslem : k.yapilanIslem, 'placeholder="Cihaza ne yapıldı? (teslim formunda yazar)"') +
    '<h3 class="tel-adim">Parçalar ve ücret</h3>' +
    '<p class="soluk">Parçalar: ' + para(parcaToplami) + "</p>" +
    girdiAlani("İşçilik ücreti (₺)", "iscilikUcreti", v.iscilikUcreti !== undefined ? v.iscilikUcreti : String(k.iscilikUcreti || 0), 'inputmode="decimal" autocomplete="off"') +
    onayAlani("Ödeme alındı", "odendiMi", v.odendiMi !== undefined ? v.odendiMi : k.odendiMi) +
    '<div class="alan"><span id="imza-etiketi">Müşteri imzası</span>' +
    '<canvas class="imza-tuvali" role="img" aria-labelledby="imza-etiketi" aria-describedby="imza-aciklamasi"></canvas>' +
    '<span id="imza-aciklamasi" class="pencere-notu">Müşteri parmağıyla (bilgisayarda fareyle) imza atar.</span>' +
    '<button type="button" class="tel-metin-dugmesi" data-eylem="imza-temizle" data-odak="tel-imza-temizle">İmzayı temizle</button></div>' +
    telefonHatasi() +
    '<button type="submit" class="tel-ana-dugme" data-odak="tel-teslim-et">Teslim et</button>' +
    "</form>";
}

if (typeof module !== "undefined") module.exports = { telefonlaMusteriBul };
