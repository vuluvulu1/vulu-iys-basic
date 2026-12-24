// SiteApi'nin adresi burada, tek yerde durur.
// - Bu bilgisayarda (localhost) açıldıysa yerel SiteApi'ye,
// - Render'daki statik sitede (*.onrender.com) Render'daki SiteApi'ye,
// - diğer her yerde (örn. VDS'te, sayfalar ve SiteApi aynı adreste) sayfanın kendi adresine bağlanılır.
function apiAdresiBul(konum) {
  if (konum.hostname === "localhost" || konum.hostname === "127.0.0.1") return "http://localhost:5070";
  if (konum.hostname.endsWith(".onrender.com")) return "https://vulu-site-api.onrender.com";
  return konum.origin;
}

var VULU_AYARLAR = {
  apiAdresi: typeof location !== "undefined" ? apiAdresiBul(location) : "",
};

if (typeof module !== "undefined") module.exports = { apiAdresiBul };
