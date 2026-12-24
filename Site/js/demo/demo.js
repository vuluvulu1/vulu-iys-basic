// Canlı demonun ortak parçaları: veriler, görünüm seçimi, yeniden çizim, odak ve iki görünümün paylaştığı pencereler.
// Her eylemden sonra ciz() seçili görünümü baştan çizer. Ziyaretçinin yazdığı her değer kacis()'ten geçer.

if (typeof require !== "undefined") Object.assign(globalThis, require("../yardimci.js"), require("./kurallar.js"));

var demoDurumu = null;
var gorunum = typeof location !== "undefined" && location.hash === "#telefon" ? "telefon" : "masaustu";

// Açık pencerenin anahtarı ve pencereyi açan öğe: pencere açılınca ilk alana, kapanınca açan düğmeye odaklanılır.
let sonPencereAnahtari = "";
let pencereyiAcanOdak = "";

const DURUM_SINIFI = {
  "Beklemede": "d-beklemede",
  "Devam ediyor": "d-devam",
  "Tamamlandı": "d-tamam",
  "Teslim edildi": "d-teslim",
  "İptal edildi": "d-iptal",
};

function demoyuBaslat() {
  demoDurumu = demoVerisiniOlustur(new Date());
  masaustuSifirla();
  telefonSifirla();
  sonPencereAnahtari = "";
  ciz();
}

// Seçili görünümün eylem, form ve yazı işleyicileri
function ekran() {
  if (gorunum === "telefon") return { ciz: telefonCiz, eylem: telefonEylem, form: telefonFormu, giris: telefonGirisi };
  return { ciz: masaustuCiz, eylem: masaustuEylem, form: masaustuFormu, giris: masaustuGirisi };
}

function ciz() {
  const kok = document.getElementById("demo-alani");
  const odak = document.activeElement;
  const odakAdi = odak && kok.contains(odak) ? odak.getAttribute("data-odak") : null;
  const secim = odakAdi && typeof odak.selectionStart === "number" ? [odak.selectionStart, odak.selectionEnd] : null;

  ekran().ciz(kok);
  for (const dugme of document.querySelectorAll("[data-gorunum]")) {
    dugme.setAttribute("aria-pressed", String(dugme.dataset.gorunum === gorunum));
  }
  odagiYerlestir(kok, odakAdi, secim);
  // Kural hatası formun altında kalmasın.
  const uyari = kok.querySelector('[role="alert"]');
  if (uyari) uyari.scrollIntoView({ block: "nearest" });
}

// Yeniden çizimden sonra odak aynı data-odak değerli öğeye, imleç de aynı yere döner (arama kutusu yazarken odağı kaybetmez).
function odagiYerlestir(kok, odakAdi, secim) {
  const pencere = kok.querySelector('[role="dialog"]');
  const anahtar = pencere ? pencere.dataset.pencere : "";

  if (anahtar && anahtar !== sonPencereAnahtari) {
    if (!sonPencereAnahtari) pencereyiAcanOdak = odakAdi || "";
    sonPencereAnahtari = anahtar;
    // Alanı olan pencerede ilk alana; olmayanda (önizlemeler) pencerenin kendisine odaklanılır, üstü görünür kalır.
    const ilk = pencere.querySelector("input, select, textarea");
    (ilk || pencere).focus();
    return;
  }
  if (!anahtar && sonPencereAnahtari) {
    sonPencereAnahtari = "";
    odakAdi = pencereyiAcanOdak;
  }
  if (!odakAdi) return;
  const oge = kok.querySelector('[data-odak="' + CSS.escape(odakAdi) + '"]');
  if (!oge) return;
  oge.focus({ preventScroll: true });
  if (secim && typeof oge.setSelectionRange === "function") {
    try {
      oge.setSelectionRange(secim[0], secim[1]);
    } catch (hata) {
      // Bazı alan türleri (number, select) imleç konumu taşımaz.
    }
  }
}

// Formdaki alanları düz bir nesneye çevirir. Adı "[]" ile biten onay kutuları dizi olur.
function formVerisi(form) {
  const veri = {};
  for (const oge of form.elements) {
    if (!oge.name) continue;
    if (oge.name.endsWith("[]")) {
      const ad = oge.name.slice(0, -2);
      veri[ad] = veri[ad] || [];
      if (oge.checked) veri[ad].push(oge.value);
    } else if (oge.type === "checkbox") {
      veri[oge.name] = oge.checked;
    } else if (oge.type === "radio") {
      if (oge.checked) veri[oge.name] = oge.value;
    } else {
      veri[oge.name] = oge.value;
    }
  }
  return veri;
}

// Pencerelerde Tab, pencerenin içinde döner.
function odagiPenceredeTut(olay, pencere) {
  const ogeler = [...pencere.querySelectorAll("input, select, textarea, button, a[href]")].filter((o) => !o.disabled);
  if (ogeler.length === 0) return;
  const ilk = ogeler[0];
  const son = ogeler[ogeler.length - 1];
  if (olay.shiftKey && document.activeElement === ilk) {
    olay.preventDefault();
    son.focus();
  } else if (!olay.shiftKey && document.activeElement === son) {
    olay.preventDefault();
    ilk.focus();
  }
}

function olaylariBagla() {
  const kok = document.getElementById("demo-alani");

  // Tıklamalar tek dinleyiciyle, data-eylem üzerinden yakalanır.
  kok.addEventListener("click", (olay) => {
    const oge = olay.target.closest("[data-eylem]");
    if (!oge || !kok.contains(oge) || oge.disabled) return;
    ekran().eylem(oge.dataset.eylem, oge);
    ciz();
  });
  kok.addEventListener("submit", (olay) => {
    olay.preventDefault();
    ekran().form(olay.target.dataset.form, formVerisi(olay.target));
    ciz();
  });
  kok.addEventListener("input", (olay) => {
    const ad = olay.target.dataset.giris;
    if (!ad) return;
    ekran().giris(ad, olay.target.value);
    ciz();
  });
  document.addEventListener("keydown", (olay) => {
    const pencere = kok.querySelector('[role="dialog"]');
    if (!pencere) return;
    if (olay.key === "Escape") {
      olay.preventDefault();
      ekran().eylem("pencere-kapat", pencere);
      ciz();
    } else if (olay.key === "Tab") {
      odagiPenceredeTut(olay, pencere);
    }
  });

  for (const dugme of document.querySelectorAll("[data-gorunum]")) {
    dugme.addEventListener("click", () => {
      gorunum = dugme.dataset.gorunum;
      history.replaceState(null, "", "#" + gorunum);
      ciz();
    });
  }
  document.getElementById("bastan-baslat").addEventListener("click", demoyuBaslat);
}

// ---------- İki görünümün paylaştığı çizim parçaları ----------

function durumRozeti(durum) {
  return '<span class="durum-rozeti ' + (DURUM_SINIFI[durum] || "") + '">' + kacis(durum) + "</span>";
}

// Telefonda rapora eklenen "fotoğraflar": gerçek fotoğraf değil, sitede çizilmiş basit cihaz görselleri.
const ORNEK_FOTOGRAFLAR = [
  { adres: "img/ornek-ekran.svg", ad: "Kırık ekran" },
  { adres: "img/ornek-kasa.svg", ad: "Laptop kasası" },
  { adres: "img/ornek-etiket.svg", ad: "Seri no etiketi" },
];

// Yalnızca demonun kendi ürettiği resimler gösterilir: örnek fotoğraflar ve tuvalde atılan imza.
function fotograflarHtml(fotograflar) {
  const resimler = (fotograflar || []).map((f) => {
    const ornek = ORNEK_FOTOGRAFLAR.find((o) => o.adres === f);
    if (ornek) return { adres: f, alt: "Örnek fotoğraf: " + ornek.ad };
    // Demoda tuvalden gelen tek resim müşterinin imzasıdır.
    if (/^data:image\/png;base64,/.test(f)) return { adres: f, alt: "Müşteri imzası" };
    return null;
  }).filter(Boolean);
  if (resimler.length === 0) return "";
  return '<div class="gecmis-fotograflari">' +
    resimler.map((r) => '<img src="' + kacis(r.adres) + '" alt="' + kacis(r.alt) + '" width="72" height="72">').join("") +
    "</div>";
}

function alanKimligi(ad) {
  return "alan-" + ad;
}

function girdiAlani(etiket, ad, deger, ek) {
  return '<div class="alan"><label for="' + alanKimligi(ad) + '">' + etiket + "</label>" +
    '<input class="girdi" id="' + alanKimligi(ad) + '" name="' + ad + '" data-odak="' + alanKimligi(ad) + '" value="' +
    kacis(deger === undefined || deger === null ? "" : deger) + '" ' + (ek || "") + "></div>";
}

function metinAlani(etiket, ad, deger, ek) {
  return '<div class="alan"><label for="' + alanKimligi(ad) + '">' + etiket + "</label>" +
    '<textarea class="girdi" rows="3" id="' + alanKimligi(ad) + '" name="' + ad + '" data-odak="' + alanKimligi(ad) + '" ' + (ek || "") + ">" +
    kacis(deger || "") + "</textarea></div>";
}

// secenekler: [değer, yazı] çiftleri
function secimAlani(etiket, ad, secenekler, secili) {
  const liste = secenekler.map(([deger, yazi]) =>
    '<option value="' + kacis(deger) + '"' + (String(deger) === String(secili) ? " selected" : "") + ">" + kacis(yazi) + "</option>").join("");
  return '<div class="alan"><label for="' + alanKimligi(ad) + '">' + etiket + "</label>" +
    '<select class="girdi" id="' + alanKimligi(ad) + '" name="' + ad + '" data-odak="' + alanKimligi(ad) + '">' + liste + "</select></div>";
}

function onayAlani(etiket, ad, isaretli) {
  return '<label class="onay-satiri"><input type="checkbox" class="onay-kutusu" name="' + ad + '" data-odak="' + alanKimligi(ad) + '"' +
    (isaretli ? " checked" : "") + "> " + etiket + "</label>";
}

// Pencere: role="dialog", başlığa aria-labelledby; kural hatası role="alert" ile görünür.
// form verilirse içerik bir forma sarılır ve Vazgeç / Kaydet düğmeleri eklenir; verilmezse yalnız Kapat düğmesi olur.
function pencereCiz(secenek) {
  const hata = secenek.hata ? '<p class="pencere-hatasi" role="alert">' + kacis(secenek.hata) + "</p>" : "";
  let icerik;
  if (secenek.form) {
    icerik = '<form data-form="' + secenek.form + '" novalidate>' + secenek.govde + hata +
      '<div class="pencere-dugmeleri">' +
      '<button type="button" class="dugme dugme-cizgili" data-eylem="pencere-kapat">Vazgeç</button>' +
      '<button type="submit" class="dugme dugme-ana" data-odak="kaydet">' + (secenek.dugme || "Kaydet") + "</button>" +
      "</div></form>";
  } else {
    icerik = secenek.govde + hata +
      '<div class="pencere-dugmeleri"><button type="button" class="dugme dugme-ana" data-eylem="pencere-kapat">Kapat</button></div>';
  }
  return '<div class="pencere-perde">' +
    '<div class="pencere' + (secenek.genis ? " pencere-genis" : "") + '" role="dialog" aria-modal="true" aria-labelledby="pencere-baslik" tabindex="-1" data-pencere="' + kacis(secenek.anahtar) + '">' +
    '<h2 id="pencere-baslik">' + kacis(secenek.baslik) + "</h2>" + icerik + "</div></div>";
}

function whatsappOnizlemesi(kayit) {
  return '<p class="soluk-2">Alıcı: ' + kacis(kayit.musteriAdi) + " · " + kacis(kayit.musteriTelefon || "telefon yok") + "</p>" +
    '<div class="whatsapp-balonu">' + kacis(whatsappMesaji(kayit)) + "</div>" +
    '<p class="pencere-notu">Gerçek programda bu mesaj WhatsApp\'ta hazır açılır.</p>';
}

// Kabul ve teslim formunun basit önizlemesi; başlıklar programın hazırladığı PDF'teki gibidir.
function formOnizlemesi(kayit, teslim) {
  const satir = (baslik, deger) => "<dt>" + baslik + "</dt><dd>" + kacis(deger || "-") + "</dd>";
  const teslimSatiri = kayit.gecmis.filter((g) => g.aciklama.includes("→ Teslim edildi")).pop();
  let html = '<div class="form-onizleme">' +
    '<div class="form-ust">' +
    '<div class="form-qr" role="img" aria-label="Kayıt numarasının QR kodu">QR</div>' +
    '<div class="form-isletme">' + kacis(demoDurumu.isletmeAdi) + "</div>" +
    '<div class="form-sag"><div class="form-adi">' + (teslim ? "CİHAZ TESLİM FORMU" : "SERVİS KABUL FORMU") + "</div>" +
    "<div>Kayıt no: " + kacis(kayit.no) + "</div>" +
    "<div>Tarih: " + tarihSaat(teslim && teslimSatiri ? teslimSatiri.tarih : kayit.acilisTarihi) + "</div></div>" +
    "</div>" +
    "<h3>Müşteri</h3><dl>" + satir("Ad soyad", kayit.musteriAdi) + satir("Telefon", kayit.musteriTelefon) + "</dl>" +
    "<h3>Cihaz</h3><dl>" + satir("Cihaz", kayit.cihaz) + satir("Seri no / IMEI", kayit.seriNo) +
    satir("Aksesuarlar", kayit.aksesuarlar) + satir("Bildirilen sorun", kayit.sorun) +
    satir("Kabul tarihi", tarihSaat(kayit.acilisTarihi)) + "</dl>";

  if (teslim) {
    html += "<h3>Yapılan işlem</h3><p>" + kacis(kayit.yapilanIslem || "-") + "</p>";
    if (kayit.parcalar.length > 0) {
      html += "<h3>Kullanılan parçalar</h3><div class=\"tablo-kutusu\"><table><thead><tr><th>Parça</th><th>Adet</th><th>Birim fiyat</th><th>Tutar</th></tr></thead><tbody>" +
        kayit.parcalar.map((s) => "<tr><td>" + kacis(s.ad) + "</td><td>" + s.adet + "</td><td>" + para(s.birimFiyat) + "</td><td>" + para(s.adet * s.birimFiyat) + "</td></tr>").join("") +
        "</tbody></table></div>";
    }
    const parcaToplami = toplamTutar(kayit) - (Number(kayit.iscilikUcreti) || 0);
    html += "<h3>Ücret</h3><dl>" + satir("İşçilik", para(kayit.iscilikUcreti)) + satir("Parçalar", para(parcaToplami)) +
      '<dt class="form-toplam">Toplam</dt><dd class="form-toplam">' + para(toplamTutar(kayit)) + "</dd>" +
      satir("Ödeme", kayit.odendiMi ? "Ödendi" : "Ödenmedi") + "</dl>";
  }

  const musteriImzasi = teslim && kayit.imza && /^data:image\//.test(kayit.imza)
    ? '<img src="' + kacis(kayit.imza) + '" alt="Müşterinin imzası" class="form-imza">' : "";
  html += '<div class="form-imzalar">' +
    '<div class="form-imza-kutusu">' + musteriImzasi + "<strong>" + (teslim ? "Cihazı teslim alan (müşteri)" : "Cihazı teslim eden (müşteri)") + "</strong><span>Ad soyad / imza</span></div>" +
    '<div class="form-imza-kutusu"><strong>' + (teslim ? "Cihazı teslim eden (işletme)" : "Cihazı teslim alan (işletme)") + "</strong><span>Ad soyad / imza</span></div>" +
    "</div></div>" +
    '<p class="pencere-notu">Gerçek programda form PDF olarak açılır; oradan yazdırılır.</p>';
  return html;
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    olaylariBagla();
    demoyuBaslat();
  });
}

if (typeof module !== "undefined") module.exports = { formVerisi, durumRozeti, fotograflarHtml, ORNEK_FOTOGRAFLAR };
