const test = require("node:test");
const assert = require("node:assert");
const y = require("../Site/js/yardimci.js");

test("kacis: HTML karakterleri yazıya çevrilir", () => {
  assert.strictEqual(y.kacis(`<b>"Ali" & 'Veli'</b>`), "&lt;b&gt;&quot;Ali&quot; &amp; &#39;Veli&#39;&lt;/b&gt;");
});

test("kacis: sayı ve boş değer", () => {
  assert.strictEqual(y.kacis(42), "42");
  assert.strictEqual(y.kacis(null), "");
  assert.strictEqual(y.kacis(undefined), "");
});

test("para: tr biçimi ve ₺", () => {
  assert.strictEqual(y.para(3750), "3.750,00 ₺");
  assert.strictEqual(y.para(0), "0,00 ₺");
  assert.strictEqual(y.para(1234567.5), "1.234.567,50 ₺");
});

test("tarihSaat: Date ve ISO dizgisi", () => {
  const t = new Date(2026, 11, 24, 9, 5);
  assert.strictEqual(y.tarihSaat(t), "24.12.2026 09:05");
  assert.strictEqual(y.tarihSaat(t.toISOString()), "24.12.2026 09:05");
});

test("rakamlar", () => {
  assert.strictEqual(y.rakamlar("+90 (555) 201-11-01"), "905552011101");
});

test("whatsappNumarasi: farklı yazılışlar aynı numaraya çevrilir", () => {
  for (const t of ["0532 000 00 01", "+90 532 000 00 01", "5320000001", "05320000001"]) {
    assert.strictEqual(y.whatsappNumarasi(t), "905320000001");
  }
});

test("trKucuk: Türkçe büyük harfler", () => {
  assert.strictEqual(y.trKucuk("İPHONE ŞAHİN"), "iphone şahin");
  assert.strictEqual(y.trKucuk("IŞIK"), "ışık");
});
