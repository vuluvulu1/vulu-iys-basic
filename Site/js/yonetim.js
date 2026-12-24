// vulu yönetim sayfası: vulu çalışanları demo taleplerini ve çalışan hesaplarını buradan izler.
// Süzme ve sunucuyla konuşma kuralları yonetim-kurallar.js'te; bu dosya ekranları çizer.
// Ziyaretçinin ya da sunucunun gönderdiği her metin kacis()'ten geçerek sayfaya yazılır.

const OTURUM_KAPANDI = "Oturumunuz kapandı, tekrar giriş yapın.";
const GENEL_HATA = "Bir sorun oldu. Biraz sonra tekrar deneyin.";
const YONETIM_MENUSU = [
  { ad: "talepler", etiket: "Demo talepleri" },
  { ad: "calisanlar", etiket: "Çalışanlar" },
  { ad: "sifre", etiket: "Şifre değiştir" },
];
const ROZET_SINIFI = {
  "Yeni": "r-yeni",
  "Arandı": "r-arandi",
  "Demo kuruldu": "r-demo",
  "Satıldı": "r-satildi",
  "Vazgeçti": "r-vazgecti",
};

const yonetim = {
  token: null,
  calisan: null,
  ekran: "hazirlaniyor", // hazirlaniyor | baglanti-yok | giris | talepler | calisanlar | sifre
  girisMesaji: null, // { metin, hata }
  talepler: [],
  yuklendi: false,
  bilgi: "",
  arama: "",
  secim: "Tümü",
  seciliId: null,
  detayMesaji: null,
  notTaslaklari: {},
  calisanlar: [],
  calisanlarYuklendi: false,
  calisanMesaji: null,
};

function yonetimKoku() {
  return document.getElementById("yonetim");
}

// ---------- Oturum ----------

function oturumuOku() {
  try {
    yonetim.token = sessionStorage.getItem("vuluToken");
    yonetim.calisan = JSON.parse(sessionStorage.getItem("vuluCalisan") || "null");
  } catch (hata) {
    yonetim.token = null;
    yonetim.calisan = null;
  }
  if (!yonetim.token || !yonetim.calisan) oturumuSil();
}

function oturumuKaydet(token, calisan) {
  yonetim.token = token;
  yonetim.calisan = calisan;
  sessionStorage.setItem("vuluToken", token);
  sessionStorage.setItem("vuluCalisan", JSON.stringify(calisan));
}

function oturumuSil() {
  yonetim.token = null;
  yonetim.calisan = null;
  sessionStorage.removeItem("vuluToken");
  sessionStorage.removeItem("vuluCalisan");
}

// Oturumla birlikte ekrandaki bütün bilgiler de silinir.
function girisEkraninaDon(metin, hata) {
  oturumuSil();
  Object.assign(yonetim, {
    girisMesaji: metin ? { metin, hata } : null,
    talepler: [], yuklendi: false, bilgi: "", arama: "", secim: "Tümü", seciliId: null,
    detayMesaji: null, notTaslaklari: {}, calisanlar: [], calisanlarYuklendi: false, calisanMesaji: null,
  });
  ekranaGec("giris");
}

// SiteApi'ye oturumdaki token ile istek. 401 gelirse oturum kapanır ve null döner.
// Cevap gelene kadar oturum kapandıysa ya da değiştiyse cevap yok sayılır (null).
async function sunucuya(yol, secenekler) {
  const token = yonetim.token;
  const sonuc = await apiIstegi(VULU_AYARLAR.apiAdresi, yol, secenekler || {}, token);
  if (yonetim.token !== token) return null;
  if (sonuc.durum === 401 && token) {
    girisEkraninaDon(OTURUM_KAPANDI, true);
    return null;
  }
  return sonuc;
}

function basariliMi(sonuc) {
  return sonuc.durum >= 200 && sonuc.durum < 300;
}

// Sunucunun kısa metin cevabı (ör. "Bu kullanıcı adı zaten var.") olduğu gibi gösterilir.
function hataMetni(sonuc, yedek) {
  if (sonuc.durum === 0) return sonuc.mesaj;
  if (sonuc.durum >= 400 && sonuc.durum < 500 && sonuc.mesaj && sonuc.mesaj.length <= 300) return sonuc.mesaj;
  return yedek || GENEL_HATA;
}

// ---------- Çizim yardımcıları ----------

function bolumuYaz(id, html) {
  const yer = document.getElementById(id);
  if (yer) yer.innerHTML = html;
}

// Yeniden çizimden sonra odak aynı işi gören öğeye döner.
function odagiKoruyarak(degistir) {
  const aktif = document.activeElement;
  const anahtar = aktif && aktif.getAttribute ? aktif.getAttribute("data-odak") : null;
  degistir();
  if (!anahtar) return;
  const yeni = yonetimKoku().querySelector('[data-odak="' + CSS.escape(anahtar) + '"]');
  if (yeni && yeni !== document.activeElement) yeni.focus({ preventScroll: true });
}

function mesajHtml(mesaj) {
  if (!mesaj) return "";
  return '<span class="' + (mesaj.hata ? "hatali" : "basarili") + '">' + kacis(mesaj.metin) + "</span>";
}

function formMesaji(form, metin, hata) {
  const yer = form.querySelector(".sonuc");
  yer.className = "sonuc " + (hata ? "hatali" : "basarili");
  yer.textContent = metin;
}

// Gönderilirken düğme kapalı durur; iki kez basılınca istek iki kez gitmez.
async function formuGonder(form, is) {
  const dugme = form.querySelector('[type="submit"]');
  if (dugme.disabled) return;
  dugme.disabled = true;
  try {
    await is();
  } finally {
    if (dugme.isConnected) dugme.disabled = false;
  }
}

// Bu yılınsa yıl yazılmaz: "24.12 11:42".
function kisaTarih(tarih) {
  const metin = tarihSaat(tarih);
  return new Date(tarih).getFullYear() === new Date().getFullYear() ? metin.slice(0, 5) + metin.slice(10) : metin;
}

function rozet(durum) {
  return '<span class="y-rozet ' + (ROZET_SINIFI[durum] || "r-diger") + '">' + kacis(durum) + "</span>";
}

// ---------- Sayfa iskeleti ----------

function girisliMi() {
  return Boolean(yonetim.token) && YONETIM_MENUSU.some((m) => m.ad === yonetim.ekran);
}

function ustCubukHtml() {
  let sag = "";
  if (girisliMi()) {
    sag = '<span class="y-giris-yapan">Giriş yapan: <strong>' + kacis(yonetim.calisan.adSoyad) + "</strong></span>" +
      '<button type="button" class="dugme dugme-cizgili y-kucuk-dugme" data-eylem="cikis">Çıkış yap</button>';
  }
  return '<header class="y-ust"><div class="y-ust-ic">' +
    '<div class="logo"><span class="logo-vulu">vulu</span><span class="y-logo-alt">yönetim</span></div>' +
    '<div class="y-bosluk"></div>' + sag + "</div></header>";
}

function menuHtml() {
  const yeni = yonetim.yuklendi ? durumSayilari(yonetim.talepler)["Yeni"] : 0;
  return YONETIM_MENUSU.map((m) => {
    const sayi = m.ad === "talepler" && yeni > 0
      ? ' <span class="y-sayi">' + yeni + '</span><span class="ekran-okuyucu"> yeni</span>'
      : "";
    return '<button type="button" data-eylem="ekran" data-ekran="' + m.ad + '" data-odak="menu-' + m.ad + '"' +
      (yonetim.ekran === m.ad ? ' aria-current="page"' : "") + ">" + m.etiket + sayi + "</button>";
  }).join("");
}

function ekranHtml() {
  switch (yonetim.ekran) {
    case "hazirlaniyor":
      return '<div class="y-ortala"><p class="y-buyuk-yazi" role="status">Sunucu hazırlanıyor...</p>' +
        '<p class="soluk">Sunucu bir süre kullanılmayınca uykuya geçer; ilk açılış bir dakika kadar sürebilir.</p></div>';
    case "baglanti-yok":
      return '<div class="y-ortala"><p class="y-buyuk-yazi" role="alert">' + kacis(SUNUCUYA_ULASILAMADI) + "</p>" +
        '<button type="button" class="dugme dugme-ana" data-eylem="tekrar">Tekrar dene</button></div>';
    case "giris": return girisHtml();
    case "talepler": return talepEkraniHtml();
    case "calisanlar": return calisanEkraniHtml();
    case "sifre": return sifreEkraniHtml();
  }
  return "";
}

function ciz() {
  const icerik = girisliMi()
    ? '<div class="y-govde"><nav class="y-menu" id="y-menu" aria-label="Yönetim menüsü">' + menuHtml() + "</nav>" +
      '<main class="y-icerik">' + ekranHtml() + "</main></div>"
    : '<main class="y-tek">' + ekranHtml() + "</main>";
  yonetimKoku().innerHTML = ustCubukHtml() + icerik;
}

function menuyuGuncelle() {
  odagiKoruyarak(() => bolumuYaz("y-menu", menuHtml()));
}

function ekranaGec(ad) {
  yonetim.ekran = ad;
  ciz();
  const odak = ad === "giris"
    ? yonetimKoku().querySelector('input[name="kullaniciAdi"]')
    : yonetimKoku().querySelector("[data-baslik]");
  if (odak) odak.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  if (ad === "talepler") talepleriYukle();
  if (ad === "calisanlar") calisanlariYukle();
}

async function baslat() {
  oturumuOku();
  yonetim.ekran = "hazirlaniyor";
  ciz();
  // Render'daki sunucu uyuyor olabilir; önce uyanması beklenir.
  const sonuc = await apiIstegi(VULU_AYARLAR.apiAdresi, "/api/saglik", {}, null);
  if (!basariliMi(sonuc)) {
    yonetim.ekran = "baglanti-yok";
    ciz();
    const dugme = yonetimKoku().querySelector('[data-eylem="tekrar"]');
    if (dugme) dugme.focus();
    return;
  }
  ekranaGec(yonetim.token ? "talepler" : "giris");
}

// ---------- Giriş ----------

function girisHtml() {
  const m = yonetim.girisMesaji;
  return '<div class="y-giris-kutusu">' +
    '<h1 class="y-baslik" tabindex="-1" data-baslik>Giriş</h1>' +
    '<p class="soluk">Bu sayfa yalnızca vulu çalışanları içindir.</p>' +
    '<form class="y-form" data-form="giris" novalidate>' +
    '<label class="alan">Kullanıcı adı<input class="girdi" type="text" name="kullaniciAdi" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30"></label>' +
    '<label class="alan">Şifre<input class="girdi" type="password" name="sifre" autocomplete="current-password" maxlength="200"></label>' +
    '<button type="submit" class="dugme dugme-ana dugme-buyuk">Giriş yap</button>' +
    '<p class="sonuc ' + (m && !m.hata ? "basarili" : "hatali") + '" role="alert">' + (m ? kacis(m.metin) : "") + "</p>" +
    "</form></div>";
}

async function girisYap(form) {
  const veri = { kullaniciAdi: form.kullaniciAdi.value.trim(), sifre: form.sifre.value };
  if (veri.kullaniciAdi === "" || veri.sifre === "") {
    formMesaji(form, "Kullanıcı adını ve şifreyi yazın.", true);
    return;
  }
  formMesaji(form, "", true);
  const sonuc = await apiIstegi(VULU_AYARLAR.apiAdresi, "/api/kimlik/giris", { method: "POST", govde: veri }, null);
  if (basariliMi(sonuc) && sonuc.veri && sonuc.veri.token && sonuc.veri.calisan) {
    oturumuKaydet(sonuc.veri.token, sonuc.veri.calisan);
    yonetim.girisMesaji = null;
    ekranaGec("talepler");
    return;
  }
  formMesaji(form, hataMetni(sonuc, "Giriş yapılamadı. Biraz sonra tekrar deneyin."), true);
  form.sifre.value = "";
  form.sifre.focus();
}

function cikisYap() {
  const token = yonetim.token;
  // Sunucudaki oturum da kapatılır; cevabı beklenmez.
  apiIstegi(VULU_AYARLAR.apiAdresi, "/api/kimlik/cikis", { method: "POST" }, token);
  girisEkraninaDon("Çıkış yaptınız.", false);
}

// ---------- Demo talepleri ----------

function gorunenTalepler() {
  return talepleriSuz(yonetim.talepler, yonetim.arama, yonetim.secim);
}

function seciliTalep() {
  return yonetim.talepler.find((t) => t.id === yonetim.seciliId) || null;
}

function talepEkraniHtml() {
  return '<div class="y-talepler">' +
    '<div class="y-sol">' +
    '<div class="y-baslik-satiri"><h1 class="y-baslik" tabindex="-1" data-baslik>Demo talepleri</h1>' +
    '<button type="button" class="dugme dugme-cizgili y-kucuk-dugme" data-eylem="yenile" data-odak="yenile">Yenile</button></div>' +
    '<p class="y-alt">Sitedeki formdan gelen başvurular. En yenisi en üstte.</p>' +
    '<p class="y-bilgi" id="y-bilgi" role="status"></p>' +
    '<div class="y-sayaclar" id="y-sayaclar"></div>' +
    '<div class="y-arac">' +
    '<label class="alan y-arama">Ara<input class="girdi" type="search" data-giris="arama" placeholder="Ad, işletme, telefon ya da şehir" value="' + kacis(yonetim.arama) + '"></label>' +
    '<div class="y-suzgecler" role="group" aria-label="Duruma göre süz" id="y-suzgecler"></div>' +
    "</div>" +
    '<div class="y-tablo-kabi" id="y-tablo"></div>' +
    "</div>" +
    '<aside class="y-detay" id="y-detay" aria-label="Seçili talep"></aside>' +
    "</div>";
}

function sayaclarHtml() {
  const sayilar = durumSayilari(yonetim.talepler);
  return TALEP_DURUMLARI.map((d) =>
    '<div class="y-sayac"><div class="y-sayac-adi">' + d + '</div><div class="y-sayac-degeri" data-durum="' + d + '">' +
    (yonetim.yuklendi ? sayilar[d] : "–") + "</div></div>").join("");
}

function suzgeclerHtml() {
  return TALEP_SUZGECLERI.map((s) =>
    '<button type="button" class="y-cip" data-eylem="suz" data-secim="' + s + '" data-odak="suz-' + s + '" aria-pressed="' +
    (yonetim.secim === s) + '">' + s + "</button>").join("");
}

function tabloHtml() {
  const liste = gorunenTalepler();
  let govde;
  if (!yonetim.yuklendi) {
    govde = '<tr><td colspan="7" class="y-bos">Talepler yükleniyor...</td></tr>';
  } else if (liste.length === 0) {
    govde = '<tr><td colspan="7" class="y-bos">' + (yonetim.talepler.length === 0 ? "Henüz talep yok." : "Aramaya uyan talep yok.") + "</td></tr>";
  } else {
    govde = liste.map((t) => {
      const secili = t.id === yonetim.seciliId;
      const id = kacis(t.id);
      return '<tr data-id="' + id + '" data-eylem="sec"' + (secili ? ' class="secili"' : "") + ">" +
        '<td class="y-soluk-hucre">' + kisaTarih(t.tarih) + "</td>" +
        '<td class="ad-hucresi"><button type="button" class="y-satir-dugmesi" data-eylem="sec" data-id="' + id + '" data-odak="sec-' + id + '"' +
        (secili ? ' aria-current="true"' : "") + ">" + kacis(t.adSoyad) + "</button></td>" +
        "<td>" + kacis(t.isletme) + "</td>" +
        "<td>" + kacis(t.sehir) + "</td>" +
        "<td>" + kacis(t.telefon) + "</td>" +
        "<td>" + kacis(t.teknisyenSayisi) + "</td>" +
        "<td>" + rozet(t.durum) + "</td></tr>";
    }).join("");
  }
  return '<table class="y-tablo talep-tablosu"><thead><tr>' +
    '<th scope="col">Tarih</th><th scope="col">Ad soyad</th><th scope="col">İşletme</th><th scope="col">Şehir</th>' +
    '<th scope="col">Telefon</th><th scope="col"><abbr title="Teknisyen sayısı">Tekn.</abbr></th><th scope="col">Durum</th>' +
    "</tr></thead><tbody>" + govde + "</tbody></table>";
}

function detayHtml() {
  const t = seciliTalep();
  if (!t) {
    return '<p class="soluk">' + (yonetim.talepler.length > 0 ? "Listeden bir talep seçin." : "Seçilecek talep yok.") + "</p>";
  }
  const ust = [t.isletme, t.sehir, t.teknisyenSayisi ? t.teknisyenSayisi + " teknisyen" : ""]
    .filter((x) => x).map(kacis).join(" · ");
  const tel = telBaglantisi(t.telefon);
  const whatsapp = whatsappNumarasi(t.telefon);
  const baglantilar = tel
    ? '<div class="y-iletisim"><a class="dugme dugme-ana" href="' + kacis(tel) + '">Ara · ' + kacis(t.telefon) + "</a>" +
      '<a class="dugme dugme-cizgili" href="https://wa.me/' + kacis(whatsapp) + '" target="_blank" rel="noopener">WhatsApp</a></div>'
    : "";
  const not = t.not ? '<div class="y-form-notu"><div class="y-kucuk-etiket">Formdaki notu</div>' + kacis(t.not) + "</div>" : "";
  const durumlar = TALEP_DURUMLARI.map((d) =>
    '<button type="button" class="y-durum-dugmesi" data-eylem="durum" data-durum="' + d + '" data-odak="durum-' + d + '" aria-pressed="' +
    (t.durum === d) + '">' + d + "</button>").join("");
  const gecmis = (t.gecmis || []).slice().reverse();
  const gecmisHtml = gecmis.length === 0
    ? '<p class="soluk y-kucuk">Henüz geçmiş yok. Durum değişiklikleri ve notlar burada, ekleyenin adıyla görünür.</p>'
    : '<ol class="y-gecmis">' + gecmis.map((g) =>
      '<li><div class="y-gecmis-ust">' + tarihSaat(g.tarih) + " · " + kacis(g.kullaniciAdi) + "</div><div>" + kacis(g.aciklama) + "</div></li>").join("") + "</ol>";
  const m = yonetim.detayMesaji;

  return '<div class="y-detay-ust"><h2 class="y-detay-adi" tabindex="-1" data-detay-basligi>' + kacis(t.adSoyad) + "</h2>" + rozet(t.durum) + "</div>" +
    (ust ? '<div class="y-detay-alt">' + ust + "</div>" : "") +
    '<div class="y-kucuk soluk">Talep: ' + tarihSaat(t.tarih) + "</div>" +
    baglantilar + not +
    '<h3 class="y-ara-baslik">Durumu değiştir</h3>' +
    '<div class="y-durumlar" role="group" aria-label="Talep durumu">' + durumlar + "</div>" +
    '<form class="y-not-formu" data-form="not" novalidate>' +
    '<label class="alan">Not ekle<textarea class="girdi" name="metin" rows="3" maxlength="1000" data-giris="not" data-odak="not" placeholder="Örn. yarın 14:00\'te tekrar aranacak">' +
    kacis(yonetim.notTaslaklari[t.id] || "") + "</textarea></label>" +
    '<button type="submit" class="dugme dugme-cizgili" data-odak="not-kaydet">Notu kaydet</button>' +
    "</form>" +
    '<p class="y-detay-mesaji" role="status">' + mesajHtml(m) + "</p>" +
    '<h3 class="y-ara-baslik">Geçmiş</h3>' + gecmisHtml +
    '<div class="y-sil-alani"><button type="button" class="y-sil" data-eylem="sil" data-odak="sil">Talebi sil (KVKK)</button>' +
    '<p class="soluk y-kucuk">Kişi bilgilerinin silinmesini isterse. Talep ve geçmişi geri getirilemez.</p></div>';
}

function listeyiGuncelle() {
  if (yonetim.ekran !== "talepler") return;
  odagiKoruyarak(() => {
    bolumuYaz("y-sayaclar", sayaclarHtml());
    bolumuYaz("y-suzgecler", suzgeclerHtml());
    bolumuYaz("y-tablo", tabloHtml());
    bolumuYaz("y-menu", menuHtml());
  });
}

function detayiGuncelle() {
  if (yonetim.ekran !== "talepler") return;
  odagiKoruyarak(() => bolumuYaz("y-detay", detayHtml()));
}

function bilgiyiYaz(metin) {
  yonetim.bilgi = metin;
  const yer = document.getElementById("y-bilgi");
  if (yer) yer.textContent = metin;
}

async function talepleriYukle() {
  const sonuc = await sunucuya("/api/talepler");
  if (!sonuc || yonetim.ekran !== "talepler") return;
  if (basariliMi(sonuc) && Array.isArray(sonuc.veri)) {
    yonetim.talepler = sonuc.veri;
    yonetim.yuklendi = true;
    if (!seciliTalep()) yonetim.seciliId = yonetim.talepler.length > 0 ? yonetim.talepler[0].id : null;
    bilgiyiYaz("");
  } else {
    bilgiyiYaz(hataMetni(sonuc, "Talepler alınamadı. Biraz sonra Yenile'ye basın."));
  }
  listeyiGuncelle();
  detayiGuncelle();
}

function talebiSec(id) {
  if (!yonetim.talepler.some((t) => t.id === id)) return;
  yonetim.seciliId = id;
  yonetim.detayMesaji = null;
  listeyiGuncelle();
  detayiGuncelle();
  // Dar ekranda detay listenin altındadır: odak ve görünüm detaya geçer.
  const sol = yonetimKoku().querySelector(".y-sol");
  const detay = document.getElementById("y-detay");
  if (sol && detay && detay.offsetTop > sol.offsetTop + 10) {
    const baslik = detay.querySelector("[data-detay-basligi]");
    if (baslik) baslik.focus();
  }
}

function talebiYenile(yeni) {
  const sira = yonetim.talepler.findIndex((t) => t.id === yeni.id);
  if (sira >= 0) yonetim.talepler[sira] = yeni;
}

function talebiCikar(id) {
  const once = gorunenTalepler();
  const sira = once.findIndex((t) => t.id === id);
  yonetim.talepler = yonetim.talepler.filter((t) => t.id !== id);
  delete yonetim.notTaslaklari[id];
  if (yonetim.seciliId === id) {
    const sonra = gorunenTalepler();
    const yeni = sonra[Math.max(0, Math.min(sira, sonra.length - 1))] || yonetim.talepler[0] || null;
    yonetim.seciliId = yeni ? yeni.id : null;
    yonetim.detayMesaji = null;
  }
}

function talepYolu(id) {
  return "/api/talepler/" + encodeURIComponent(id);
}

// Talep bu arada başka bir çalışan tarafından silinmişse listeden kalkar.
function talepYokMu(sonuc, id) {
  if (sonuc.durum !== 404) return false;
  talebiCikar(id);
  bilgiyiYaz("Bu talep artık yok; başka biri silmiş olabilir. Listeden kaldırıldı.");
  return true;
}

async function durumDegistir(durum) {
  const t = seciliTalep();
  if (!t || t.durum === durum) return;
  const sonuc = await sunucuya(talepYolu(t.id) + "/durum", { method: "PUT", govde: { durum } });
  if (!sonuc) return;
  if (basariliMi(sonuc) && sonuc.veri) {
    talebiYenile(sonuc.veri);
    if (yonetim.seciliId === t.id) yonetim.detayMesaji = { metin: "Durum değişti: " + durum + ".", hata: false };
  } else if (!talepYokMu(sonuc, t.id) && yonetim.seciliId === t.id) {
    yonetim.detayMesaji = { metin: hataMetni(sonuc), hata: true };
  }
  listeyiGuncelle();
  detayiGuncelle();
}

async function notEkle(form) {
  const t = seciliTalep();
  if (!t) return;
  const metin = form.metin.value.trim();
  if (metin === "") {
    yonetim.detayMesaji = { metin: "Not boş olamaz.", hata: true };
    detayiGuncelle();
    return;
  }
  const sonuc = await sunucuya(talepYolu(t.id) + "/notlar", { method: "POST", govde: { metin } });
  if (!sonuc) return;
  if (basariliMi(sonuc) && sonuc.veri) {
    talebiYenile(sonuc.veri);
    delete yonetim.notTaslaklari[t.id];
    if (yonetim.seciliId === t.id) yonetim.detayMesaji = { metin: "Not kaydedildi.", hata: false };
  } else if (!talepYokMu(sonuc, t.id) && yonetim.seciliId === t.id) {
    yonetim.detayMesaji = { metin: hataMetni(sonuc), hata: true };
  }
  listeyiGuncelle();
  detayiGuncelle();
}

async function talebiSil() {
  const t = seciliTalep();
  if (!t) return;
  if (!window.confirm("Bu talep ve geçmişi kalıcı olarak silinsin mi?")) return;
  const sonuc = await sunucuya(talepYolu(t.id), { method: "DELETE" });
  if (!sonuc) return;
  if (basariliMi(sonuc) || sonuc.durum === 404) {
    talebiCikar(t.id);
    bilgiyiYaz("Talep silindi.");
    listeyiGuncelle();
    detayiGuncelle();
    const odak = document.querySelector("#y-detay [data-detay-basligi]") || yonetimKoku().querySelector("[data-baslik]");
    if (odak) odak.focus({ preventScroll: true });
    return;
  }
  yonetim.detayMesaji = { metin: hataMetni(sonuc), hata: true };
  detayiGuncelle();
}

// ---------- Çalışanlar ----------

function calisanEkraniHtml() {
  return '<div class="y-dar-icerik">' +
    '<h1 class="y-baslik" tabindex="-1" data-baslik>Çalışanlar</h1>' +
    '<p class="y-alt">Bu sayfaya girebilen vulu çalışanları. Pasif yapılan hesap giriş yapamaz.</p>' +
    '<p class="y-bilgi" id="y-calisan-mesaji" role="status"></p>' +
    '<div class="y-tablo-kabi" id="y-calisan-tablosu"></div>' +
    '<section class="y-kart" aria-labelledby="y-yeni-calisan"><h2 id="y-yeni-calisan" class="y-kart-basligi">Yeni çalışan ekle</h2>' +
    '<form class="y-form y-iki-sutun" data-form="calisan-ekle" novalidate>' +
    '<label class="alan">Ad soyad<input class="girdi" type="text" name="adSoyad" autocomplete="off" maxlength="100"></label>' +
    '<label class="alan">Kullanıcı adı<input class="girdi" type="text" name="kullaniciAdi" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="30" aria-describedby="y-kullanici-ipucu"></label>' +
    '<label class="alan">Şifre<input class="girdi" type="password" name="sifre" autocomplete="new-password" maxlength="200" aria-describedby="y-sifre-ipucu"></label>' +
    '<div class="y-ipuclari"><p id="y-kullanici-ipucu">Kullanıcı adı 3–30 karakter: harf, rakam, nokta ve alt çizgi.</p>' +
    '<p id="y-sifre-ipucu">Şifre en az 8 karakter. Çalışan girdikten sonra kendi şifresini değiştirebilir.</p></div>' +
    '<button type="submit" class="dugme dugme-ana">Çalışanı ekle</button>' +
    '<p class="sonuc" role="status"></p>' +
    "</form></section></div>";
}

function calisanTablosuHtml() {
  let govde;
  if (!yonetim.calisanlarYuklendi) {
    govde = '<tr><td colspan="4" class="y-bos">Çalışanlar yükleniyor...</td></tr>';
  } else {
    govde = yonetim.calisanlar.map((c) => {
      const id = kacis(c.id);
      const islem = c.id === yonetim.calisan.id
        ? '<span class="soluk">Siz</span>'
        : '<button type="button" class="dugme dugme-cizgili y-kucuk-dugme" data-eylem="aktiflik" data-id="' + id + '" data-aktif="' + !c.aktifMi +
          '" data-odak="aktiflik-' + id + '">' + (c.aktifMi ? "Pasif yap" : "Aktif yap") + "</button>";
      return "<tr><td>" + kacis(c.adSoyad) + "</td><td>" + kacis(c.kullaniciAdi) + "</td>" +
        '<td><span class="' + (c.aktifMi ? "y-aktif" : "y-pasif") + '">' + (c.aktifMi ? "Aktif" : "Pasif") + "</span></td>" +
        "<td>" + islem + "</td></tr>";
    }).join("");
  }
  return '<table class="y-tablo calisan-tablosu"><thead><tr><th scope="col">Ad soyad</th><th scope="col">Kullanıcı adı</th>' +
    '<th scope="col">Durum</th><th scope="col"><span class="ekran-okuyucu">İşlem</span></th></tr></thead><tbody>' + govde + "</tbody></table>";
}

function calisanlariGuncelle() {
  if (yonetim.ekran !== "calisanlar") return;
  odagiKoruyarak(() => bolumuYaz("y-calisan-tablosu", calisanTablosuHtml()));
  const yer = document.getElementById("y-calisan-mesaji");
  if (yer) yer.innerHTML = mesajHtml(yonetim.calisanMesaji);
}

async function calisanlariYukle() {
  yonetim.calisanMesaji = null;
  calisanlariGuncelle();
  const sonuc = await sunucuya("/api/calisanlar");
  if (!sonuc || yonetim.ekran !== "calisanlar") return;
  if (basariliMi(sonuc) && Array.isArray(sonuc.veri)) {
    yonetim.calisanlar = sonuc.veri;
    yonetim.calisanlarYuklendi = true;
  } else {
    yonetim.calisanMesaji = { metin: hataMetni(sonuc, "Çalışanlar alınamadı."), hata: true };
  }
  calisanlariGuncelle();
}

async function aktifligiDegistir(id, aktifMi) {
  const c = yonetim.calisanlar.find((x) => x.id === id);
  if (!c) return;
  const sonuc = await sunucuya("/api/calisanlar/" + encodeURIComponent(id) + "/aktif", { method: "PUT", govde: { aktifMi } });
  if (!sonuc) return;
  if (basariliMi(sonuc)) {
    c.aktifMi = aktifMi;
    yonetim.calisanMesaji = { metin: c.adSoyad + (aktifMi ? " aktif yapıldı." : " pasif yapıldı; artık giriş yapamaz."), hata: false };
  } else {
    yonetim.calisanMesaji = { metin: hataMetni(sonuc), hata: true };
  }
  calisanlariGuncelle();
}

async function calisanEkle(form) {
  const veri = { kullaniciAdi: form.kullaniciAdi.value.trim(), adSoyad: form.adSoyad.value.trim(), sifre: form.sifre.value };
  const sonuc = await sunucuya("/api/calisanlar", { method: "POST", govde: veri });
  if (!sonuc) return;
  if (basariliMi(sonuc) && sonuc.veri) {
    yonetim.calisanlar.push(sonuc.veri);
    form.reset();
    formMesaji(form, sonuc.veri.adSoyad + " eklendi. Kullanıcı adı: " + sonuc.veri.kullaniciAdi, false);
    calisanlariGuncelle();
    return;
  }
  formMesaji(form, hataMetni(sonuc), true);
}

// ---------- Şifre değiştir ----------

function sifreEkraniHtml() {
  return '<div class="y-dar-icerik">' +
    '<h1 class="y-baslik" tabindex="-1" data-baslik>Şifre değiştir</h1>' +
    '<p class="y-alt">Giriş yaptığınız hesabın (' + kacis(yonetim.calisan.kullaniciAdi) + ") şifresi değişir.</p>" +
    '<form class="y-kart y-form y-sifre-formu" data-form="sifre" novalidate>' +
    '<label class="alan">Şu anki şifre<input class="girdi" type="password" name="eskiSifre" autocomplete="current-password" maxlength="200"></label>' +
    '<label class="alan">Yeni şifre<input class="girdi" type="password" name="yeniSifre" autocomplete="new-password" maxlength="200" aria-describedby="y-yeni-sifre-ipucu"></label>' +
    '<label class="alan">Yeni şifre (tekrar)<input class="girdi" type="password" name="yeniSifreTekrar" autocomplete="new-password" maxlength="200"></label>' +
    '<p class="y-ipucu" id="y-yeni-sifre-ipucu">En az 8 karakter.</p>' +
    '<button type="submit" class="dugme dugme-ana">Şifreyi değiştir</button>' +
    '<p class="sonuc" role="status"></p>' +
    "</form></div>";
}

async function sifreDegistir(form) {
  const eskiSifre = form.eskiSifre.value;
  const yeniSifre = form.yeniSifre.value;
  if (eskiSifre === "" || yeniSifre === "" || form.yeniSifreTekrar.value === "") {
    formMesaji(form, "Üç alanı da doldurun.", true);
    return;
  }
  if (yeniSifre !== form.yeniSifreTekrar.value) {
    formMesaji(form, "Yeni şifreler aynı değil.", true);
    return;
  }
  const sonuc = await sunucuya("/api/kimlik/sifre-degistir", { method: "POST", govde: { eskiSifre, yeniSifre } });
  if (!sonuc) return;
  if (basariliMi(sonuc)) {
    form.reset();
    formMesaji(form, "Şifreniz değiştirildi.", false);
    return;
  }
  formMesaji(form, hataMetni(sonuc), true);
}

// ---------- Olaylar ----------

function olaylariBagla() {
  const kok = yonetimKoku();
  kok.addEventListener("click", (olay) => {
    const hedef = olay.target.closest("[data-eylem]");
    if (!hedef || !kok.contains(hedef)) return;
    const eylem = hedef.dataset.eylem;
    if (eylem === "ekran") ekranaGec(hedef.dataset.ekran);
    else if (eylem === "cikis") cikisYap();
    else if (eylem === "tekrar") baslat();
    else if (eylem === "yenile") talepleriYukle();
    else if (eylem === "suz") { yonetim.secim = hedef.dataset.secim; listeyiGuncelle(); }
    else if (eylem === "sec") talebiSec(hedef.dataset.id);
    else if (eylem === "durum") durumDegistir(hedef.dataset.durum);
    else if (eylem === "sil") talebiSil();
    else if (eylem === "aktiflik") aktifligiDegistir(hedef.dataset.id, hedef.dataset.aktif === "true");
  });
  kok.addEventListener("input", (olay) => {
    const ad = olay.target.dataset ? olay.target.dataset.giris : null;
    if (ad === "arama") {
      yonetim.arama = olay.target.value;
      listeyiGuncelle();
    } else if (ad === "not" && yonetim.seciliId) {
      yonetim.notTaslaklari[yonetim.seciliId] = olay.target.value;
    }
  });
  kok.addEventListener("submit", (olay) => {
    olay.preventDefault();
    const form = olay.target;
    const isler = { giris: girisYap, not: notEkle, "calisan-ekle": calisanEkle, sifre: sifreDegistir };
    const is = isler[form.dataset.form];
    if (is) formuGonder(form, () => is(form));
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    olaylariBagla();
    baslat();
  });
}
