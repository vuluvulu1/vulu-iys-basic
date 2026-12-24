const test = require("node:test");
const assert = require("node:assert");
const { DONGU_ADIMLARI, sayacDegerleri, hareketAcikMi, menuyuDegistir, donguKontrolcusu } = require("../Site/js/hareket.js");

// Sahte DOM öğesi: setAttribute ile yazılanlar `oz`'de, sınıflar bir Set'te.
function sahteOge() {
  const siniflar = new Set();
  return {
    oz: {},
    setAttribute(ad, deger) { this.oz[ad] = String(deger); },
    classList: {
      add: (s) => siniflar.add(s),
      remove: (s) => siniflar.delete(s),
      toggle: (s, acik) => (acik ? siniflar.add(s) : siniflar.delete(s), acik),
      contains: (s) => siniflar.has(s),
    },
  };
}

test("döngü adımları sırayla ve 10,5 sn'de başa döner", () => {
  assert.deepStrictEqual(DONGU_ADIMLARI.map((a) => a.ad),
    ["yeniKayit", "taramaBasla", "durumTamam", "bildirimGoster", "bildirimGizle", "basaDon"]);
  for (let i = 1; i < DONGU_ADIMLARI.length; i++) assert.ok(DONGU_ADIMLARI[i].ms > DONGU_ADIMLARI[i - 1].ms);
  assert.strictEqual(DONGU_ADIMLARI.at(-1).ms, 10500);
});

test("sayacDegerleri: 1'den hedefe", () => {
  assert.deepStrictEqual(sayacDegerleri(3), [1, 2, 3]);
  assert.deepStrictEqual(sayacDegerleri(0), [0]);
});

test("hareketAcikMi: azalt ayarı ve matchMedia yokluğu", () => {
  const pencere = (azalt) => ({ matchMedia: (s) => ({ matches: azalt && s.includes("reduce") }) });
  assert.strictEqual(hareketAcikMi(pencere(false)), true);
  assert.strictEqual(hareketAcikMi(pencere(true)), false);
  assert.strictEqual(hareketAcikMi({}), false);
});

test("menuyuDegistir: açar, kapatır, aria yazar", () => {
  const dugme = sahteOge(), menu = sahteOge();
  assert.strictEqual(menuyuDegistir(dugme, menu), true);
  assert.strictEqual(dugme.oz["aria-expanded"], "true");
  assert.strictEqual(dugme.oz["aria-label"], "Menüyü kapat");
  assert.ok(menu.classList.contains("acik"));

  assert.strictEqual(menuyuDegistir(dugme, menu), false);
  assert.strictEqual(dugme.oz["aria-expanded"], "false");
  assert.strictEqual(dugme.oz["aria-label"], "Menüyü aç");
  assert.ok(!menu.classList.contains("acik"));

  assert.strictEqual(menuyuDegistir(dugme, menu, false), false);
  assert.ok(!menu.classList.contains("acik"));
});

// Sahte zamanlayıcı: setTimeout çağrıları bekleyenler listesinde durur, testte elle tetiklenir.
function sahteZaman() {
  let no = 0;
  const bekleyenler = new Map();
  return {
    setTimeout: (is, ms) => { bekleyenler.set(++no, { is, ms }); return no; },
    clearTimeout: (n) => bekleyenler.delete(n),
    bekleyenSayisi: () => bekleyenler.size,
    // En erken zamanlanmış bekleyeni çalıştırır.
    siradakiniCalistir() {
      const [n, { is }] = [...bekleyenler.entries()].sort((a, b) => a[1].ms - b[1].ms)[0];
      bekleyenler.delete(n);
      is();
    },
  };
}

test("donguKontrolcusu: adımları sırayla işler ve başa dönünce yeniden başlar", () => {
  const zaman = sahteZaman(), islenen = [];
  const dongu = donguKontrolcusu(DONGU_ADIMLARI, (ad) => islenen.push(ad), zaman);
  dongu.baslat();
  for (let i = 0; i < DONGU_ADIMLARI.length; i++) zaman.siradakiniCalistir();
  assert.deepStrictEqual(islenen, DONGU_ADIMLARI.map((a) => a.ad));
  assert.strictEqual(zaman.bekleyenSayisi(), DONGU_ADIMLARI.length);
});

test("donguKontrolcusu: durdur bekleyenleri siler ve başa sarar", () => {
  const zaman = sahteZaman(), islenen = [];
  const dongu = donguKontrolcusu(DONGU_ADIMLARI, (ad) => islenen.push(ad), zaman);
  dongu.baslat();
  dongu.durdur();
  assert.strictEqual(zaman.bekleyenSayisi(), 0);
  assert.strictEqual(islenen.at(-1), "basaDon");
});

test("donguKontrolcusu: iki kez baslat üst üste döngü kurmaz", () => {
  const zaman = sahteZaman();
  const dongu = donguKontrolcusu(DONGU_ADIMLARI, () => {}, zaman);
  dongu.baslat();
  dongu.baslat();
  assert.strictEqual(zaman.bekleyenSayisi(), DONGU_ADIMLARI.length);
});
