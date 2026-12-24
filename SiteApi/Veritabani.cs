using MongoDB.Bson;
using MongoDB.Driver;

namespace SiteApi;

// MongoDB'ye erişen tek yer. Koleksiyonlar burada bir kere açılır, controller'lar buradan kullanır.
// vulu sitesinin veritabanı işletmelerin veritabanlarından ayrıdır (varsayılan adı vulu_site).
public static class Veritabani
{
    public static IMongoCollection<Talep> Talepler = null!;
    public static IMongoCollection<Calisan> Calisanlar = null!;

    public static async Task Baslat(IConfiguration ayarlar)
    {
        string baglantiDizesi = ayarlar["Mongo:BaglantiDizesi"] ?? "mongodb://localhost:27017";
        string veritabaniAdi = ayarlar["Mongo:VeritabaniAdi"] ?? "vulu_site";

        var istemci = new MongoClient(baglantiDizesi);
        var veritabani = istemci.GetDatabase(veritabaniAdi);

        Talepler = veritabani.GetCollection<Talep>("talepler");
        Calisanlar = veritabani.GetCollection<Calisan>("calisanlar");

        // Aynı kullanıcı adıyla iki hesap açılamasın.
        var kullaniciAdiIndexi = new CreateIndexModel<Calisan>(
            Builders<Calisan>.IndexKeys.Ascending(c => c.KullaniciAdi),
            new CreateIndexOptions { Unique = true });
        await Calisanlar.Indexes.CreateOneAsync(kullaniciAdiIndexi);

        // Hiç çalışan yoksa ilk hesap ayarlardan (Render'da ortam değişkenlerinden) açılır.
        long calisanSayisi = await Calisanlar.CountDocumentsAsync(_ => true);
        if (calisanSayisi == 0)
        {
            var (kullaniciAdi, sifre) = IlkCalisanBilgileri(ayarlar["IlkCalisan:KullaniciAdi"], ayarlar["IlkCalisan:Sifre"]);
            var ilk = new Calisan
            {
                Id = YeniId(),
                KullaniciAdi = kullaniciAdi,
                SifreHash = BCrypt.Net.BCrypt.HashPassword(sifre),
                AdSoyad = "vulu",
            };
            await Calisanlar.InsertOneAsync(ilk);
            if (sifre == OrnekSifre)
            {
                Console.WriteLine("UYARI: İlk çalışan hesabı örnek şifreyle açıldı (IlkCalisan__Sifre verilmedi). Girip hemen şifreyi değiştirin.");
            }
        }
    }

    private const string OrnekKullaniciAdi = "vulu";
    private const string OrnekSifre = "vulu1234";

    // Ayar hiç yoksa ya da boş bırakılmışsa örnek hesap açılır; kullanıcı adı ya da şifresi boş bir hesap asla açılmaz.
    public static (string KullaniciAdi, string Sifre) IlkCalisanBilgileri(string? kullaniciAdi, string? sifre)
    {
        string ad = CalisanDogrulama.KullaniciAdiniDuzenle(kullaniciAdi);
        return (
            ad == "" ? OrnekKullaniciAdi : ad,
            string.IsNullOrWhiteSpace(sifre) ? OrnekSifre : sifre);
    }

    public static string YeniId()
    {
        return ObjectId.GenerateNewId().ToString();
    }
}
