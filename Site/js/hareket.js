// Ana sayfanın hareketleri: telefonda üst menü, açılış sayaçları, kaydırınca belirme ve kendi kendine çalışan
// program görseli. Stiller css/hareket.css'te. "Hareketi azalt" açıksa ya da JavaScript yoksa sayfa sabit görünür.

// Program görselindeki döngünün adımları: ms, döngü başladıktan sonraki an.
const DONGU_ADIMLARI = [
  { ms: 1400, ad: "yeniKayit" },
  { ms: 3000, ad: "taramaBasla" },
  { ms: 5500, ad: "durumTamam" },
  { ms: 6000, ad: "bildirimGoster" },
  { ms: 8800, ad: "bildirimGizle" },
  { ms: 10500, ad: "basaDon" },
];

// Sayacın göstereceği sayılar: 1'den hedefe kadar.
function sayacDegerleri(hedef) {
  if (hedef <= 0) return [hedef];
  const degerler = [];
  for (let i = 1; i <= hedef; i++) degerler.push(i);
  return degerler;
}

// Ziyaretçi "hareketi azalt" ayarını açmadıysa hareket açıktır.
// (index.html'deki <head> betiği aynı kuralı satır içinde uygular.)
function hareketAcikMi(pencere) {
  if (!pencere.matchMedia) return false;
  return !pencere.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Telefondaki menüyü açar ya da kapatır; acik verilmezse tersine çevirir. Yeni durumu döndürür.
function menuyuDegistir(dugme, menu, acik) {
  const yeni = acik === undefined ? !menu.classList.contains("acik") : acik;
  menu.classList.toggle("acik", yeni);
  dugme.setAttribute("aria-expanded", yeni ? "true" : "false");
  dugme.setAttribute("aria-label", yeni ? "Menüyü kapat" : "Menüyü aç");
  return yeni;
}

// Döngüyü zamanlar: baslat() adımları sırayla isle(ad) ile işletir, "basaDon"da baştan başlar.
// durdur() bekleyenleri siler ve görseli başa sarar. İkinci kez baslat() üst üste döngü kurmaz.
function donguKontrolcusu(adimlar, isle, zaman = { setTimeout: (is, ms) => setTimeout(is, ms), clearTimeout: (n) => clearTimeout(n) }) {
  let bekleyenler = [];

  function temizle() {
    bekleyenler.forEach((n) => zaman.clearTimeout(n));
    bekleyenler = [];
  }

  function baslat() {
    temizle();
    adimlar.forEach((adim) => {
      bekleyenler.push(zaman.setTimeout(() => {
        isle(adim.ad);
        if (adim.ad === "basaDon") baslat();
      }, adim.ms));
    });
  }

  function durdur() {
    temizle();
    isle("basaDon");
  }

  return { baslat, durdur };
}

// Telefondaki menü: ☰ açar/kapatır; menüdeki bir bağlantı ya da Esc kapatır.
function menuyuBagla() {
  const dugme = document.querySelector(".menu-dugmesi");
  const menu = document.getElementById("ust-menu");
  if (!dugme || !menu) return;
  dugme.addEventListener("click", () => menuyuDegistir(dugme, menu));
  menu.addEventListener("click", (olay) => {
    if (olay.target.closest("a")) menuyuDegistir(dugme, menu, false);
  });
  document.addEventListener("keydown", (olay) => {
    if (olay.key === "Escape" && menu.classList.contains("acik")) {
      menuyuDegistir(dugme, menu, false);
      dugme.focus();
    }
  });
  // Düğme artık çalışıyor: telefonda menü ☰ ile açılsın (css/hareket.css). hareket.js yüklenemezse menü açık kalır.
  document.documentElement.classList.add("js-menu");
}

// Program görselindeki özet sayıları 0'dan hedefe sayarak getirir.
function sayaclariBaslat() {
  document.querySelectorAll("[data-say]").forEach((oge) => {
    const degerler = sayacDegerleri(Number(oge.dataset.say));
    oge.textContent = "0";
    let i = 0;
    setTimeout(() => {
      const zaman = setInterval(() => {
        oge.textContent = degerler[i++];
        if (i >= degerler.length) clearInterval(zaman);
      }, 900 / degerler.length);
    }, 400);
  });
}

// Giriş bölümü dışındaki başlık ve kartlar ekrana girerken sırayla süzülerek gelir (bir kez).
const BELIRENLER = ".bolum .ust-baslik, .bolum .baslik, .kart, .kart-cizgili, .akis-kutu, .adimlar li, .fiyat-karti, .on-izleme, #talep-formu";

function kaydirincaBelir() {
  const ogeler = [...document.querySelectorAll(BELIRENLER)].filter((oge) => !oge.closest("#ust"));
  ogeler.forEach((oge) => {
    const sira = [...oge.parentElement.children].filter((k) => k.matches(BELIRENLER)).indexOf(oge);
    oge.style.setProperty("--s", Math.min(sira, 5));
    oge.classList.add("gozuk");
  });
  if (!("IntersectionObserver" in window)) {
    ogeler.forEach((oge) => oge.classList.add("gorundu"));
    return;
  }
  const gozcu = new IntersectionObserver((girdiler) => girdiler.forEach((girdi) => {
    if (!girdi.isIntersecting) return;
    girdi.target.classList.add("gorundu");
    gozcu.unobserve(girdi.target);
  }), { threshold: 0.15 });
  ogeler.forEach((oge) => gozcu.observe(oge));
}

// Yeni satır düşünce giriş bölümü zıplamasın: liste 3 satırlık yer ayırır. Dar ekranda satırlar iki satıra
// kırılabildiği için en uzun satır esas alınır; ekran döndürülünce yer her yeni kayıttan önce yeniden ölçülür.
function listeYeriniAyir(liste) {
  liste.style.minHeight = "";
  const satirlar = [...liste.children].filter((s) => !s.classList.contains("yeni-satir"));
  const enUzun = Math.max(...satirlar.map((s) => s.offsetHeight));
  const bosluk = parseFloat(getComputedStyle(liste).rowGap) || 0;
  liste.style.minHeight = (enUzun * 3 + bosluk * 2) + "px";
}

// Döngünün her adımı program görselinde ne değiştirir. Yalnızca programın gerçekten yaptığı işler gösterilir.
function vitrinAdimi(ad) {
  const liste = document.getElementById("vitrin-liste");
  const durum = document.getElementById("vitrin-durum");
  const bugun = document.querySelector("[data-bugun]");
  const qr = document.querySelector(".vitrin-qr");
  const bildirim = document.querySelector(".vitrin-bildirim");

  if (ad === "yeniKayit") {
    listeYeriniAyir(liste);
    const satir = liste.firstElementChild.cloneNode(true);
    satir.classList.add("yeni-satir");
    const parcalar = satir.querySelectorAll("span");
    parcalar[0].textContent = "SK-00041";
    parcalar[1].textContent = "Galaxy A54 · Mert Aydın";
    parcalar[2].removeAttribute("id");
    parcalar[2].className = "durum-yeni";
    parcalar[2].textContent = "Yeni";
    liste.prepend(satir);
    bugun.textContent = "3";
  } else if (ad === "taramaBasla") {
    qr.classList.add("tara");
  } else if (ad === "durumTamam") {
    qr.classList.remove("tara");
    durum.className = "durum-tamam parla";
    durum.textContent = "Tamamlandı";
  } else if (ad === "bildirimGoster") {
    bildirim.classList.add("goster");
  } else if (ad === "bildirimGizle") {
    bildirim.classList.remove("goster");
  } else if (ad === "basaDon") {
    liste.querySelectorAll(".yeni-satir").forEach((s) => s.remove());
    durum.className = "durum-devam";
    durum.textContent = "Devam ediyor";
    bugun.textContent = bugun.dataset.say;
    qr.classList.remove("tara");
    bildirim.classList.remove("goster");
  }
}

// Döngü yalnızca görsel ekrandayken ve sekme öndeyken çalışır; değilse durur ve başa sarar.
function vitriniBaslat() {
  const vitrin = document.querySelector(".vitrin");
  const liste = document.getElementById("vitrin-liste");
  if (!vitrin || !liste || !("IntersectionObserver" in window)) return;

  listeYeriniAyir(liste);

  const dongu = donguKontrolcusu(DONGU_ADIMLARI, vitrinAdimi);
  let ekranda = false;
  let calisiyor = false;
  function guncelle() {
    const calismali = ekranda && document.visibilityState === "visible";
    if (calismali && !calisiyor) dongu.baslat();
    if (!calismali && calisiyor) dongu.durdur();
    calisiyor = calismali;
  }
  new IntersectionObserver((girdiler) => {
    ekranda = girdiler[0].isIntersecting;
    guncelle();
  }).observe(vitrin);
  document.addEventListener("visibilitychange", guncelle);
}

if (typeof document !== "undefined") {
  menuyuBagla();
  if (document.documentElement.classList.contains("hareketli")) {
    sayaclariBaslat();
    kaydirincaBelir();
    vitriniBaslat();
  }
}

if (typeof module !== "undefined") module.exports = { DONGU_ADIMLARI, sayacDegerleri, hareketAcikMi, menuyuDegistir, donguKontrolcusu };
