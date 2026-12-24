const test = require("node:test");
const assert = require("node:assert");
const { apiAdresiBul } = require("../Site/js/ayarlar.js");

test("apiAdresiBul: localhost → yerel SiteApi", () => {
  assert.strictEqual(apiAdresiBul({ hostname: "localhost", origin: "http://localhost:5500" }), "http://localhost:5070");
  assert.strictEqual(apiAdresiBul({ hostname: "127.0.0.1", origin: "http://127.0.0.1:5500" }), "http://localhost:5070");
});

test("apiAdresiBul: Render'daki statik site → Render'daki SiteApi", () => {
  assert.strictEqual(
    apiAdresiBul({ hostname: "vulu-site.onrender.com", origin: "https://vulu-site.onrender.com" }),
    "https://vulu-site-api.onrender.com");
});

test("apiAdresiBul: diğer her yer (VDS) → sayfayla aynı adres", () => {
  assert.strictEqual(
    apiAdresiBul({ hostname: "iys.vuluvulu.com.tr", origin: "https://iys.vuluvulu.com.tr" }),
    "https://iys.vuluvulu.com.tr");
});

test("apiAdresiBul: onrender.com'a benzeyen başka alan adı Render sayılmaz", () => {
  assert.strictEqual(
    apiAdresiBul({ hostname: "sahte-onrender.com", origin: "https://sahte-onrender.com" }),
    "https://sahte-onrender.com");
});
