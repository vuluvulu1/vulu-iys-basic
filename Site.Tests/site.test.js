const test = require("node:test");
const assert = require("node:assert");
const { talepGonder, tekSeferlik, sunucuyuUyandir } = require("../Site/js/site.js");

const GONDERILEMEDI = "Talebiniz şu an gönderilemedi. Lütfen WhatsApp'tan ya da telefonla ulaşın.";

function sahteFetch(status, govde, kayit) {
  return (url, secenekler) => {
    if (kayit) kayit.push({ url, secenekler });
    return Promise.resolve({ ok: status >= 200 && status < 300, status, text: () => Promise.resolve(govde) });
  };
}

test("talepGonder: 200 → alındı mesajı ve doğru istek", async () => {
  const kayit = [];
  const sonuc = await talepGonder("http://x", { telefon: "0532 000 00 01", kvkkOnay: true }, sahteFetch(200, "{}", kayit));
  assert.deepStrictEqual(sonuc, { tamam: true, mesaj: "Talebiniz alındı. En kısa sürede sizi arayacağız." });
  assert.strictEqual(kayit.length, 1);
  assert.strictEqual(kayit[0].url, "http://x/api/talepler");
  assert.strictEqual(kayit[0].secenekler.method, "POST");
  assert.strictEqual(kayit[0].secenekler.headers["Content-Type"], "application/json");
  assert.strictEqual(JSON.parse(kayit[0].secenekler.body).telefon, "0532 000 00 01");
});

test("talepGonder: 400 → sunucunun metni", async () => {
  const sonuc = await talepGonder("http://x", {}, sahteFetch(400, "KVKK aydınlatma metnini onaylamanız gerekiyor."));
  assert.deepStrictEqual(sonuc, { tamam: false, mesaj: "KVKK aydınlatma metnini onaylamanız gerekiyor." });
});

test("talepGonder: 429 → sınır metni", async () => {
  const metin = "Kısa sürede çok fazla talep gönderildi. Bir süre sonra tekrar deneyin ya da WhatsApp'tan yazın.";
  const sonuc = await talepGonder("http://x", {}, sahteFetch(429, metin));
  assert.deepStrictEqual(sonuc, { tamam: false, mesaj: metin });
});

test("talepGonder: 500 → gönderilemedi metni", async () => {
  const sonuc = await talepGonder("http://x", {}, sahteFetch(500, "Internal Server Error"));
  assert.deepStrictEqual(sonuc, { tamam: false, mesaj: GONDERILEMEDI });
});

test("talepGonder: ağ hatası → gönderilemedi metni", async () => {
  const sonuc = await talepGonder("http://x", {}, () => Promise.reject(new TypeError("Failed to fetch")));
  assert.deepStrictEqual(sonuc, { tamam: false, mesaj: GONDERILEMEDI });
});

test("talepGonder: zaman aşımı → gönderilemedi metni", async () => {
  // Hiç bitmeyen istek; yalnızca iptal edilince reddeder.
  const bitmeyen = (url, secenekler) => new Promise((_, reddet) => {
    secenekler.signal.addEventListener("abort", () => reddet(new Error("AbortError")));
  });
  const sonuc = await talepGonder("http://x", {}, bitmeyen, 20);
  assert.deepStrictEqual(sonuc, { tamam: false, mesaj: GONDERILEMEDI });
});

test("tekSeferlik: bekleyen çağrı varken ikinci çağrı yeniden çalıştırmaz", async () => {
  let sayac = 0;
  let bitir;
  const fn = tekSeferlik(() => { sayac++; return new Promise(r => { bitir = r; }); });
  const p1 = fn();
  const p2 = fn();
  assert.strictEqual(sayac, 1);
  assert.strictEqual(p1, p2);
  bitir("tamam");
  assert.strictEqual(await p1, "tamam");
  fn();
  assert.strictEqual(sayac, 2);
});

test("sunucuyuUyandir: hata fırlatmaz, yakalanmamış ret bırakmaz", async () => {
  let yakalanmamis = false;
  const dinleyici = () => { yakalanmamis = true; };
  process.on("unhandledRejection", dinleyici);
  const kayit = [];
  assert.doesNotThrow(() => sunucuyuUyandir("http://x", (url) => { kayit.push(url); return Promise.reject(new Error("uyuyor")); }));
  await new Promise(r => setTimeout(r, 20));
  process.off("unhandledRejection", dinleyici);
  assert.strictEqual(yakalanmamis, false);
  assert.deepStrictEqual(kayit, ["http://x/api/saglik"]);
});
