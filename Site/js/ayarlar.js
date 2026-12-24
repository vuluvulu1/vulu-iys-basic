// SiteApi'nin adresi burada, tek yerde durur.
// Site bu bilgisayarda (localhost) açıldıysa yerel SiteApi'ye, değilse Render'daki SiteApi'ye bağlanılır.
var VULU_AYARLAR = {
  apiAdresi: (location.hostname === "localhost" || location.hostname === "127.0.0.1")
    ? "http://localhost:5060"
    : "https://vulu-site-api.onrender.com",
};
