const test = require("node:test");
const assert = require("node:assert");
const { demoVerisiniOlustur } = require("../Site/js/demo/veri.js");
const k = require("../Site/js/demo/kurallar.js");

const BUGUN = new Date(2026, 11, 24, 12, 0);
const gunBasi = (t) => new Date(t.getFullYear(), t.getMonth(), t.getDate());

test("personel, parça, müşteri ve kayıt sayıları", () => {
  const d = demoVerisiniOlustur(BUGUN);
  assert.deepStrictEqual(d.personel.filter((p) => p.aktifMi).map((p) => p.kullaniciAdi), ["admin", "emre", "selin", "burak"]);
  assert.strictEqual(d.personel.find((p) => p.kullaniciAdi === "oguz").aktifMi, false);
  assert.strictEqual(d.personel.find((p) => p.kullaniciAdi === "selin").stokYetkisi, true);
  assert.strictEqual(d.parcalar.length, 12);
  assert.strictEqual(d.musteriler.length, 15);
  assert.strictEqual(d.kayitlar.length, 20);
  assert.strictEqual(d.sonNo, 20);
  assert.strictEqual(d.yil, 2026);
  assert.strictEqual(d.isletmeAdi, "Düzce Bilişim");
});

test("kayıt numaraları SK-2026-00001…00020, hepsi farklı", () => {
  const d = demoVerisiniOlustur(BUGUN);
  const nolar = d.kayitlar.map((x) => x.no).sort();
  const beklenen = Array.from({ length: 20 }, (_, i) => "SK-2026-" + String(i + 1).padStart(5, "0"));
  assert.deepStrictEqual(nolar, beklenen);
});

test("parça satırları stokla tutarlı", () => {
  const d = demoVerisiniOlustur(BUGUN);
  const idler = new Set(d.parcalar.map((p) => p.id));
  for (const kayit of d.kayitlar) for (const satir of kayit.parcalar) assert.ok(idler.has(satir.parcaId));
  for (const p of d.parcalar) assert.ok(p.stokAdedi >= 0, p.ad);
  const stok = (kod) => d.parcalar.find((p) => p.kod === kod).stokAdedi;
  assert.strictEqual(stok("IP11-EKR"), 4);
  assert.strictEqual(stok("RAM-8GB"), 9);
  assert.strictEqual(stok("HDMI-PRT"), 1);
});

test("tarihler ziyaret gününe göre kaydırılır", () => {
  const d = demoVerisiniOlustur(BUGUN);
  const bugunBasi = gunBasi(BUGUN);
  assert.strictEqual(d.kayitlar.filter((x) => x.acilisTarihi >= bugunBasi).length, 2);
  const enEski = Math.min(...d.kayitlar.map((x) => x.acilisTarihi.getTime()));
  assert.ok(enEski >= new Date(2026, 10, 26).getTime(), new Date(enEski).toString());
  for (const kayit of d.kayitlar) {
    for (const satir of kayit.gecmis) assert.ok(satir.tarih <= BUGUN, kayit.no + " " + satir.aciklama);
  }
  assert.strictEqual(k.ozet(d, BUGUN).bugunAcilan, 2);
});

test("gece yarısından hemen sonra da bugün açılan 2 kayıt olur, gelecek tarih olmaz", () => {
  const gece = new Date(2027, 0, 1, 0, 5);
  const d = demoVerisiniOlustur(gece);
  assert.strictEqual(k.ozet(d, gece).bugunAcilan, 2);
  assert.strictEqual(d.yil, 2027);
  assert.ok(d.kayitlar.every((x) => x.no.startsWith("SK-2027-")));
  for (const kayit of d.kayitlar) for (const satir of kayit.gecmis) assert.ok(satir.tarih <= gece);
});

test("geçmiş satırları", () => {
  const d = demoVerisiniOlustur(BUGUN);
  for (const kayit of d.kayitlar) {
    assert.strictEqual(kayit.gecmis[0].aciklama, "Kayıt açıldı.");
    for (let i = 1; i < kayit.gecmis.length; i++) assert.ok(kayit.gecmis[i].tarih >= kayit.gecmis[i - 1].tarih, kayit.no);
    if (kayit.durum === "Teslim edildi") {
      assert.ok(kayit.gecmis.some((g) => g.aciklama === "Durum: Tamamlandı → Teslim edildi"), kayit.no);
    }
  }
  const ahmet = d.kayitlar.find((x) => x.no === "SK-2026-00001");
  assert.strictEqual(ahmet.musteriAdi, "Ahmet Şahin");
  assert.strictEqual(ahmet.durum, "Teslim edildi");
  assert.strictEqual(ahmet.gecmis[0].kullaniciAdi, "emre");
  assert.ok(ahmet.gecmis.some((g) => g.aciklama === "Müşteri arandı, cihazın hazır olduğu bildirildi."));
  const elif = d.kayitlar.find((x) => x.cihaz === "Samsung Galaxy S21");
  assert.strictEqual(elif.teknisyenAdi, "");
  assert.strictEqual(elif.gecmis[0].kullaniciAdi, "admin");
});

test("son durumlar örnek verideki gibi", () => {
  const d = demoVerisiniOlustur(BUGUN);
  const sayi = (durum) => d.kayitlar.filter((x) => x.durum === durum).length;
  assert.strictEqual(sayi("Teslim edildi"), 8);
  assert.strictEqual(sayi("Tamamlandı"), 4);
  assert.strictEqual(sayi("Devam ediyor"), 4);
  assert.strictEqual(sayi("Beklemede"), 3);
  assert.strictEqual(sayi("İptal edildi"), 1);
  const mehmet = d.kayitlar.find((x) => x.no === "SK-2026-00003");
  assert.strictEqual(mehmet.iscilikUcreti, 350);
  assert.strictEqual(mehmet.yapilanIslem, "Şarj soketi değiştirildi.");
  assert.strictEqual(k.toplamTutar(mehmet), 530);
});

test("iki çağrı birbirinden bağımsızdır", () => {
  const a = demoVerisiniOlustur(BUGUN);
  const b = demoVerisiniOlustur(BUGUN);
  const acik = a.kayitlar.find((x) => x.durum === "Devam ediyor");
  const parca = a.parcalar.find((p) => p.kod === "TRM-MX4");
  assert.strictEqual(k.parcaEkle(a, acik.id, parca.id, 3, "emre", BUGUN), null);
  assert.strictEqual(b.parcalar.find((p) => p.kod === "TRM-MX4").stokAdedi, parca.stokAdedi + 3);
});
