// Sitenin her yerinde kullanılan küçük yardımcı fonksiyonlar.

// Ziyaretçinin yazdığı bir metni sayfaya koymadan önce HTML karakterlerini yazıya çevirir.
// Böylece "<img onerror=...>" gibi bir metin çalışmaz, olduğu gibi görünür.
function kacis(metin) {
  if (metin === null || metin === undefined) return "";
  return String(metin)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 3750 → "3.750,00 ₺" (programdaki gibi)
function para(tutar) {
  return Number(tutar).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";
}

function ikiHane(sayi) {
  return String(sayi).padStart(2, "0");
}

// Date ya da sunucudan gelen ISO tarih → "24.12.2026 09:05"
function tarihSaat(tarih) {
  const t = new Date(tarih);
  return ikiHane(t.getDate()) + "." + ikiHane(t.getMonth() + 1) + "." + t.getFullYear() + " " +
    ikiHane(t.getHours()) + ":" + ikiHane(t.getMinutes());
}

// "+90 (555) 201-11-01" → "905552011101"
function rakamlar(metin) {
  return String(metin || "").replace(/\D/g, "");
}

// Telefonu WhatsApp'ın istediği biçime çevirir: başında 90 olan 12 hane.
function whatsappNumarasi(telefon) {
  const r = rakamlar(telefon);
  if (r.length === 12 && r.startsWith("90")) return r;
  if (r.length === 11 && r.startsWith("0")) return "9" + r;
  if (r.length === 10) return "90" + r;
  return r;
}

// Telefonun ülke ve şehir öneki olmayan kısmı: "+90 555 201 11 01" ve "0555 201 11 01" → "5552011101".
// Aramada aynı numaranın farklı yazılışları birbirini bulsun diye kullanılır.
function telefonCekirdegi(telefon) {
  let r = rakamlar(telefon);
  if (r.length === 12 && r.startsWith("90")) r = r.slice(2);
  if (r.startsWith("0")) r = r.slice(1);
  return r;
}

// Türkçe kurallarıyla küçük harf: "İ" → "i", "I" → "ı"
function trKucuk(metin) {
  return String(metin || "").toLocaleLowerCase("tr");
}

// Aramada kullanılan biçim: Türkçe küçük harf ve "ı" yerine "i".
// Türkçe klavyede büyük harfle yazılan "IPHONE" küçültülünce "ıphone" olur; yine de "iPhone"u bulsun.
function aramaMetni(metin) {
  return trKucuk(metin).replace(/ı/g, "i");
}

// Arama metni harf içermiyorsa telefon numarası olarak da aranır ("iphone 11" telefonlarla karışmasın).
// +90, baştaki 0, boşluk, tire ve parantez fark etmez.
function telefonEslesir(aranan, telefon) {
  const harfsiz = !/\p{L}/u.test(aranan) && rakamlar(aranan).length >= 3;
  const cekirdek = telefonCekirdegi(telefon);
  return harfsiz && cekirdek !== "" && cekirdek.includes(telefonCekirdegi(aranan));
}

if (typeof module !== "undefined") module.exports = { kacis, para, tarihSaat, rakamlar, telefonCekirdegi, whatsappNumarasi, trKucuk, aramaMetni, telefonEslesir };
