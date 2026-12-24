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

async function demoAc(genislik = 1440) {
  const baglam = await tarayici.newContext({ viewport: { width: genislik, height: 1000 } });
  const sayfa = await baglam.newPage();
  const hatalar = [];
  sayfa.on("pageerror", (e) => hatalar.push(e.message));
  await sayfa.goto(sunucu.adres + "/demo.html");
  return { baglam, sayfa, hatalar };
}

const satirlar = (sayfa) => sayfa.locator("#demo-alani table.kayit-tablosu tbody tr");
const pencere = (sayfa) => sayfa.getByRole("dialog");
const menu = (sayfa, ad) => sayfa.getByRole("navigation", { name: "Program menüsü" }).getByRole("button", { name: ad, exact: true });

async function suz(sayfa, durum) {
  await sayfa.getByRole("group", { name: "Duruma göre süz" }).getByRole("button", { name: new RegExp("^" + durum + " · ") }).click();
}

async function stokAdedi(sayfa, parcaAdi) {
  await menu(sayfa, "Stok").click();
  const satir = sayfa.locator("#demo-alani tbody tr", { hasText: parcaAdi });
  const sayi = Number(await satir.locator("td.stok-adedi").textContent());
  await menu(sayfa, "Servis kayıtları").click();
  return sayi;
}

test("açılış: servis kayıtları, 20 kayıt, Tümü süzgeci basılı", async () => {
  const { baglam, sayfa, hatalar } = await demoAc();
  await sayfa.getByRole("heading", { name: "Servis kayıtları" }).waitFor();
  assert.strictEqual(await satirlar(sayfa).count(), 20);
  const tumu = sayfa.getByRole("button", { name: "Tümü · 20" });
  assert.strictEqual(await tumu.getAttribute("aria-pressed"), "true");
  assert.deepStrictEqual(hatalar, []);
  await baglam.close();
});

test("durum süzgeci ve Türkçe harfle arama", async () => {
  const { baglam, sayfa } = await demoAc();
  const etiket = await sayfa.getByRole("button", { name: /^Tamamlandı · / }).textContent();
  await suz(sayfa, "Tamamlandı");
  const adet = Number(etiket.split("·")[1].trim());
  assert.strictEqual(await satirlar(sayfa).count(), adet);
  for (const durum of await satirlar(sayfa).locator("td.durum-hucresi").allTextContents()) assert.strictEqual(durum.trim(), "Tamamlandı");
  await suz(sayfa, "Tümü");
  await sayfa.getByRole("searchbox", { name: "Kayıt ara" }).fill("şahin");
  const musteriler = await satirlar(sayfa).locator("td.musteri-hucresi").allTextContents();
  assert.ok(musteriler.length >= 1);
  for (const m of musteriler) assert.strictEqual(m.trim(), "Ahmet Şahin");
  assert.strictEqual(await sayfa.getByRole("searchbox", { name: "Kayıt ara" }).evaluate((e) => e === document.activeElement), true);
  await baglam.close();
});

test("tamamlanan kaydı teslim etme geçmişe yazılır", async () => {
  const { baglam, sayfa } = await demoAc();
  await suz(sayfa, "Tamamlandı");
  await satirlar(sayfa).first().getByRole("button").click();
  const detay = sayfa.getByRole("complementary", { name: "Seçili kayıt" });
  await detay.getByRole("button", { name: "Teslim et" }).click();
  await pencere(sayfa).getByLabel("Yapılan işlem").fill("Kontrol edildi, teslim edildi.");
  await pencere(sayfa).getByRole("button", { name: "Kaydet" }).click();
  assert.strictEqual(await pencere(sayfa).count(), 0);
  assert.strictEqual((await detay.locator(".durum-rozeti").first().textContent()).trim(), "Teslim edildi");
  await detay.getByText("Durum: Tamamlandı → Teslim edildi").waitFor();
  await baglam.close();
});

test("parça ekleme stoktan düşer", async () => {
  const { baglam, sayfa } = await demoAc();
  const ad = "Samsung Şarj Soketi (Type-C)";
  const once = await stokAdedi(sayfa, ad);
  await suz(sayfa, "Devam ediyor");
  await satirlar(sayfa).first().getByRole("button").click();
  await sayfa.getByRole("complementary", { name: "Seçili kayıt" }).getByRole("button", { name: "Parça ekle" }).click();
  const secenek = await pencere(sayfa).locator("select[name=parcaId] option", { hasText: ad }).getAttribute("value");
  await pencere(sayfa).getByLabel("Parça").selectOption(secenek);
  await pencere(sayfa).getByLabel("Adet").fill("1");
  await pencere(sayfa).getByRole("button", { name: "Kaydet" }).click();
  assert.strictEqual(await pencere(sayfa).count(), 0);
  assert.strictEqual(await stokAdedi(sayfa, ad), once - 1);
  await baglam.close();
});

test("parça ekleme hatası pencerede görünür", async () => {
  const { baglam, sayfa } = await demoAc();
  await suz(sayfa, "Devam ediyor");
  await satirlar(sayfa).first().getByRole("button").click();
  await sayfa.getByRole("complementary", { name: "Seçili kayıt" }).getByRole("button", { name: "Parça ekle" }).click();
  const secenek = await pencere(sayfa).locator("select[name=parcaId] option", { hasText: "Laptop HDMI Portu" }).getAttribute("value");
  await pencere(sayfa).getByLabel("Parça").selectOption(secenek);
  await pencere(sayfa).getByLabel("Adet").fill("5");
  await pencere(sayfa).getByRole("button", { name: "Kaydet" }).click();
  assert.strictEqual((await pencere(sayfa).getByRole("alert").textContent()).trim(), "Stokta yeterli Laptop HDMI Portu yok.");
  await baglam.close();
});

test("yeni kayıt: numara verilir, girilen HTML yazı olarak görünür", async () => {
  const { baglam, sayfa } = await demoAc();
  const zararli = '<img src=x onerror="window.xss=1">';
  await sayfa.getByRole("button", { name: "+ Yeni kayıt" }).click();
  await pencere(sayfa).getByLabel("Cihaz").fill(zararli);
  await pencere(sayfa).getByLabel("Şikâyet").fill("Test");
  await pencere(sayfa).getByRole("button", { name: "Kaydet" }).click();
  const ilk = satirlar(sayfa).first();
  assert.strictEqual((await ilk.locator("td").first().textContent()).trim(), "SK-" + new Date().getFullYear() + "-00021");
  assert.strictEqual((await ilk.locator("td.cihaz-hucresi").textContent()).trim(), zararli);
  assert.strictEqual(await sayfa.evaluate(() => window.xss), undefined);
  await baglam.close();
});

test("WhatsApp önizlemesi açılır, yeni sekme açılmaz", async () => {
  const { baglam, sayfa } = await demoAc();
  let yeniSayfa = 0;
  baglam.on("page", () => yeniSayfa++);
  await sayfa.getByRole("complementary", { name: "Seçili kayıt" }).getByRole("button", { name: "WhatsApp ile bildir" }).click();
  await pencere(sayfa).getByText("numaralı kayıttaki", { exact: false }).waitFor();
  await pencere(sayfa).getByText("Gerçek programda bu mesaj WhatsApp'ta hazır açılır.").waitFor();
  await sayfa.keyboard.press("Escape");
  assert.strictEqual(await pencere(sayfa).count(), 0);
  assert.strictEqual(yeniSayfa, 0);
  await baglam.close();
});

test("Baştan başlat her şeyi geri alır", async () => {
  const { baglam, sayfa } = await demoAc();
  await sayfa.getByRole("button", { name: "+ Yeni kayıt" }).click();
  await pencere(sayfa).getByLabel("Cihaz").fill("Deneme");
  await pencere(sayfa).getByLabel("Şikâyet").fill("Test");
  await pencere(sayfa).getByRole("button", { name: "Kaydet" }).click();
  assert.strictEqual(await satirlar(sayfa).count(), 21);
  await sayfa.getByRole("button", { name: "Baştan başlat" }).click();
  assert.strictEqual(await satirlar(sayfa).count(), 20);
  assert.strictEqual(await sayfa.getByText("-00021").count(), 0);
  await baglam.close();
});

test("menüdeki bütün sayfalar açılır", async () => {
  const { baglam, sayfa } = await demoAc();
  await menu(sayfa, "Özet").click();
  await sayfa.getByRole("heading", { name: "Özet" }).waitFor();
  await sayfa.getByText("Ödenmemiş tutar").waitFor();
  await menu(sayfa, "Müşteriler").click();
  await sayfa.getByRole("heading", { name: "Müşteriler" }).waitFor();
  await menu(sayfa, "Stok").click();
  await sayfa.getByRole("heading", { name: "Stok" }).waitFor();
  assert.ok(await sayfa.locator("#demo-alani tbody").getByText("Kritik", { exact: true }).count() > 0);
  await menu(sayfa, "Raporlar").click();
  await sayfa.getByRole("heading", { name: "Raporlar" }).waitFor();
  for (const ad of ["Bu ay", "Son 30 gün", "Bu yıl"]) await sayfa.getByRole("button", { name: ad }).click();
  await sayfa.getByText("En çok kullanılan parçalar").waitFor();
  await menu(sayfa, "Personel").click();
  await sayfa.getByRole("heading", { name: "Personel" }).waitFor();
  await sayfa.locator("#demo-alani").getByText("Emre Yılmaz").waitFor();
  assert.strictEqual(await sayfa.locator("#demo-alani").getByText("Oğuz Demir").count(), 0);
  await baglam.close();
});

test("müşteri arama ve yeni müşteri", async () => {
  const { baglam, sayfa } = await demoAc();
  await menu(sayfa, "Müşteriler").click();
  await sayfa.getByRole("searchbox", { name: "Müşteri ara" }).fill("öztürk");
  const adlar = await sayfa.locator("#demo-alani tbody tr td:first-child").allTextContents();
  assert.deepStrictEqual(adlar.map((a) => a.trim()), ["Mehmet Öztürk"]);
  await sayfa.getByRole("searchbox", { name: "Müşteri ara" }).fill("");
  await sayfa.getByRole("button", { name: "+ Yeni müşteri" }).click();
  await pencere(sayfa).getByLabel("Ad soyad").fill("Deneme Müşteri");
  await pencere(sayfa).getByLabel("Telefon").fill("0532 111 22 33");
  await pencere(sayfa).getByRole("button", { name: "Kaydet" }).click();
  await sayfa.locator("#demo-alani tbody").getByText("Deneme Müşteri").waitFor();
  await menu(sayfa, "Servis kayıtları").click();
  await sayfa.getByRole("button", { name: "+ Yeni kayıt" }).click();
  assert.strictEqual(await pencere(sayfa).locator("select[name=musteriId] option", { hasText: "Deneme Müşteri" }).count(), 1);
  await baglam.close();
});

test("teslim formu önizlemesi", async () => {
  const { baglam, sayfa } = await demoAc();
  await suz(sayfa, "Teslim edildi");
  await satirlar(sayfa).first().getByRole("button").click();
  await sayfa.getByRole("complementary", { name: "Seçili kayıt" }).getByRole("button", { name: "Teslim formu" }).click();
  await pencere(sayfa).getByText("Yapılan işlem").waitFor();
  await pencere(sayfa).getByText("Toplam", { exact: true }).waitFor();
  await baglam.close();
});

test("üst çubukta WhatsApp ve demo talep bağlantısı", async () => {
  const { baglam, sayfa } = await demoAc();
  assert.ok((await sayfa.locator("header a[href^='https://wa.me/']").count()) > 0);
  assert.strictEqual(await sayfa.locator("header a[href='index.html#talep']", { hasText: "Demo talep et" }).count(), 1);
  await baglam.close();
});

test("390 px genişlikte sayfa yatay kaymaz", async () => {
  const { baglam, sayfa } = await demoAc(390);
  await sayfa.getByRole("heading", { name: "Servis kayıtları" }).waitFor();
  const genislik = await sayfa.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(genislik <= 390, "scrollWidth " + genislik);
  await baglam.close();
});
