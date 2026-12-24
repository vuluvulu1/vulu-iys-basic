// Ana sayfanın JavaScript'i: uyuyan sunucuyu uyandırma ve demo talep formu.
// Fonksiyonlar fetch'i parametre olarak alır; böylece Node testlerinde sahte bir fetch verilebilir.

const TALEP_ALINDI = "Talebiniz alındı. En kısa sürede sizi arayacağız.";
const TALEP_GONDERILEMEDI = "Talebiniz şu an gönderilemedi. Lütfen WhatsApp'tan ya da telefonla ulaşın.";
const WHATSAPP_ADRESI = "https://wa.me/[WHATSAPP_NUMARASI]?text=Merhaba%2C%20vulu%20%C4%B0YS%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum.";
const TELEFON_METNI = "[TELEFON]";

// Ücretsiz sunucu bir süre kullanılmayınca uyur. Site açılır açılmaz arka planda dürtülür ki
// ziyaretçi formu doldurana kadar uyanmış olsun. Sonucu önemli değil, hata yutulur.
function sunucuyuUyandir(apiAdresi, fetchFn) {
  try {
    Promise.resolve(fetchFn(apiAdresi + "/api/saglik")).catch(() => {});
  } catch (e) {
    // Uyandırma olmasa da site çalışır.
  }
}

// Talebi gönderir. Sunucu uyanıyorsa ilk istek bir dakikaya yakın sürebilir; en çok 90 saniye beklenir.
async function talepGonder(apiAdresi, veri, fetchFn, zamanAsimiMs = 90000) {
  const iptal = new AbortController();
  const sayac = setTimeout(() => iptal.abort(), zamanAsimiMs);
  try {
    const cevap = await fetchFn(apiAdresi + "/api/talepler", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(veri),
      signal: iptal.signal,
    });
    if (cevap.ok) return { tamam: true, mesaj: TALEP_ALINDI };
    if (cevap.status === 400 || cevap.status === 429) return { tamam: false, mesaj: await cevap.text() };
    return { tamam: false, mesaj: TALEP_GONDERILEMEDI };
  } catch (e) {
    return { tamam: false, mesaj: TALEP_GONDERILEMEDI };
  } finally {
    clearTimeout(sayac);
  }
}

// Verilen fonksiyonun Promise'i bitmeden gelen yeni çağrıları yok sayar (çift tıklama iki talep göndermesin).
function tekSeferlik(fn) {
  let bekleyen = null;
  return function (...argumanlar) {
    if (bekleyen) return bekleyen;
    bekleyen = Promise.resolve(fn.apply(this, argumanlar)).finally(() => { bekleyen = null; });
    return bekleyen;
  };
}

// Tarayıcıda yapılan ilk kontrol; asıl kontrolü sunucu yapar.
function formHatasi(veri) {
  const rakam = String(veri.telefon || "").replace(/\D/g, "").length;
  if (rakam < 10 || rakam > 13) return "Geçerli bir telefon numarası yazın.";
  if (!veri.kvkkOnay) return "KVKK aydınlatma metnini onaylamanız gerekiyor.";
  return null;
}

// Yalnızca tarayıcıda: formu SiteApi'ye bağlar.
function formuBagla(form, apiAdresi) {
  const dugme = form.querySelector("button[type=submit]");
  const sonucAlani = form.querySelector("[role=status]");
  const dugmeYazisi = dugme.textContent;

  function sonucuGoster(mesaj, basarili, iletisimEkle) {
    sonucAlani.className = "sonuc " + (basarili ? "basarili" : "hatali");
    sonucAlani.textContent = mesaj;
    if (iletisimEkle) {
      const satir = document.createElement("span");
      satir.style.display = "block";
      const baglanti = document.createElement("a");
      baglanti.href = WHATSAPP_ADRESI;
      baglanti.target = "_blank";
      baglanti.rel = "noopener";
      baglanti.textContent = "WhatsApp'tan yazın";
      satir.append(baglanti, " · Telefon: " + TELEFON_METNI);
      sonucAlani.append(satir);
    }
  }

  const gonder = tekSeferlik(async () => {
    const alanlar = form.elements;
    const veri = {
      adSoyad: alanlar.adSoyad.value,
      isletme: alanlar.isletme.value,
      telefon: alanlar.telefon.value,
      sehir: alanlar.sehir.value,
      teknisyenSayisi: alanlar.teknisyenSayisi.value,
      not: alanlar.not.value,
      kvkkOnay: alanlar.kvkkOnay.checked,
      website: alanlar.website.value,
    };

    const hata = formHatasi(veri);
    if (hata) {
      sonucuGoster(hata, false, false);
      return;
    }

    dugme.disabled = true;
    dugme.textContent = "Gönderiliyor...";
    sonucAlani.className = "sonuc";
    sonucAlani.textContent = "";
    try {
      const sonuc = await talepGonder(apiAdresi, veri, (url, secenekler) => fetch(url, secenekler));
      sonucuGoster(sonuc.mesaj, sonuc.tamam, sonuc.mesaj === TALEP_GONDERILEMEDI);
      if (sonuc.tamam) form.reset();
    } finally {
      dugme.disabled = false;
      dugme.textContent = dugmeYazisi;
    }
  });

  form.addEventListener("submit", (olay) => {
    olay.preventDefault();
    gonder();
  });
}

if (typeof document !== "undefined") {
  sunucuyuUyandir(VULU_AYARLAR.apiAdresi, (url) => fetch(url));
  const form = document.getElementById("talep-formu");
  if (form) formuBagla(form, VULU_AYARLAR.apiAdresi);
}

if (typeof module !== "undefined") module.exports = { sunucuyuUyandir, talepGonder, tekSeferlik, formHatasi };
