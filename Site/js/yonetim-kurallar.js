// vulu yönetim sayfasının ekrandan bağımsız kuralları: talepleri süzme, durum sayıları ve SiteApi istekleri.

if (typeof require !== "undefined") Object.assign(globalThis, require("./yardimci.js"));

const TALEP_DURUMLARI = ["Yeni", "Arandı", "Demo kuruldu", "Satıldı", "Vazgeçti"];
const TALEP_SUZGECLERI = ["Tümü", "Yeni", "Arandı", "Demo kuruldu", "Sonuçlananlar"];
const SUNUCUYA_ULASILAMADI = "Sunucuya ulaşılamadı. Biraz sonra tekrar deneyin.";

// secim: "Tümü", bir durum ya da "Sonuçlananlar" (Satıldı + Vazgeçti).
// metin ad soyad, işletme ya da şehirde aranır; harf içermiyorsa telefonda rakamlarla da aranır.
function talepleriSuz(talepler, metin, secim) {
  const aranan = String(metin || "").trim();
  const kucuk = aramaMetni(aranan);
  return talepler.filter((t) => {
    if (secim === "Sonuçlananlar") {
      if (t.durum !== "Satıldı" && t.durum !== "Vazgeçti") return false;
    } else if (secim && secim !== "Tümü" && t.durum !== secim) {
      return false;
    }
    if (aranan === "") return true;
    const metinde = [t.adSoyad, t.isletme, t.sehir].some((alan) => aramaMetni(alan || "").includes(kucuk));
    return metinde || telefonEslesir(aranan, t.telefon || "");
  });
}

function durumSayilari(talepler) {
  const sayilar = {};
  for (const durum of TALEP_DURUMLARI) sayilar[durum] = 0;
  for (const t of talepler) {
    if (t.durum in sayilar) sayilar[t.durum]++;
  }
  return sayilar;
}

// "Ara" düğmesinin bağlantısı. +90 ile yazılmış numara uluslararası biçimde aranır.
function telBaglantisi(telefon) {
  const r = rakamlar(telefon);
  if (r === "") return "";
  return "tel:" + (r.length === 12 && r.startsWith("90") ? "+" + r : r);
}

// SiteApi'ye istek. secenekler: { method, govde } — govde nesneyse JSON olarak gönderilir.
// Cevap: { durum, veri (JSON gövde), mesaj (metin gövde) }. Ağ hatasında durum 0.
async function apiIstegi(apiAdresi, yol, secenekler, token, fetchFn) {
  const basliklar = {};
  const istek = { method: (secenekler && secenekler.method) || "GET", headers: basliklar };
  if (secenekler && secenekler.govde !== undefined) {
    basliklar["Content-Type"] = "application/json";
    istek.body = JSON.stringify(secenekler.govde);
  }
  if (token) basliklar.Authorization = "Bearer " + token;

  let cevap;
  let govde;
  try {
    cevap = await (fetchFn || fetch)(apiAdresi + yol, istek);
    govde = await cevap.text();
  } catch (hata) {
    return { durum: 0, veri: null, mesaj: SUNUCUYA_ULASILAMADI };
  }
  const tur = (cevap.headers && cevap.headers.get("content-type")) || "";
  if (tur.includes("application/json") && govde !== "") {
    try {
      return { durum: cevap.status, veri: JSON.parse(govde), mesaj: "" };
    } catch (hata) {
      return { durum: cevap.status, veri: null, mesaj: govde };
    }
  }
  return { durum: cevap.status, veri: null, mesaj: govde };
}

if (typeof module !== "undefined") {
  module.exports = { TALEP_DURUMLARI, TALEP_SUZGECLERI, talepleriSuz, durumSayilari, telBaglantisi, apiIstegi };
}
