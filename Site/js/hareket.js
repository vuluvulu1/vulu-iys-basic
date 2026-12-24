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

if (typeof document !== "undefined") {
  menuyuBagla();
  if (document.documentElement.classList.contains("hareketli")) {
    sayaclariBaslat();
    kaydirincaBelir();
  }
}

if (typeof module !== "undefined") module.exports = { DONGU_ADIMLARI, sayacDegerleri, hareketAcikMi, menuyuDegistir };
