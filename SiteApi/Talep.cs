using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SiteApi;

// Sitedeki formdan gelen bir demo talebi.
public class Talep
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = "";

    public DateTime Tarih { get; set; }
    public string AdSoyad { get; set; } = "";
    public string Isletme { get; set; } = "";
    public string Telefon { get; set; } = "";
    public string Sehir { get; set; } = "";
    public string TeknisyenSayisi { get; set; } = "";
    public string Not { get; set; } = "";
    public string Durum { get; set; } = TalepDurumlari.Yeni;

    // Durum değişiklikleri ve notlar. Satırlar eklenir, hiçbir zaman değiştirilmez.
    public List<TalepGecmisSatiri> Gecmis { get; set; } = [];
}

public class TalepGecmisSatiri
{
    public DateTime Tarih { get; set; }
    public string KullaniciAdi { get; set; } = "";
    public string Aciklama { get; set; } = "";
}

public static class TalepDurumlari
{
    public const string Yeni = "Yeni";
    public const string Arandi = "Arandı";
    public const string DemoKuruldu = "Demo kuruldu";
    public const string Satildi = "Satıldı";
    public const string Vazgecti = "Vazgeçti";

    public static readonly string[] Hepsi = [Yeni, Arandi, DemoKuruldu, Satildi, Vazgecti];

    public static bool GecerliMi(string durum)
    {
        return Hepsi.Contains(durum);
    }
}
