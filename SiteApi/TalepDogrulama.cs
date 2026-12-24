using MongoDB.Bson;

namespace SiteApi;

// Formdan gelen talebin kontrolleri. Sunucu tarayıcıya güvenmez, hepsini yeniden kontrol eder.
public static class TalepDogrulama
{
    // Formdaki seçeneklerle aynı ("2–3" içindeki çizgi uzun çizgidir).
    public static readonly string[] TeknisyenSayilari = ["", "1", "2–3", "4 ve üzeri"];

    // Hata yoksa null döner.
    public static string? Hata(TalepIstegi istek)
    {
        int rakamSayisi = (istek.Telefon ?? "").Count(char.IsAsciiDigit);
        if (rakamSayisi < 10 || rakamSayisi > 13) return "Geçerli bir telefon numarası yazın.";
        if (!istek.KvkkOnay) return "KVKK aydınlatma metnini onaylamanız gerekiyor.";
        if (Uzunluk(istek.AdSoyad) > 100) return "Ad soyad çok uzun.";
        if (Uzunluk(istek.Isletme) > 100) return "İşletme adı çok uzun.";
        if (Uzunluk(istek.Sehir) > 50) return "Şehir çok uzun.";
        if (Uzunluk(istek.Not) > 1000) return "Not en fazla 1000 karakter olabilir.";
        if (!TeknisyenSayilari.Contains((istek.TeknisyenSayisi ?? "").Trim())) return "Teknisyen sayısı geçerli değil.";
        return null;
    }

    public static bool TuzakDoluMu(TalepIstegi istek)
    {
        return !string.IsNullOrWhiteSpace(istek.Website);
    }

    public static Talep TalebeCevir(TalepIstegi istek, DateTime simdi)
    {
        return new Talep
        {
            Id = ObjectId.GenerateNewId().ToString(),
            Tarih = simdi,
            AdSoyad = Kirp(istek.AdSoyad),
            Isletme = Kirp(istek.Isletme),
            Telefon = Kirp(istek.Telefon),
            Sehir = Kirp(istek.Sehir),
            TeknisyenSayisi = Kirp(istek.TeknisyenSayisi),
            Not = Kirp(istek.Not),
            Durum = TalepDurumlari.Yeni,
        };
    }

    private static int Uzunluk(string? metin) => Kirp(metin).Length;

    private static string Kirp(string? metin) => (metin ?? "").Trim();
}
