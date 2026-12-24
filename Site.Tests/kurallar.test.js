const test = require("node:test");
const assert = require("node:assert");
const k = require("../Site/js/demo/kurallar.js");

const BUGUN = new Date(2026, 11, 24, 12, 0);
const gunOnce = (n) => new Date(BUGUN.getTime() - n * 24 * 3600 * 1000);
const SONRA = new Date(2026, 11, 24, 12, 30);

// Elle kurulmuş küçük bir demo durumu.
function ornekDurum() {
  return {
    isletmeAdi: "Düzce Bilişim",
    yil: 2026,
    sonNo: 2,
    sonId: 100,
    personel: [
      { kullaniciAdi: "admin", adSoyad: "Yönetici", rol: "Yönetici", stokYetkisi: true, aktifMi: true, telefon: "" },
      { kullaniciAdi: "emre", adSoyad: "Emre Yılmaz", rol: "Teknisyen", stokYetkisi: false, aktifMi: true, telefon: "0555 101 01 01" },
      { kullaniciAdi: "oguz", adSoyad: "Oğuz Demir", rol: "Teknisyen", stokYetkisi: false, aktifMi: false, telefon: "0555 101 01 04" },
    ],
    parcalar: [
      { id: "p1", kod: "IP11-EKR", ad: "iPhone 11 Ekran (Orijinal)", birimFiyat: 3250, stokAdedi: 6, kritikSeviye: 2 },
      { id: "p2", kod: "HDMI-PRT", ad: "Laptop HDMI Portu", birimFiyat: 150, stokAdedi: 1, kritikSeviye: 3 },
    ],
    musteriler: [
      { id: "m1", adSoyad: "Ahmet Şahin", telefon: "0555 201 11 01", email: "", adres: "" },
      { id: "m2", adSoyad: "Mehmet Öztürk", telefon: "0555 201 11 03", email: "", adres: "" },
    ],
    kayitlar: [
      {
        id: "k1", no: "SK-2026-00001", musteriId: "m1", musteriAdi: "Ahmet Şahin", musteriTelefon: "0555 201 11 01",
        teknisyenKullaniciAdi: "emre", teknisyenAdi: "Emre Yılmaz", cihaz: "iPhone 11", seriNo: "", sorun: "Ekran kırık.",
        aksesuarlar: "", yapilanIslem: "", durum: "Beklemede", iscilikUcreti: 0, odendiMi: false, imza: null,
        acilisTarihi: BUGUN, parcalar: [], gecmis: [{ tarih: BUGUN, kullaniciAdi: "emre", adSoyad: "Emre Yılmaz", aciklama: "Kayıt açıldı.", fotograflar: [] }],
      },
      {
        id: "k2", no: "SK-2026-00002", musteriId: "m2", musteriAdi: "Mehmet Öztürk", musteriTelefon: "0555 201 11 03",
        teknisyenKullaniciAdi: "emre", teknisyenAdi: "Emre Yılmaz", cihaz: "Samsung Galaxy A54", seriNo: "", sorun: "Şarj olmuyor.",
        aksesuarlar: "", yapilanIslem: "Şarj soketi değiştirildi.", durum: "Tamamlandı", iscilikUcreti: 350, odendiMi: false, imza: null,
        acilisTarihi: gunOnce(2), parcalar: [], gecmis: [{ tarih: gunOnce(2), kullaniciAdi: "emre", adSoyad: "Emre Yılmaz", aciklama: "Kayıt açıldı.", fotograflar: [] }],
      },
    ],
  };
}

const sonSatir = (kayit) => kayit.gecmis[kayit.gecmis.length - 1];
const nolar = (liste) => liste.map((x) => x.no);

test("SERVIS_DURUMLARI programdakiyle aynı", () => {
  assert.deepStrictEqual(k.SERVIS_DURUMLARI, ["Beklemede", "Devam ediyor", "Tamamlandı", "Teslim edildi", "İptal edildi"]);
});

test("toplamTutar: işçilik + parçalar", () => {
  assert.strictEqual(k.toplamTutar({ iscilikUcreti: 500, parcalar: [{ adet: 1, birimFiyat: 3250 }] }), 3750);
  assert.strictEqual(k.toplamTutar({ iscilikUcreti: 200, parcalar: [{ adet: 2, birimFiyat: 950 }] }), 2100);
});

test("ozet: programdaki Ozet ile aynı sayımlar", () => {
  const kayit = (durum, acilis, iscilik, odendiMi) => ({ durum, acilisTarihi: acilis, iscilikUcreti: iscilik, odendiMi, parcalar: [] });
  const d = {
    parcalar: [{ stokAdedi: 2, kritikSeviye: 2 }, { stokAdedi: 5, kritikSeviye: 2 }],
    kayitlar: [
      kayit("Beklemede", BUGUN, 0, false),
      kayit("Devam ediyor", gunOnce(3), 0, false),
      kayit("Tamamlandı", gunOnce(3), 400, false),
      kayit("Teslim edildi", gunOnce(5), 1850, false),
      kayit("Teslim edildi", gunOnce(6), 700, true),
    ],
  };
  assert.deepStrictEqual(k.ozet(d, BUGUN), { acikIs: 2, teslimBekleyen: 1, bugunAcilan: 1, kritikStok: 1, odenmemisTutar: 1850 });
});

test("kayitAra: Türkçe harfler, telefon yazılışları, no ve süzgeç", () => {
  const d = ornekDurum();
  assert.deepStrictEqual(nolar(k.kayitAra(d, "İPHONE", "Tümü")), ["SK-2026-00001"]);
  assert.deepStrictEqual(nolar(k.kayitAra(d, "ıphone", "Tümü")), ["SK-2026-00001"]);
  assert.deepStrictEqual(nolar(k.kayitAra(d, "ŞAHİN", "Tümü")), ["SK-2026-00001"]);
  assert.deepStrictEqual(nolar(k.kayitAra(d, "5552011103", "Tümü")), ["SK-2026-00002"]);
  assert.deepStrictEqual(nolar(k.kayitAra(d, "+90 555 201 11 03", "Tümü")), ["SK-2026-00002"]);
  assert.deepStrictEqual(nolar(k.kayitAra(d, "SK-2026-00002", "Tümü")), ["SK-2026-00002"]);
  assert.deepStrictEqual(nolar(k.kayitAra(d, "", "Tamamlandı")), ["SK-2026-00002"]);
  assert.deepStrictEqual(nolar(k.kayitAra(d, "", "Tümü")), ["SK-2026-00001", "SK-2026-00002"]);
  assert.deepStrictEqual(nolar(k.kayitAra(d, "  ", "Tümü")), ["SK-2026-00001", "SK-2026-00002"]);
});

test("kayitAra: cihaz adındaki sayı telefonlarla karışmaz", () => {
  const d = ornekDurum();
  assert.deepStrictEqual(nolar(k.kayitAra(d, "iphone 11", "Tümü")), ["SK-2026-00001"]);
});

test("kayitBulNo", () => {
  const d = ornekDurum();
  assert.strictEqual(k.kayitBulNo(d, "SK-2026-00002").id, "k2");
  assert.strictEqual(k.kayitBulNo(d, "SK-2026-00099"), null);
});

test("musteriAra: ad ve telefon, ada göre sıralı", () => {
  const d = ornekDurum();
  assert.deepStrictEqual(k.musteriAra(d, "ŞAHİN").map((m) => m.adSoyad), ["Ahmet Şahin"]);
  assert.deepStrictEqual(k.musteriAra(d, "5552011103").map((m) => m.adSoyad), ["Mehmet Öztürk"]);
  assert.deepStrictEqual(k.musteriAra(d, "").map((m) => m.adSoyad), ["Ahmet Şahin", "Mehmet Öztürk"]);
});

test("musteriEkle", () => {
  const d = ornekDurum();
  assert.deepStrictEqual(k.musteriEkle(d, { adSoyad: "  ", telefon: "" }), { hata: "Ad soyad boş olamaz.", musteri: null });
  assert.strictEqual(d.musteriler.length, 2);
  const sonuc = k.musteriEkle(d, { adSoyad: " Kemal Arı ", telefon: " 0532 000 00 01 ", email: "", adres: "" });
  assert.strictEqual(sonuc.hata, null);
  assert.strictEqual(sonuc.musteri.adSoyad, "Kemal Arı");
  assert.strictEqual(sonuc.musteri.telefon, "0532 000 00 01");
  assert.ok(d.musteriler.includes(sonuc.musteri));
});

test("kayitAc: hatalar sırayla ve hiçbir şey değişmez", () => {
  const d = ornekDurum();
  const bilgi = { musteriId: "m1", teknisyenKullaniciAdi: "", cihaz: "Lenovo Tab M10", seriNo: "", sorun: "Şarj soketi gevşek.", aksesuarlar: "" };
  assert.strictEqual(k.kayitAc(d, { ...bilgi, musteriId: "yok" }, "admin", SONRA).hata, "Müşteri bulunamadı.");
  assert.strictEqual(k.kayitAc(d, { ...bilgi, cihaz: " " }, "admin", SONRA).hata, "Cihaz bilgisi boş olamaz.");
  assert.strictEqual(k.kayitAc(d, { ...bilgi, sorun: "" }, "admin", SONRA).hata, "Sorun boş olamaz.");
  assert.strictEqual(k.kayitAc(d, { ...bilgi, teknisyenKullaniciAdi: "kimse" }, "admin", SONRA).hata, "Teknisyen bulunamadı.");
  assert.strictEqual(k.kayitAc(d, { ...bilgi, teknisyenKullaniciAdi: "oguz" }, "admin", SONRA).hata, "Pasif personele iş atanamaz.");
  assert.strictEqual(d.kayitlar.length, 2);
  assert.strictEqual(d.sonNo, 2);
});

test("kayitAc: başarı", () => {
  const d = ornekDurum();
  const { hata, kayit } = k.kayitAc(d, { musteriId: "m1", teknisyenKullaniciAdi: "", cihaz: " Lenovo Tab M10 ", seriNo: "HA1", sorun: "Şarj soketi gevşek.", aksesuarlar: "Kılıf" }, "admin", SONRA);
  assert.strictEqual(hata, null);
  assert.strictEqual(kayit.no, "SK-2026-00003");
  assert.strictEqual(kayit.musteriAdi, "Ahmet Şahin");
  assert.strictEqual(kayit.musteriTelefon, "0555 201 11 01");
  assert.strictEqual(kayit.cihaz, "Lenovo Tab M10");
  assert.strictEqual(kayit.teknisyenAdi, "");
  assert.strictEqual(kayit.durum, "Beklemede");
  assert.strictEqual(kayit.acilisTarihi, SONRA);
  assert.strictEqual(kayit.gecmis[0].aciklama, "Kayıt açıldı.");
  assert.strictEqual(kayit.gecmis[0].kullaniciAdi, "admin");
  assert.strictEqual(kayit.gecmis[0].adSoyad, "Yönetici");
  assert.strictEqual(d.sonNo, 3);
  assert.ok(d.kayitlar.includes(kayit));
  const ikinci = k.kayitAc(d, { musteriId: "m2", teknisyenKullaniciAdi: "emre", cihaz: "HP", seriNo: "", sorun: "Yavaş.", aksesuarlar: "" }, "admin", SONRA).kayit;
  assert.strictEqual(ikinci.no, "SK-2026-00004");
  assert.strictEqual(ikinci.teknisyenAdi, "Emre Yılmaz");
  assert.notStrictEqual(ikinci.id, kayit.id);
});

test("parcaEkle: hatalar ve stok değişmez", () => {
  const d = ornekDurum();
  assert.strictEqual(k.parcaEkle(d, "k1", "p1", 0, "emre", SONRA), "Adet en az 1 olmalı.");
  assert.strictEqual(k.parcaEkle(d, "k1", "p1", 1.5, "emre", SONRA), "Adet en az 1 olmalı.");
  assert.strictEqual(k.parcaEkle(d, "k1", "p2", 2, "emre", SONRA), "Stokta yeterli Laptop HDMI Portu yok.");
  assert.strictEqual(d.parcalar[1].stokAdedi, 1);
  assert.strictEqual(k.parcaEkle(d, "k1", "yok", 1, "emre", SONRA), "Parça bulunamadı.");
  assert.strictEqual(k.parcaEkle(d, "yok", "p1", 1, "emre", SONRA), "Kayıt bulunamadı.");
  for (const durum of ["Teslim edildi", "İptal edildi"]) {
    d.kayitlar[1].durum = durum;
    assert.strictEqual(k.parcaEkle(d, "k2", "p1", 1, "emre", SONRA), "Teslim edilmiş ya da iptal edilmiş kayda parça eklenemez.");
  }
  assert.strictEqual(d.parcalar[0].stokAdedi, 6);
  assert.strictEqual(d.kayitlar[0].parcalar.length, 0);
});

test("parcaEkle ve parcaCikar: stok düşer ve geri döner, geçmişe yazılır", () => {
  const d = ornekDurum();
  const kayit = d.kayitlar[0];
  assert.strictEqual(k.parcaEkle(d, "k1", "p1", 2, "emre", SONRA), null);
  assert.strictEqual(d.parcalar[0].stokAdedi, 4);
  assert.strictEqual(kayit.parcalar.length, 1);
  assert.deepStrictEqual({ ...kayit.parcalar[0], id: undefined }, { id: undefined, parcaId: "p1", ad: "iPhone 11 Ekran (Orijinal)", adet: 2, birimFiyat: 3250 });
  assert.strictEqual(sonSatir(kayit).aciklama, "Parça eklendi: iPhone 11 Ekran (Orijinal) (2 adet)");
  assert.strictEqual(sonSatir(kayit).adSoyad, "Emre Yılmaz");
  assert.strictEqual(k.parcaCikar(d, "k1", "yok", "emre", SONRA), "Parça satırı bulunamadı.");
  assert.strictEqual(k.parcaCikar(d, "k1", kayit.parcalar[0].id, "emre", SONRA), null);
  assert.strictEqual(d.parcalar[0].stokAdedi, 6);
  assert.strictEqual(kayit.parcalar.length, 0);
  assert.strictEqual(sonSatir(kayit).aciklama, "Parça çıkarıldı: iPhone 11 Ekran (Orijinal) (2 adet)");
});

test("durumDegistir", () => {
  const d = ornekDurum();
  const kayit = d.kayitlar[0];
  assert.strictEqual(k.durumDegistir(d, "k1", "Bilinmeyen", "emre", SONRA), "Geçersiz durum.");
  assert.strictEqual(k.durumDegistir(d, "k1", "Beklemede", "emre", SONRA), null);
  assert.strictEqual(kayit.gecmis.length, 1);
  assert.strictEqual(k.durumDegistir(d, "k1", "Devam ediyor", "emre", SONRA), null);
  assert.strictEqual(kayit.durum, "Devam ediyor");
  assert.strictEqual(sonSatir(kayit).aciklama, "Durum: Beklemede → Devam ediyor");
  assert.strictEqual(sonSatir(kayit).tarih, SONRA);
});

test("teslimEt: hatalar", () => {
  const d = ornekDurum();
  const bilgi = { yapilanIslem: "Ekran değişti.", iscilikUcreti: 500, odendiMi: true, imza: null };
  assert.strictEqual(k.teslimEt(d, "k1", { ...bilgi, yapilanIslem: "  " }, "emre", SONRA), "Cihaza yapılan işlemi yazın; teslim formunda yer alır.");
  assert.strictEqual(k.teslimEt(d, "k1", { ...bilgi, iscilikUcreti: -1 }, "emre", SONRA), "Ücret eksi olamaz.");
  assert.strictEqual(k.teslimEt(d, "k1", { ...bilgi, iscilikUcreti: "abc" }, "emre", SONRA), "İşçilik ücretini sayı olarak yazın.");
  assert.strictEqual(d.kayitlar[0].durum, "Beklemede");
  d.kayitlar[0].durum = "Teslim edildi";
  assert.strictEqual(k.teslimEt(d, "k1", bilgi, "emre", SONRA), "Bu kayıt zaten teslim edildi.");
});

test("teslimEt: masaüstünden (imzasız) ve telefondan (imzalı)", () => {
  const d = ornekDurum();
  assert.strictEqual(k.teslimEt(d, "k2", { yapilanIslem: " Soket değişti. ", iscilikUcreti: "350", odendiMi: true, imza: null }, "admin", SONRA), null);
  const k2 = d.kayitlar[1];
  assert.strictEqual(k2.durum, "Teslim edildi");
  assert.strictEqual(k2.yapilanIslem, "Soket değişti.");
  assert.strictEqual(k2.iscilikUcreti, 350);
  assert.strictEqual(k2.odendiMi, true);
  assert.strictEqual(sonSatir(k2).aciklama, "Durum: Tamamlandı → Teslim edildi");
  assert.deepStrictEqual(sonSatir(k2).fotograflar, []);

  assert.strictEqual(k.teslimEt(d, "k1", { yapilanIslem: "Ekran değişti.", iscilikUcreti: 0, odendiMi: false, imza: "data:image/png;base64,AA" }, "emre", SONRA), null);
  const k1 = d.kayitlar[0];
  assert.strictEqual(k1.imza, "data:image/png;base64,AA");
  assert.strictEqual(sonSatir(k1).aciklama, "Durum: Beklemede → Teslim edildi — Müşteri imzası alındı");
  assert.deepStrictEqual(sonSatir(k1).fotograflar, ["data:image/png;base64,AA"]);
});

test("raporEkle: programdaki rapor satırı", () => {
  const d = ornekDurum();
  const kayit = d.kayitlar[0];
  assert.strictEqual(k.raporEkle(d, "k1", { aciklama: " ", yeniDurum: "Beklemede", fotograflar: [] }, "emre", SONRA), "Rapor boş olamaz.");
  assert.strictEqual(k.raporEkle(d, "k1", { aciklama: "x", yeniDurum: "Yok", fotograflar: [] }, "emre", SONRA), "Geçersiz durum.");
  assert.strictEqual(kayit.gecmis.length, 1);
  assert.strictEqual(k.raporEkle(d, "k1", { aciklama: "Ekran söküldü.", yeniDurum: "Devam ediyor", fotograflar: ["img/ornek-ekran.svg"] }, "emre", SONRA), null);
  assert.strictEqual(sonSatir(kayit).aciklama, "Durum: Beklemede → Devam ediyor — Ekran söküldü.");
  assert.deepStrictEqual(sonSatir(kayit).fotograflar, ["img/ornek-ekran.svg"]);
  assert.strictEqual(kayit.durum, "Devam ediyor");
  assert.strictEqual(k.raporEkle(d, "k1", { aciklama: "", yeniDurum: "Devam ediyor", fotograflar: ["img/ornek-kasa.svg"] }, "emre", SONRA), null);
  assert.strictEqual(sonSatir(kayit).aciklama, "Fotoğraf eklendi");
  assert.strictEqual(k.raporEkle(d, "k1", { aciklama: "", yeniDurum: "Tamamlandı", fotograflar: [] }, "emre", SONRA), null);
  assert.strictEqual(sonSatir(kayit).aciklama, "Durum: Devam ediyor → Tamamlandı");
});

test("notEkle", () => {
  const d = ornekDurum();
  assert.strictEqual(k.notEkle(d, "k1", "   ", "emre", SONRA), "Not boş olamaz.");
  assert.strictEqual(k.notEkle(d, "k1", " Müşteri arandı. ", "emre", SONRA), null);
  assert.strictEqual(sonSatir(d.kayitlar[0]).aciklama, "Müşteri arandı.");
});

test("whatsappMesaji: her durumun metni programdakiyle aynı", () => {
  const kayit = { musteriAdi: "Mehmet Öztürk", no: "SK-2026-00002", cihaz: "Samsung Galaxy A54", iscilikUcreti: 350, parcalar: [] };
  const giris = "Merhaba Mehmet Öztürk, SK-2026-00002 numaralı kayıttaki Samsung Galaxy A54 cihazınız ";
  assert.strictEqual(k.whatsappMesaji({ ...kayit, durum: "Tamamlandı" }), giris + "hazır. Toplam tutar: 350,00 ₺. Cihazınızı teslim alabilirsiniz.");
  assert.strictEqual(k.whatsappMesaji({ ...kayit, durum: "Beklemede" }), giris + "servisimize alınmıştır. Durumu hakkında sizi bilgilendireceğiz.");
  assert.strictEqual(k.whatsappMesaji({ ...kayit, durum: "Devam ediyor" }), giris + "üzerinde çalışıyoruz. Hazır olduğunda size haber vereceğiz.");
  assert.strictEqual(k.whatsappMesaji({ ...kayit, durum: "Teslim edildi" }), giris + "teslim edilmiştir. Bizi tercih ettiğiniz için teşekkür ederiz.");
  assert.strictEqual(k.whatsappMesaji({ ...kayit, durum: "İptal edildi" }), giris + "için servis kaydı kapatılmıştır. Cihazınızı teslim alabilirsiniz.");
});

test("rapor: programdaki Rapor ile aynı hesap", () => {
  const kayit = (durum, acilis, teknisyenAdi, iscilik, odendiMi, parcalar) =>
    ({ durum, acilisTarihi: acilis, teknisyenAdi, iscilikUcreti: iscilik, odendiMi, parcalar });
  const d = {
    kayitlar: [
      kayit("Teslim edildi", gunOnce(10), "Emre Yılmaz", 500, true, [{ ad: "iPhone 11 Ekran (Orijinal)", adet: 1, birimFiyat: 3250 }]),
      kayit("Tamamlandı", gunOnce(8), "Emre Yılmaz", 350, false, [{ ad: "Samsung Şarj Soketi (Type-C)", adet: 1, birimFiyat: 180 }]),
      kayit("İptal edildi", gunOnce(7), "Burak Kaya", 0, false, [{ ad: "Kingston 8 GB DDR4 RAM", adet: 5, birimFiyat: 950 }]),
      kayit("Beklemede", gunOnce(5), "", 0, false, []),
      kayit("Teslim edildi", gunOnce(4), "Selin Aydın", 200, true, [{ ad: "Kingston 8 GB DDR4 RAM", adet: 2, birimFiyat: 950 }]),
      kayit("Devam ediyor", gunOnce(1), "Emre Yılmaz", 0, false, []),
    ],
  };
  const sonuc = k.rapor(d, gunOnce(12), gunOnce(1));
  assert.deepStrictEqual(sonuc, {
    acilanIs: 5,
    tamamlananIs: 3,
    iptalEdilenIs: 1,
    toplamTutar: 3750 + 530 + 0 + 2100,
    tahsilEdilen: 3750 + 2100,
    teknisyenler: [
      { teknisyenAdi: "Emre Yılmaz", isSayisi: 2, tutar: 4280 },
      { teknisyenAdi: "(Atanmamış)", isSayisi: 1, tutar: 0 },
      { teknisyenAdi: "Selin Aydın", isSayisi: 1, tutar: 2100 },
    ],
    enCokKullanilanParcalar: [
      { parcaAdi: "Kingston 8 GB DDR4 RAM", adet: 2 },
      { parcaAdi: "iPhone 11 Ekran (Orijinal)", adet: 1 },
      { parcaAdi: "Samsung Şarj Soketi (Type-C)", adet: 1 },
    ],
  });
});

test("rapor: en çok 10 parça", () => {
  const parcalar = Array.from({ length: 12 }, (_, i) => ({ ad: "P" + i, adet: 12 - i, birimFiyat: 1 }));
  const d = { kayitlar: [{ durum: "Tamamlandı", acilisTarihi: gunOnce(1), teknisyenAdi: "A", iscilikUcreti: 0, odendiMi: false, parcalar }] };
  assert.strictEqual(k.rapor(d, gunOnce(2), BUGUN).enCokKullanilanParcalar.length, 10);
});

test("teslimBilgisiHatasi: teslimEt'in ilk denetimleri, aynı sırayla ve aynı metinlerle", () => {
  assert.strictEqual(k.teslimBilgisiHatasi({ yapilanIslem: "  ", iscilikUcreti: "abc" }), "Cihaza yapılan işlemi yazın; teslim formunda yer alır.");
  assert.strictEqual(k.teslimBilgisiHatasi({ yapilanIslem: "Ekran değişti", iscilikUcreti: "abc" }), "İşçilik ücretini sayı olarak yazın.");
  assert.strictEqual(k.teslimBilgisiHatasi({ yapilanIslem: "Ekran değişti", iscilikUcreti: "-5" }), "Ücret eksi olamaz.");
  assert.strictEqual(k.teslimBilgisiHatasi({ yapilanIslem: "Ekran değişti", iscilikUcreti: "350,50" }), null);
  assert.strictEqual(k.teslimBilgisiHatasi({ yapilanIslem: "Ekran değişti", iscilikUcreti: "" }), null);
});
