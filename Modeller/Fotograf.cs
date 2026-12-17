namespace Modeller;

// Mobil uygulamadan çekilen fotoğraf ya da teslimde müşterinin attığı imza.
// Resim veritabanında JPEG/PNG baytları olarak durur. Telefon resmi küçültüp gönderdiği için
// bir fotoğraf birkaç yüz KB olur; MongoDB'nin belge sınırı (16 MB) için sorun değildir.
public class Fotograf
{
    public string Id { get; set; } = "";
    public string ServisKaydiId { get; set; } = "";
    public string Tur { get; set; } = FotografTurleri.Fotograf;
    public DateTime Tarih { get; set; } = DateTime.UtcNow;
    public string IcerikTuru { get; set; } = "image/jpeg";
    public byte[] Veri { get; set; } = [];
}

public static class FotografTurleri
{
    public const string Fotograf = "Fotoğraf";
    public const string Imza = "İmza";
}
