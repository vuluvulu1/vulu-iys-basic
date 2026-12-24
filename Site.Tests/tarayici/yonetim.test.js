const test = require("node:test");
const assert = require("node:assert");
const { chromium } = require("playwright");
const { siteSunucusuAc } = require("./sunucu.js");

const API = "http://localhost:5070/api/";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};
const XSS = '<img src=x onerror="window.xss=1">';
const BEN = { id: "c1", kullaniciAdi: "vulu", adSoyad: "Vulu Destek", aktifMi: true };

const ORNEK_TALEPLER = [
  { id: "t1", tarih: "2026-12-24T08:42:00Z", adSoyad: "Kemal Arı", isletme: "Arı GSM", telefon: "0532 000 00 01", sehir: "Bolu", teknisyenSayisi: "1", not: "Fiyat bilgisi ve teknisyen uygulamasını görmek istiyorum.", durum: "Yeni", gecmis: [] },
  { id: "t2", tarih: "2026-12-24T06:15:00Z", adSoyad: "Seda Yurt", isletme: "Yurt Bilgisayar", telefon: "0532 000 00 02", sehir: "Düzce", teknisyenSayisi: "2–3", not: "", durum: "Yeni", gecmis: [] },
  { id: "t3", tarih: "2026-12-23T15:03:00Z", adSoyad: "Mert Ekinci", isletme: "Ekinci Teknik", telefon: "0532 000 00 03", sehir: "Düzce", teknisyenSayisi: "4 ve üzeri", not: "", durum: "Yeni", gecmis: [] },
  { id: "t4", tarih: "2026-12-23T11:20:00Z", adSoyad: "Gül Sarı", isletme: "Sarı Elektronik", telefon: "0532 000 00 04", sehir: "Zonguldak", teknisyenSayisi: "1", not: "", durum: "Arandı",
    gecmis: [{ tarih: "2026-12-23T12:00:00Z", kullaniciAdi: "ayse", aciklama: "Durum: Yeni → Arandı" }] },
  { id: "t5", tarih: "2026-12-22T13:48:00Z", adSoyad: XSS, isletme: "<b>Kalın</b>", telefon: "0532 000 00 05", sehir: "İzmir", teknisyenSayisi: "1", not: "<script>window.xss=2</script>", durum: "Demo kuruldu", gecmis: [] },
  { id: "t6", tarih: "2026-12-19T10:30:00Z", adSoyad: "Cem Kara", isletme: "Kara Servis", telefon: "0532 000 00 07", sehir: "Düzce", teknisyenSayisi: "4 ve üzeri", not: "", durum: "Satıldı", gecmis: [] },
  { id: "t7", tarih: "2026-12-18T09:00:00Z", adSoyad: "İpek Uçar", isletme: "Uçar Tamir", telefon: "0532 000 00 08", sehir: "Sakarya", teknisyenSayisi: "2–3", not: "", durum: "Vazgeçti", gecmis: [] },
];
const ORNEK_CALISANLAR = [
  BEN,
  { id: "c2", kullaniciAdi: "ayse", adSoyad: "Ayşe Kılıç", aktifMi: true },
  { id: "c3", kullaniciAdi: "eski", adSoyad: "Eski Çalışan", aktifMi: false },
];

let sunucu, tarayici;

test.before(async () => {
  sunucu = await siteSunucusuAc(0);
  tarayici = await chromium.launch();
});
test.after(async () => {
  await tarayici.close();
  await sunucu.kapat();
});

const json = (route, durum, veri) =>
  route.fulfill({ status: durum, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(veri) });
const metin = (route, durum, govde) =>
  route.fulfill({ status: durum, headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8" }, body: govde });

// Sahte SiteApi. ozel["METHOD /yol"] verilen uç noktanın cevabını değiştirir.
async function sahteApi(sayfa, ozel = {}) {
  const v = {
    talepler: JSON.parse(JSON.stringify(ORNEK_TALEPLER)),
    calisanlar: JSON.parse(JSON.stringify(ORNEK_CALISANLAR)),
    istekler: [],
  };
  await sayfa.route(API + "**", async (route) => {
    const istek = route.request();
    const yol = new URL(istek.url()).pathname;
    const yontem = istek.method();
    if (yontem === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const govde = istek.postData();
    v.istekler.push({ yontem, yol, govde, yetki: istek.headers()["authorization"] });
    const anahtar = yontem + " " + yol;
    if (ozel[anahtar]) return ozel[anahtar](route, v);

    if (anahtar === "GET /api/saglik") return metin(route, 200, "hazır");
    if (anahtar === "POST /api/kimlik/giris") return json(route, 200, { token: "tok1", calisan: BEN });
    if (anahtar === "POST /api/kimlik/cikis") return metin(route, 200, "");
    if (istek.headers()["authorization"] !== "Bearer tok1") return metin(route, 401, "");

    if (anahtar === "GET /api/talepler") return json(route, 200, v.talepler);
    let m = yol.match(/^\/api\/talepler\/(\w+)\/durum$/);
    if (m && yontem === "PUT") {
      const t = v.talepler.find((x) => x.id === m[1]);
      const yeni = JSON.parse(govde).durum;
      t.gecmis.push({ tarih: "2026-12-24T10:00:00Z", kullaniciAdi: "vulu", aciklama: "Durum: " + t.durum + " → " + yeni });
      t.durum = yeni;
      return json(route, 200, t);
    }
    m = yol.match(/^\/api\/talepler\/(\w+)\/notlar$/);
    if (m && yontem === "POST") {
      const t = v.talepler.find((x) => x.id === m[1]);
      t.gecmis.push({ tarih: "2026-12-24T10:05:00Z", kullaniciAdi: "vulu", aciklama: "Not: " + JSON.parse(govde).metin });
      return json(route, 200, t);
    }
    m = yol.match(/^\/api\/talepler\/(\w+)$/);
    if (m && yontem === "DELETE") {
      v.talepler = v.talepler.filter((x) => x.id !== m[1]);
      return metin(route, 200, "");
    }
    if (anahtar === "GET /api/calisanlar") return json(route, 200, v.calisanlar);
    if (anahtar === "POST /api/calisanlar") {
      const g = JSON.parse(govde);
      const c = { id: "c9", kullaniciAdi: g.kullaniciAdi, adSoyad: g.adSoyad, aktifMi: true };
      v.calisanlar.push(c);
      return json(route, 200, c);
    }
    m = yol.match(/^\/api\/calisanlar\/(\w+)\/aktif$/);
    if (m && yontem === "PUT") {
      v.calisanlar.find((x) => x.id === m[1]).aktifMi = JSON.parse(govde).aktifMi;
      return metin(route, 200, "");
    }
    if (anahtar === "POST /api/kimlik/sifre-degistir") return metin(route, 200, "");
    return metin(route, 404, "yok");
  });
  return v;
}

async function sayfaAc(ozel, genislik = 1360) {
  const sayfa = await tarayici.newPage({ viewport: { width: genislik, height: 900 } });
  const hatalar = [];
  sayfa.on("pageerror", (h) => hatalar.push(h.message));
  const api = await sahteApi(sayfa, ozel);
  await sayfa.goto(sunucu.adres + "/yonetim.html");
  return { sayfa, api, hatalar };
}

async function girisYap(sayfa) {
  await sayfa.getByLabel("Kullanıcı adı").fill("vulu");
  await sayfa.getByLabel("Şifre", { exact: true }).fill("vulu1234");
  await sayfa.getByRole("button", { name: "Giriş yap" }).click();
  await sayfa.getByRole("heading", { name: "Demo talepleri" }).waitFor();
}

const satirlar = (sayfa) => sayfa.locator("table.talep-tablosu tbody tr[data-id]");
const detay = (sayfa) => sayfa.getByRole("complementary", { name: "Seçili talep" });
const istekleri = (api, yontem, yol) => api.istekler.filter((i) => i.yontem === yontem && i.yol === yol);

test("sayfa arama motorlarına kapalı", async () => {
  const { sayfa } = await sayfaAc();
  assert.strictEqual(await sayfa.locator('meta[name="robots"]').getAttribute("content"), "noindex, nofollow");
  await sayfa.close();
});

test("oturum yokken önce sunucu hazırlanıyor yazar, sonra giriş ekranı açılır", async () => {
  let sagligiBirak;
  const bekle = new Promise((coz) => (sagligiBirak = coz));
  const { sayfa } = await sayfaAc({
    "GET /api/saglik": async (route) => { await bekle; return metin(route, 200, "hazır"); },
  });
  await assert.doesNotReject(sayfa.getByText("Sunucu hazırlanıyor...").waitFor());
  assert.strictEqual(await sayfa.getByLabel("Kullanıcı adı").count(), 0);
  sagligiBirak();
  await assert.doesNotReject(sayfa.getByLabel("Kullanıcı adı").waitFor());
  await sayfa.close();
});

test("sunucuya ulaşılamazsa tekrar denenebilir", async () => {
  let ilk = true;
  const { sayfa } = await sayfaAc({
    "GET /api/saglik": (route) => {
      if (ilk) { ilk = false; return route.abort(); }
      return metin(route, 200, "hazır");
    },
  });
  await assert.doesNotReject(sayfa.getByText("Sunucuya ulaşılamadı. Biraz sonra tekrar deneyin.").waitFor());
  await sayfa.getByRole("button", { name: "Tekrar dene" }).click();
  await assert.doesNotReject(sayfa.getByLabel("Kullanıcı adı").waitFor());
  await sayfa.close();
});

test("yanlış şifrede sunucunun mesajı görünür", async () => {
  const { sayfa, api } = await sayfaAc({
    "POST /api/kimlik/giris": (route) => metin(route, 400, "Kullanıcı adı ya da şifre yanlış."),
  });
  await sayfa.getByLabel("Kullanıcı adı").fill("vulu");
  await sayfa.getByLabel("Şifre", { exact: true }).fill("yanlis");
  await sayfa.getByRole("button", { name: "Giriş yap" }).click();
  await assert.doesNotReject(sayfa.getByText("Kullanıcı adı ya da şifre yanlış.").waitFor());
  assert.deepStrictEqual(JSON.parse(istekleri(api, "POST", "/api/kimlik/giris")[0].govde), { kullaniciAdi: "vulu", sifre: "yanlis" });
  await sayfa.close();
});

test("giriş yapınca talepler listelenir, oturum sayfa yenilenince sürer", async () => {
  const { sayfa, api, hatalar } = await sayfaAc();
  await girisYap(sayfa);
  assert.strictEqual(await satirlar(sayfa).count(), 7);
  assert.match(await sayfa.getByRole("button", { name: /Demo talepleri/ }).innerText(), /3/);
  assert.match(await sayfa.locator(".y-ust").innerText(), /Giriş yapan:\s*Vulu Destek/);
  assert.strictEqual(istekleri(api, "GET", "/api/talepler")[0].yetki, "Bearer tok1");
  assert.strictEqual(await sayfa.evaluate(() => sessionStorage.getItem("vuluToken")), "tok1");

  await sayfa.reload();
  await sayfa.getByRole("heading", { name: "Demo talepleri" }).waitFor();
  assert.strictEqual(await satirlar(sayfa).count(), 7);
  assert.deepStrictEqual(hatalar, []);
  await sayfa.close();
});

test("durum süzgeci ve arama tabloyu daraltır", async () => {
  const { sayfa } = await sayfaAc();
  await girisYap(sayfa);
  const suzgec = sayfa.getByRole("group", { name: "Duruma göre süz" });
  await suzgec.getByRole("button", { name: "Arandı" }).click();
  assert.deepStrictEqual(await satirlar(sayfa).locator(".ad-hucresi").allInnerTexts(), ["Gül Sarı"]);
  await suzgec.getByRole("button", { name: "Sonuçlananlar" }).click();
  assert.deepStrictEqual(await satirlar(sayfa).locator(".ad-hucresi").allInnerTexts(), ["Cem Kara", "İpek Uçar"]);
  await suzgec.getByRole("button", { name: "Tümü" }).click();
  await sayfa.getByLabel("Ara").fill("bolu");
  assert.deepStrictEqual(await satirlar(sayfa).locator(".ad-hucresi").allInnerTexts(), ["Kemal Arı"]);
  assert.strictEqual(await sayfa.getByLabel("Ara").evaluate((e) => e === document.activeElement), true);
  await sayfa.getByLabel("Ara").fill("0532 000 00 04");
  assert.deepStrictEqual(await satirlar(sayfa).locator(".ad-hucresi").allInnerTexts(), ["Gül Sarı"]);
  await sayfa.getByLabel("Ara").fill("olmayan");
  assert.strictEqual(await satirlar(sayfa).count(), 0);
  await assert.doesNotReject(sayfa.getByText("Aramaya uyan talep yok.").waitFor());
  await sayfa.close();
});

test("talebin durumu değişir, geçmişe yazılır, sayaç güncellenir", async () => {
  const { sayfa, api } = await sayfaAc();
  await girisYap(sayfa);
  await satirlar(sayfa).filter({ hasText: "Kemal Arı" }).getByRole("button").click();
  await detay(sayfa).getByRole("group", { name: "Talep durumu" }).getByRole("button", { name: "Arandı" }).click();
  await assert.doesNotReject(detay(sayfa).getByText("Durum: Yeni → Arandı").waitFor());
  const istek = istekleri(api, "PUT", "/api/talepler/t1/durum")[0];
  assert.strictEqual(istek.govde, '{"durum":"Arandı"}');
  assert.strictEqual(istek.yetki, "Bearer tok1");
  assert.strictEqual(await detay(sayfa).getByRole("button", { name: "Arandı" }).getAttribute("aria-pressed"), "true");
  assert.match(await detay(sayfa).locator(".y-gecmis li").first().innerText(), /24\.12\.2026 \d\d:00 · vulu/);
  assert.match(await sayfa.getByRole("button", { name: /Demo talepleri/ }).innerText(), /2/);
  assert.match(await satirlar(sayfa).filter({ hasText: "Kemal Arı" }).innerText(), /Arandı/);
  await sayfa.close();
});

test("not eklenir ve geçmişte en üstte görünür", async () => {
  const { sayfa, api } = await sayfaAc();
  await girisYap(sayfa);
  await detay(sayfa).getByRole("button", { name: "Notu kaydet" }).click();
  await assert.doesNotReject(detay(sayfa).getByText("Not boş olamaz.").waitFor());
  assert.strictEqual(istekleri(api, "POST", "/api/talepler/t1/notlar").length, 0);

  await detay(sayfa).getByLabel("Not ekle").fill("Yarın 14:00'te tekrar aranacak.");
  await detay(sayfa).getByRole("button", { name: "Notu kaydet" }).click();
  await assert.doesNotReject(detay(sayfa).getByText("Not: Yarın 14:00'te tekrar aranacak.").waitFor());
  assert.deepStrictEqual(JSON.parse(istekleri(api, "POST", "/api/talepler/t1/notlar")[0].govde), { metin: "Yarın 14:00'te tekrar aranacak." });
  assert.strictEqual(await detay(sayfa).getByLabel("Not ekle").inputValue(), "");
  await sayfa.close();
});

test("ara ve WhatsApp bağlantıları talebin telefonuna gider", async () => {
  const { sayfa } = await sayfaAc();
  await girisYap(sayfa);
  assert.strictEqual(await detay(sayfa).getByRole("link", { name: /^Ara/ }).getAttribute("href"), "tel:05320000001");
  assert.strictEqual(await detay(sayfa).getByRole("link", { name: "WhatsApp" }).getAttribute("href"), "https://wa.me/905320000001");
  await sayfa.close();
});

test("ziyaretçinin yazdığı alanlar yazı olarak görünür, çalışmaz", async () => {
  const { sayfa } = await sayfaAc();
  await girisYap(sayfa);
  const satir = satirlar(sayfa).filter({ hasText: XSS });
  assert.strictEqual(await satir.count(), 1);
  await satir.getByRole("button").click();
  await assert.doesNotReject(detay(sayfa).getByText("<script>window.xss=2</script>").waitFor());
  assert.match(await detay(sayfa).innerText(), /<b>Kalın<\/b>/);
  assert.strictEqual(await sayfa.evaluate(() => window.xss), undefined);
  assert.strictEqual(await sayfa.locator("main img").count(), 0);
  await sayfa.close();
});

test("talep onayla silinir, vazgeçilirse silinmez", async () => {
  const { sayfa, api } = await sayfaAc();
  await girisYap(sayfa);
  const sorular = [];
  let cevap = false;
  sayfa.on("dialog", (d) => { sorular.push(d.message()); return cevap ? d.accept() : d.dismiss(); });

  await detay(sayfa).getByRole("button", { name: "Talebi sil (KVKK)" }).click();
  assert.deepStrictEqual(sorular, ["Bu talep ve geçmişi kalıcı olarak silinsin mi?"]);
  assert.strictEqual(istekleri(api, "DELETE", "/api/talepler/t1").length, 0);
  assert.strictEqual(await satirlar(sayfa).count(), 7);

  cevap = true;
  await detay(sayfa).getByRole("button", { name: "Talebi sil (KVKK)" }).click();
  await satirlar(sayfa).filter({ hasText: "Kemal Arı" }).waitFor({ state: "detached" });
  assert.strictEqual(istekleri(api, "DELETE", "/api/talepler/t1").length, 1);
  assert.strictEqual(await satirlar(sayfa).count(), 6);
  await sayfa.close();
});

test("oturum düşerse giriş ekranı açılır ve oturum bilgisi silinir", async () => {
  const { sayfa } = await sayfaAc({ "GET /api/talepler": (route) => metin(route, 401, "") });
  await sayfa.getByLabel("Kullanıcı adı").fill("vulu");
  await sayfa.getByLabel("Şifre", { exact: true }).fill("vulu1234");
  await sayfa.getByRole("button", { name: "Giriş yap" }).click();
  await assert.doesNotReject(sayfa.getByText("Oturumunuz kapandı, tekrar giriş yapın.").waitFor());
  await assert.doesNotReject(sayfa.getByLabel("Kullanıcı adı").waitFor());
  assert.deepStrictEqual(await sayfa.evaluate(() => [sessionStorage.getItem("vuluToken"), sessionStorage.getItem("vuluCalisan")]), [null, null]);
  await sayfa.close();
});

test("çıkış yapınca oturum kapanır", async () => {
  const { sayfa, api } = await sayfaAc();
  await girisYap(sayfa);
  await sayfa.getByRole("button", { name: "Çıkış yap" }).click();
  await assert.doesNotReject(sayfa.getByLabel("Kullanıcı adı").waitFor());
  assert.strictEqual(istekleri(api, "POST", "/api/kimlik/cikis")[0].yetki, "Bearer tok1");
  assert.strictEqual(await sayfa.evaluate(() => sessionStorage.getItem("vuluToken")), null);
  await sayfa.close();
});

test("çalışanlar: liste, ekleme, pasif yapma; kendi satırında düğme yok", async () => {
  const { sayfa, api } = await sayfaAc();
  await girisYap(sayfa);
  await sayfa.getByRole("navigation", { name: "Yönetim menüsü" }).getByRole("button", { name: "Çalışanlar" }).click();
  await sayfa.getByRole("heading", { name: "Çalışanlar" }).waitFor();
  const satir = (ad) => sayfa.locator("table.calisan-tablosu tbody tr").filter({ hasText: ad });
  await satir("Ayşe Kılıç").waitFor();
  assert.strictEqual(await sayfa.locator("table.calisan-tablosu tbody tr").count(), 3);
  assert.strictEqual(await satir("Vulu Destek").getByRole("button").count(), 0);
  assert.strictEqual(await satir("Eski Çalışan").getByRole("button").innerText(), "Aktif yap");

  await satir("Ayşe Kılıç").getByRole("button", { name: "Pasif yap" }).click();
  await satir("Ayşe Kılıç").getByRole("button", { name: "Aktif yap" }).waitFor();
  assert.strictEqual(istekleri(api, "PUT", "/api/calisanlar/c2/aktif")[0].govde, '{"aktifMi":false}');
  assert.match(await satir("Ayşe Kılıç").innerText(), /Pasif/);

  await sayfa.getByLabel("Ad soyad").fill("Can Demir");
  await sayfa.getByLabel("Kullanıcı adı").fill("can");
  await sayfa.getByLabel("Şifre").fill("guclu1234");
  await sayfa.getByRole("button", { name: "Çalışanı ekle" }).click();
  await satir("Can Demir").waitFor();
  assert.deepStrictEqual(JSON.parse(istekleri(api, "POST", "/api/calisanlar")[0].govde), { kullaniciAdi: "can", adSoyad: "Can Demir", sifre: "guclu1234" });
  assert.strictEqual(await sayfa.getByLabel("Şifre").inputValue(), "");
  await sayfa.close();
});

test("çalışan eklenemezse sunucunun mesajı görünür", async () => {
  const { sayfa } = await sayfaAc({ "POST /api/calisanlar": (route) => metin(route, 400, "Bu kullanıcı adı zaten var.") });
  await girisYap(sayfa);
  await sayfa.getByRole("button", { name: "Çalışanlar" }).click();
  await sayfa.getByLabel("Ad soyad").fill("Ayşe Kılıç");
  await sayfa.getByLabel("Kullanıcı adı").fill("ayse");
  await sayfa.getByLabel("Şifre").fill("guclu1234");
  await sayfa.getByRole("button", { name: "Çalışanı ekle" }).click();
  await assert.doesNotReject(sayfa.getByText("Bu kullanıcı adı zaten var.").waitFor());
  assert.strictEqual(await sayfa.getByLabel("Ad soyad").inputValue(), "Ayşe Kılıç");
  await sayfa.close();
});

test("şifre değiştir: tekrar farklıysa gönderilmez, aynıysa değişir", async () => {
  const { sayfa, api } = await sayfaAc();
  await girisYap(sayfa);
  await sayfa.getByRole("button", { name: "Şifre değiştir" }).click();
  await sayfa.getByLabel("Şu anki şifre").fill("vulu1234");
  await sayfa.getByLabel("Yeni şifre", { exact: true }).fill("yepyeni123");
  await sayfa.getByLabel("Yeni şifre (tekrar)").fill("yepyeni124");
  await sayfa.getByRole("button", { name: "Şifreyi değiştir" }).click();
  await assert.doesNotReject(sayfa.getByText("Yeni şifreler aynı değil.").waitFor());
  assert.strictEqual(istekleri(api, "POST", "/api/kimlik/sifre-degistir").length, 0);

  await sayfa.getByLabel("Yeni şifre (tekrar)").fill("yepyeni123");
  await sayfa.getByRole("button", { name: "Şifreyi değiştir" }).click();
  await assert.doesNotReject(sayfa.getByText("Şifreniz değiştirildi.").waitFor());
  assert.deepStrictEqual(JSON.parse(istekleri(api, "POST", "/api/kimlik/sifre-degistir")[0].govde), { eskiSifre: "vulu1234", yeniSifre: "yepyeni123" });
  assert.strictEqual(await sayfa.getByLabel("Yeni şifre", { exact: true }).inputValue(), "");
  await sayfa.close();
});

test("390 genişlikte sayfa yatay kaymaz", async () => {
  const { sayfa } = await sayfaAc(undefined, 390);
  await girisYap(sayfa);
  assert.ok(await sayfa.evaluate(() => document.documentElement.scrollWidth <= 390));
  await sayfa.close();
});

test("bütün düğme ve bağlantılar en az 44 px yüksekliğinde", async () => {
  const { sayfa } = await sayfaAc();
  const kucukler = () => sayfa.evaluate(() =>
    [...document.querySelectorAll("#yonetim button, #yonetim a")]
      .filter((e) => e.offsetParent !== null && e.getBoundingClientRect().height < 44)
      .map((e) => e.textContent.trim() + " (" + Math.round(e.getBoundingClientRect().height) + " px)"));
  await girisYap(sayfa);
  const talepler = await kucukler();
  await sayfa.getByRole("button", { name: "Çalışanlar" }).click();
  await sayfa.locator("table.calisan-tablosu tbody tr").filter({ hasText: "Ayşe Kılıç" }).waitFor();
  assert.deepStrictEqual([...talepler, ...(await kucukler())], []);
  await sayfa.close();
});
