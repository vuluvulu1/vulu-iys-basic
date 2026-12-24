// Tarayıcı testleri için Site/ klasörünü sunan küçük bir dosya sunucusu.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const KOK = path.join(__dirname, "..", "..", "Site");
const TURLER = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function siteSunucusuAc(port) {
  const sunucu = http.createServer((istek, cevap) => {
    const yol = decodeURIComponent(new URL(istek.url, "http://localhost").pathname);
    const dosya = path.join(KOK, yol === "/" ? "index.html" : yol);
    if (!dosya.startsWith(KOK) || !fs.existsSync(dosya) || fs.statSync(dosya).isDirectory()) {
      cevap.writeHead(404);
      cevap.end("yok");
      return;
    }
    cevap.writeHead(200, { "Content-Type": TURLER[path.extname(dosya)] || "application/octet-stream" });
    fs.createReadStream(dosya).pipe(cevap);
  });
  return new Promise((coz) => {
    sunucu.listen(port, "127.0.0.1", () => {
      coz({
        adres: "http://localhost:" + sunucu.address().port,
        kapat: () => new Promise((bitti) => sunucu.close(() => bitti())),
      });
    });
  });
}

module.exports = { siteSunucusuAc };
