const test = require("node:test");
const assert = require("node:assert");
const { chromium } = require("playwright");
const { siteSunucusuAc } = require("./sunucu.js");

let sunucu, tarayici;

test.before(async () => {
  sunucu = await siteSunucusuAc(0);
  tarayici = await chromium.launch();
});
test.after(async () => {
  await tarayici.close();
  await sunucu.kapat();
});

async function telefonAc(genislik = 1280, yukseklik = 900) {
  const baglam = await tarayici.newContext({ viewport: { width: genislik, height: yukseklik } });
  const sayfa = await baglam.newPage();
  const hatalar = [];
  sayfa.on("pageerror", (e) => hatalar.push(e.message));
  await sayfa.goto(sunucu.adres + "/demo.html#telefon");
  const tel = sayfa.locator(".telefon-cercevesi");
  await tel.getByText("Merhaba Emre").waitFor();
  return { baglam, sayfa, tel, hatalar };
}

const kayitlar = (tel) => tel.locator("button.tel-kayit");
const bilgi = (tel) => tel.locator(".tel-bilgi");

async function durumlaKayitAc(tel, durum) {
  const kayit = kayitlar(tel).filter({ has: tel.page().locator(".tel-durum", { hasText: durum }) }).first();
  const no = (await kayit.locator(".tel-no").textContent()).trim();
  await kayit.click();
  await tel.locator(".tel-detay-no", { hasText: no }).waitFor();
  return no;
}

async function masaustuStok(sayfa, parcaAdi) {
  await sayfa.getByRole("button", { name: "Masaüstü programı" }).click();
  await sayfa.getByRole("navigation", { name: "Program menüsü" }).getByRole("button", { name: "Stok", exact: true }).click();
  const sayi = Number(await sayfa.locator("#demo-alani tbody tr", { hasText: parcaAdi }).locator("td.stok-adedi").textContent());
  await sayfa.getByRole("button", { name: "Teknisyen telefonu" }).click();
  return sayi;
}

async function imzaCiz(sayfa, tel) {
  const kutu = await tel.locator("canvas").boundingBox();
  await sayfa.mouse.move(kutu.x + 20, kutu.y + 30);
  await sayfa.mouse.down();
  await sayfa.mouse.move(kutu.x + 80, kutu.y + 90, { steps: 5 });
  await sayfa.mouse.move(kutu.x + 160, kutu.y + 40, { steps: 5 });
  await sayfa.mouse.up();
}

test("ana ekran: selam, açık kayıtlarda teslim edilmiş ve iptal kayıt yok", async () => {
  const { baglam, tel, hatalar } = await telefonAc();
  const durumlar = (await tel.locator("button.tel-kayit .tel-durum").allTextContents()).map((d) => d.trim());
  assert.ok(durumlar.length > 0);
  assert.ok(!durumlar.includes("Teslim edildi"));
  assert.ok(!durumlar.includes("İptal edildi"));
  await tel.getByRole("button", { name: "Tümü", exact: true }).click();
  assert.strictEqual(await kayitlar(tel).count(), 20);
  assert.deepStrictEqual(hatalar, []);
  await baglam.close();
});

test("QR OKUT en yeni açık kaydı açar", async () => {
  const { baglam, tel } = await telefonAc();
  const ilkNo = (await kayitlar(tel).first().locator(".tel-no").textContent()).trim();
  await tel.getByRole("button", { name: "QR OKUT" }).click();
  assert.strictEqual((await tel.locator(".tel-detay-no").textContent()).trim(), ilkNo);
  assert.strictEqual((await bilgi(tel).textContent()).trim(), "Kabul formundaki QR okutuldu: " + ilkNo);
  await baglam.close();
});

test("arama Türkçe harfle müşterinin açık kayıtlarını bırakır", async () => {
  const { baglam, tel } = await telefonAc();
  await tel.getByRole("searchbox", { name: "Kayıt ara" }).fill("şahin");
  const musteriler = (await tel.locator("button.tel-kayit .tel-musteri").allTextContents()).map((m) => m.trim());
  assert.deepStrictEqual(musteriler, ["Ahmet Şahin"]);
  await baglam.close();
});

test("Ara, WhatsApp ve Form yalnızca bilgi gösterir", async () => {
  const { baglam, tel } = await telefonAc();
  let yeniSayfa = 0;
  baglam.on("page", () => yeniSayfa++);
  await kayitlar(tel).first().click();
  await tel.getByRole("button", { name: "Ara", exact: true }).click();
  assert.strictEqual((await bilgi(tel).textContent()).trim(), "Gerçek uygulamada müşteri tek dokunuşla aranır.");
  await tel.getByRole("button", { name: "WhatsApp", exact: true }).click();
  assert.strictEqual((await bilgi(tel).textContent()).trim(), "Gerçek programda WhatsApp, kaydın durumuna uygun mesajla açılır.");
  await tel.getByRole("button", { name: "Form", exact: true }).click();
  assert.strictEqual((await bilgi(tel).textContent()).trim(), "Gerçek programda QR kodlu kabul formu PDF olarak açılır.");
  assert.strictEqual(yeniSayfa, 0);
  await baglam.close();
});

test("rapor: açıklama, yeni durum ve örnek fotoğraf geçmişe tek satır olarak yazılır", async () => {
  const { baglam, tel } = await telefonAc();
  await durumlaKayitAc(tel, "Beklemede");
  await tel.getByRole("button", { name: "Rapor ekle" }).click();
  await tel.getByRole("button", { name: "Raporu kaydet" }).click();
  assert.strictEqual((await tel.getByRole("alert").textContent()).trim(), "Bir açıklama yazın, fotoğraf çekin ya da durumu değiştirin.");
  await tel.getByLabel("Açıklama").fill("Ekran söküldü.");
  await tel.getByRole("radio", { name: "Devam ediyor" }).check();
  await tel.getByRole("checkbox").first().check();
  await tel.getByRole("button", { name: "Raporu kaydet" }).click();
  const son = tel.locator(".tel-gecmis li").last();
  assert.strictEqual((await son.locator(".tel-gecmis-metni").textContent()).trim(), "Durum: Beklemede → Devam ediyor — Ekran söküldü.");
  const alt = await son.locator("img").first().getAttribute("alt");
  assert.ok(alt && alt.startsWith("Örnek fotoğraf"), alt);
  assert.strictEqual((await tel.locator(".tel-detay .durum-rozeti").textContent()).trim(), "Devam ediyor");
  await baglam.close();
});

test("parça ekleme stoktan düşer, fazlası hata verir", async () => {
  const { baglam, sayfa, tel } = await telefonAc();
  const ad = "Arctic MX-4 Termal Macun";
  const once = await masaustuStok(sayfa, ad);
  await durumlaKayitAc(tel, "Devam ediyor");
  await tel.getByRole("button", { name: "Parça ekle" }).click();
  await tel.getByRole("searchbox", { name: "Parça ara" }).fill("mx-4");
  await tel.getByRole("button", { name: new RegExp(ad) }).click();
  await tel.getByLabel(/Kaç adet kullanıldı/).fill("1");
  await tel.getByRole("button", { name: "Ekle", exact: true }).click();
  await tel.locator(".tel-parcalar", { hasText: ad }).waitFor();
  assert.strictEqual((await bilgi(tel).textContent()).trim(), ad + " eklendi.");
  assert.strictEqual(await masaustuStok(sayfa, ad), once - 1);

  await tel.getByRole("button", { name: "Parça ekle" }).click();
  await tel.getByRole("button", { name: new RegExp(ad) }).click();
  await tel.getByLabel(/Kaç adet kullanıldı/).fill("999");
  await tel.getByRole("button", { name: "Ekle", exact: true }).click();
  assert.strictEqual((await tel.getByRole("alert").textContent()).trim(), "Stokta yeterli " + ad + " yok.");
  await baglam.close();
});

test("teslim: önce yapılan işlem, sonra imza; imza hatadan sonra da kalır", async () => {
  const { baglam, sayfa, tel } = await telefonAc();
  const no = await durumlaKayitAc(tel, "Tamamlandı");
  await tel.getByRole("button", { name: "Teslim et" }).click();
  const islem = tel.getByLabel("Yapılan işlem");
  await islem.fill("");
  await tel.getByRole("button", { name: "Teslim et" }).click();
  assert.strictEqual((await tel.getByRole("alert").textContent()).trim(), "Cihaza yapılan işlemi yazın; teslim formunda yer alır.");
  await islem.fill("Kontrol edildi.");
  await tel.getByRole("button", { name: "Teslim et" }).click();
  assert.strictEqual((await tel.getByRole("alert").textContent()).trim(), "Müşteri teslim aldığını imzayla onaylamalı.");
  assert.strictEqual(await islem.inputValue(), "Kontrol edildi.");

  await imzaCiz(sayfa, tel);
  await islem.fill("");
  await tel.getByRole("button", { name: "Teslim et" }).click();
  assert.strictEqual((await tel.getByRole("alert").textContent()).trim(), "Cihaza yapılan işlemi yazın; teslim formunda yer alır.");
  await islem.fill("Kontrol edildi.");
  await tel.getByLabel("Ödeme alındı").check();
  await tel.getByRole("button", { name: "Teslim et" }).click();

  await tel.getByText("Merhaba Emre").waitFor();
  assert.strictEqual((await bilgi(tel).textContent()).trim(), "Cihaz müşteriye teslim edildi.");
  assert.strictEqual(await tel.locator(".tel-no", { hasText: no }).count(), 0);

  await sayfa.getByRole("button", { name: "Masaüstü programı" }).click();
  await sayfa.getByRole("searchbox", { name: "Kayıt ara" }).fill(no);
  await sayfa.locator("table.kayit-tablosu").getByRole("button", { name: no }).click();
  const detay = sayfa.getByRole("complementary", { name: "Seçili kayıt" });
  assert.strictEqual((await detay.locator(".durum-rozeti").first().textContent()).trim(), "Teslim edildi");
  assert.strictEqual(await detay.locator('img[alt="Müşteri imzası"]').count(), 1);
  await detay.getByText("Durum: Tamamlandı → Teslim edildi — Müşteri imzası alındı").waitFor();
  await baglam.close();
});

test("yeni kayıt: telefonla müşteri bulunur ya da yeni müşteri açılır", async () => {
  const { baglam, tel } = await telefonAc();
  await tel.getByRole("button", { name: "+ YENİ KAYIT AÇ" }).click();
  const telefon = tel.getByLabel("Telefon");
  await telefon.fill("5552011101");
  await tel.getByRole("button", { name: "Bul", exact: true }).click();
  await tel.getByText("✓ Kayıtlı müşteri seçildi.").waitFor();
  await tel.getByText("Ahmet Şahin").waitFor();

  await telefon.fill("0532 999 88 77");
  await tel.getByRole("button", { name: "Bul", exact: true }).click();
  await tel.getByText("Kayıtlı müşteri yok. Adını yazın, yeni müşteri olarak eklenecek.").waitFor();
  const ad = 'Deniz "Yeni" & <b>Kaya</b>';
  await tel.getByLabel("Ad soyad").fill(ad);
  await tel.getByRole("button", { name: "Kaydı aç" }).click();
  assert.strictEqual((await tel.getByRole("alert").textContent()).trim(), "Cihazın marka ve modelini yazın.");
  await tel.getByLabel("Marka / model").fill("Huawei P30");
  await tel.getByLabel("Şikâyet").fill("Ekran kırık.");
  await tel.getByRole("checkbox", { name: "Kılıf" }).check();
  await tel.getByRole("button", { name: "Kaydı aç" }).click();

  const no = "SK-" + new Date().getFullYear() + "-00021";
  assert.strictEqual((await tel.locator(".tel-detay-no").textContent()).trim(), no);
  assert.strictEqual((await bilgi(tel).textContent()).trim(), "Kayıt açıldı: " + no);
  assert.strictEqual((await tel.locator(".tel-detay-cihaz").textContent()).trim(), "Huawei P30 · " + ad);
  await baglam.close();
});

test("390×844'te telefon çerçevesi sığar, sayfa yatay kaymaz", async () => {
  const { baglam, sayfa, tel } = await telefonAc(390, 844);
  const kutu = await tel.boundingBox();
  assert.ok(kutu.x >= 0 && kutu.x + kutu.width <= 390, JSON.stringify(kutu));
  const genislik = await sayfa.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(genislik <= 390, "scrollWidth " + genislik);
  await baglam.close();
});
