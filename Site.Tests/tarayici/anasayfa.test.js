const test = require("node:test");
const assert = require("node:assert");
const { chromium } = require("playwright");
const { siteSunucusuAc } = require("./sunucu.js");

const API = "http://localhost:5070/api/";
let sunucu, tarayici;

test.before(async () => {
  sunucu = await siteSunucusuAc(5500);
  tarayici = await chromium.launch();
});
test.after(async () => {
  await tarayici.close();
  await sunucu.kapat();
});

// Sahte SiteApi: istekleri kaydeder, talep cevabını teste bırakır.
async function sayfaAc(talepCevabi, genislik = 1280) {
  const sayfa = await tarayici.newPage({ viewport: { width: genislik, height: 900 } });
  const istekler = [];
  await sayfa.route(API + "**", async (route) => {
    const istek = route.request();
    istekler.push({ url: istek.url(), method: istek.method(), govde: istek.postData() });
    if (istek.url().endsWith("/api/saglik")) return route.fulfill({ status: 200, body: "hazır", headers: { "Access-Control-Allow-Origin": "*" } });
    return talepCevabi(route);
  });
  await sayfa.goto(sunucu.adres + "/index.html");
  return { sayfa, istekler };
}

async function formuDoldur(sayfa) {
  await sayfa.fill("input[name=adSoyad]", "Kemal Arı");
  await sayfa.fill("input[name=telefon]", "0532 000 00 01");
  await sayfa.fill("input[name=sehir]", "Bolu");
}

const tamam = (route) => route.fulfill({ status: 200, body: "{}", headers: { "Access-Control-Allow-Origin": "*" } });

test("açılınca sunucu uyandırılır", async () => {
  const { sayfa, istekler } = await sayfaAc(tamam);
  await sayfa.waitForTimeout(300);
  assert.ok(istekler.some((i) => i.url.endsWith("/api/saglik")));
  await sayfa.close();
});

test("KVKK işaretlenmeden gönderilmez", async () => {
  const { sayfa, istekler } = await sayfaAc(tamam);
  await formuDoldur(sayfa);
  await sayfa.click("#talep-formu button[type=submit]");
  await assert.doesNotReject(sayfa.getByText("KVKK aydınlatma metnini onaylamanız gerekiyor.").waitFor());
  assert.strictEqual(istekler.filter((i) => i.method === "POST").length, 0);
  await sayfa.close();
});

test("doldurulan form gönderilir", async () => {
  const { sayfa, istekler } = await sayfaAc(tamam);
  await formuDoldur(sayfa);
  await sayfa.check("input[name=kvkkOnay]");
  await sayfa.click("#talep-formu button[type=submit]");
  await sayfa.getByText("Talebiniz alındı. En kısa sürede sizi arayacağız.").waitFor();
  const post = istekler.find((i) => i.method === "POST");
  const govde = JSON.parse(post.govde);
  assert.strictEqual(govde.kvkkOnay, true);
  assert.strictEqual(govde.website, "");
  assert.strictEqual(govde.telefon, "0532 000 00 01");
  assert.strictEqual(govde.teknisyenSayisi, "1");
  assert.strictEqual(await sayfa.inputValue("input[name=adSoyad]"), "");
  await sayfa.close();
});

test("çift tıklama tek talep gönderir, buton Gönderiliyor... yazar", async () => {
  const gecikmeli = async (route) => { await new Promise((r) => setTimeout(r, 2000)); return tamam(route); };
  const { sayfa, istekler } = await sayfaAc(gecikmeli);
  await formuDoldur(sayfa);
  await sayfa.check("input[name=kvkkOnay]");
  const dugme = sayfa.locator("#talep-formu button[type=submit]");
  await dugme.click();
  await dugme.click({ force: true });
  assert.strictEqual(await dugme.textContent(), "Gönderiliyor...");
  await sayfa.getByText("Talebiniz alındı.", { exact: false }).waitFor();
  assert.strictEqual(istekler.filter((i) => i.method === "POST").length, 1);
  await sayfa.close();
});

test("ağ hatasında WhatsApp bağlantısı önerilir", async () => {
  const { sayfa } = await sayfaAc((route) => route.abort());
  await formuDoldur(sayfa);
  await sayfa.check("input[name=kvkkOnay]");
  await sayfa.click("#talep-formu button[type=submit]");
  await sayfa.getByText("Talebiniz şu an gönderilemedi.", { exact: false }).waitFor();
  const href = await sayfa.locator("#talep-formu [role=status] a").getAttribute("href");
  assert.ok(href.startsWith("https://wa.me/"));
  await sayfa.close();
});

test("yönetim sayfasına bağlantı yok", async () => {
  const { sayfa } = await sayfaAc(tamam);
  assert.strictEqual(await sayfa.locator("a[href*='yonetim']").count(), 0);
  await sayfa.close();
});

test("390 px genişlikte sayfa yatay kaymaz", async () => {
  const { sayfa } = await sayfaAc(tamam, 390);
  const genislik = await sayfa.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(genislik <= 390, "scrollWidth " + genislik);
  await sayfa.close();
});

test("telefonda menü tek satır ve ☰ ile açılır", async () => {
  const { sayfa } = await sayfaAc(tamam, 375);
  const dugme = sayfa.locator(".menu-dugmesi");
  const baglanti = sayfa.locator("#ust-menu a[href='#ozellikler']");
  assert.ok(await dugme.isVisible());
  assert.ok(!(await baglanti.isVisible()));
  assert.strictEqual(await dugme.getAttribute("aria-expanded"), "false");
  const yukseklik = await sayfa.locator(".ust-cubuk").evaluate((e) => e.offsetHeight);
  assert.ok(yukseklik < 90, "üst çubuk " + yukseklik + " px");
  await dugme.click();
  assert.ok(await baglanti.isVisible());
  assert.strictEqual(await dugme.getAttribute("aria-expanded"), "true");
  await sayfa.close();
});

test("telefonda menüdeki bağlantı ve Esc menüyü kapatır", async () => {
  const { sayfa } = await sayfaAc(tamam, 375);
  const dugme = sayfa.locator(".menu-dugmesi");
  await dugme.click();
  await sayfa.click("#ust-menu a[href='#fiyat']");
  assert.strictEqual(await dugme.getAttribute("aria-expanded"), "false");
  await dugme.click();
  await sayfa.keyboard.press("Escape");
  assert.strictEqual(await dugme.getAttribute("aria-expanded"), "false");
  await sayfa.close();
});

test("geniş ekranda ☰ yok, menü bugünkü gibi", async () => {
  const { sayfa } = await sayfaAc(tamam, 1280);
  assert.ok(!(await sayfa.locator(".menu-dugmesi").isVisible()));
  assert.ok(await sayfa.locator("#ust-menu a[href='#ozellikler']").isVisible());
  assert.ok(!(await sayfa.locator("#ust-menu .menu-talep").isVisible()));
  await sayfa.close();
});

// Sahte API'li ama tarayıcı seçenekleri verilebilen sayfa (hareketi azalt, JavaScript kapalı).
async function seceneklerleAc(secenekler) {
  const sayfa = await tarayici.newPage({ viewport: { width: 1280, height: 900 }, ...secenekler });
  await sayfa.route(API + "**", tamam);
  await sayfa.goto(sunucu.adres + "/index.html");
  return sayfa;
}

test("hareketi azalt açıkken her şey sabit", async () => {
  const sayfa = await seceneklerleAc({ reducedMotion: "reduce" });
  assert.strictEqual(await sayfa.evaluate(() => document.documentElement.classList.contains("hareketli")), false);
  assert.deepStrictEqual(await sayfa.locator("[data-say]").allTextContents(), ["7", "3", "2", "2"]);
  const satirSayisi = () => sayfa.locator("#vitrin-liste > div").count();
  const once = await satirSayisi();
  await sayfa.waitForTimeout(11000);
  assert.strictEqual(await satirSayisi(), once);
  await sayfa.close();
});

test("JavaScript kapalıyken içerik görünür", async () => {
  const sayfa = await seceneklerleAc({ javaScriptEnabled: false });
  assert.ok(await sayfa.locator("#talep-formu").isVisible());
  assert.ok(await sayfa.locator(".fiyat-karti").isVisible());
  await sayfa.setViewportSize({ width: 375, height: 812 });
  assert.ok(await sayfa.locator("#ust-menu a[href='#ozellikler']").isVisible());
  await sayfa.close();
});
