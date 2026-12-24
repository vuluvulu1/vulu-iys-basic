const test = require("node:test");
const assert = require("node:assert");
const y = require("../Site/js/yonetim-kurallar.js");

const liste = [
  { id: "1", adSoyad: "Kemal Arı", isletme: "Arı GSM", sehir: "Bolu", telefon: "0532 000 00 01", durum: "Yeni" },
  { id: "2", adSoyad: "Gül Sarı", isletme: "Sarı Elektronik", sehir: "Zonguldak", telefon: "0532 000 00 04", durum: "Arandı" },
  { id: "3", adSoyad: "Cem Kara", isletme: "Kara Servis", sehir: "Düzce", telefon: "0532 000 00 07", durum: "Satıldı" },
  { id: "4", adSoyad: "İpek Uçar", isletme: "Uçar Tamir", sehir: "Sakarya", telefon: "0532 000 00 08", durum: "Vazgeçti" },
];
const adlar = (l) => l.map((t) => t.adSoyad);

test("talepleriSuz: Türkçe harfle ve büyük harfle arama", () => {
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "BOLU", "Tümü")), ["Kemal Arı"]);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "ipek", "Tümü")), ["İpek Uçar"]);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "İPEK", "Tümü")), ["İpek Uçar"]);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "sarı elektronik", "Tümü")), ["Gül Sarı"]);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "  ", "Tümü")), adlar(liste));
});

test("talepleriSuz: telefon rakamlarla, farklı yazılışlarla bulunur", () => {
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "5320000004", "Tümü")), ["Gül Sarı"]);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "+90 532 000 00 04", "Tümü")), ["Gül Sarı"]);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "(0532) 000-00-07", "Tümü")), ["Cem Kara"]);
});

test("talepleriSuz: durum süzgeçleri", () => {
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "", "Sonuçlananlar")), ["Cem Kara", "İpek Uçar"]);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "", "Arandı")), ["Gül Sarı"]);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "", "Yeni")), ["Kemal Arı"]);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "", "Demo kuruldu")), []);
  assert.deepStrictEqual(adlar(y.talepleriSuz(liste, "kara", "Yeni")), []);
});

test("durumSayilari", () => {
  assert.deepStrictEqual(y.durumSayilari(liste), { "Yeni": 1, "Arandı": 1, "Demo kuruldu": 0, "Satıldı": 1, "Vazgeçti": 1 });
  assert.deepStrictEqual(y.durumSayilari([]), { "Yeni": 0, "Arandı": 0, "Demo kuruldu": 0, "Satıldı": 0, "Vazgeçti": 0 });
});

function sahteFetch(durum, govde, turu) {
  const cagrilar = [];
  const fn = async (adres, secenekler) => {
    cagrilar.push({ adres, secenekler });
    return {
      status: durum,
      ok: durum >= 200 && durum < 300,
      headers: { get: (ad) => (ad.toLowerCase() === "content-type" ? turu : null) },
      text: async () => govde,
    };
  };
  fn.cagrilar = cagrilar;
  return fn;
}

test("apiIstegi: JSON cevap ve token başlığı", async () => {
  const fetchFn = sahteFetch(200, '[{"id":"1"}]', "application/json; charset=utf-8");
  const sonuc = await y.apiIstegi("http://x", "/api/talepler", { method: "GET" }, "abc", fetchFn);
  assert.strictEqual(sonuc.durum, 200);
  assert.deepStrictEqual(sonuc.veri, [{ id: "1" }]);
  assert.strictEqual(fetchFn.cagrilar[0].adres, "http://x/api/talepler");
  assert.strictEqual(fetchFn.cagrilar[0].secenekler.headers.Authorization, "Bearer abc");
});

test("apiIstegi: gövde nesneyse JSON olarak gönderilir, token yoksa başlık yok", async () => {
  const fetchFn = sahteFetch(200, "", "");
  await y.apiIstegi("http://x", "/api/kimlik/giris", { method: "POST", govde: { kullaniciAdi: "vulu" } }, null, fetchFn);
  const s = fetchFn.cagrilar[0].secenekler;
  assert.strictEqual(s.body, '{"kullaniciAdi":"vulu"}');
  assert.strictEqual(s.headers["Content-Type"], "application/json");
  assert.strictEqual(s.headers.Authorization, undefined);
});

test("apiIstegi: 401 ve metin hatası", async () => {
  const yetkisiz = await y.apiIstegi("http://x", "/api/talepler", {}, "eski", sahteFetch(401, "", ""));
  assert.strictEqual(yetkisiz.durum, 401);
  const hatali = await y.apiIstegi("http://x", "/api/kimlik/giris", {}, null, sahteFetch(400, "Kullanıcı adı ya da şifre yanlış.", "text/plain; charset=utf-8"));
  assert.strictEqual(hatali.durum, 400);
  assert.strictEqual(hatali.mesaj, "Kullanıcı adı ya da şifre yanlış.");
});

test("apiIstegi: ağ hatası", async () => {
  const sonuc = await y.apiIstegi("http://x", "/api/talepler", {}, "abc", async () => { throw new TypeError("Failed to fetch"); });
  assert.deepStrictEqual(sonuc, { durum: 0, veri: null, mesaj: "Sunucuya ulaşılamadı. Biraz sonra tekrar deneyin." });
});

test("telBaglantisi: numara nasıl yazılmış olursa olsun aranabilir bağlantı", () => {
  assert.strictEqual(y.telBaglantisi("0532 000 00 01"), "tel:05320000001");
  assert.strictEqual(y.telBaglantisi("+90 (532) 000-00-01"), "tel:+905320000001");
  assert.strictEqual(y.telBaglantisi("532 000 00 01"), "tel:5320000001");
  assert.strictEqual(y.telBaglantisi("yok"), "");
});
