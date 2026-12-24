using System.Collections.Concurrent;

namespace SiteApi;

// Şifre tahmin etmeye çalışanları yavaşlatır: aynı kullanıcı adıyla üst üste 5 yanlış şifre girilirse
// o kullanıcı adı 5 dakika boyunca giriş yapamaz. Doğru şifreyle girilince sayaç sıfırlanır.
public static class GirisKilidi
{
    private const int HakSayisi = 5;
    private static readonly TimeSpan KilitSuresi = TimeSpan.FromMinutes(5);

    private class Deneme
    {
        public int YanlisSayisi;
        public DateTime KilitBitisi;
    }

    private static readonly ConcurrentDictionary<string, Deneme> denemeler = new();

    // Kilitliyse kaç dakika kaldığını, değilse 0 döner.
    public static int KalanDakika(string kullaniciAdi)
    {
        if (denemeler.TryGetValue(kullaniciAdi, out Deneme? deneme) && deneme.KilitBitisi > DateTime.UtcNow)
        {
            return (int)Math.Ceiling((deneme.KilitBitisi - DateTime.UtcNow).TotalMinutes);
        }
        return 0;
    }

    public static void YanlisGirildi(string kullaniciAdi)
    {
        Deneme deneme = denemeler.GetOrAdd(kullaniciAdi, _ => new Deneme());
        deneme.YanlisSayisi++;
        if (deneme.YanlisSayisi >= HakSayisi)
        {
            deneme.KilitBitisi = DateTime.UtcNow + KilitSuresi;
            deneme.YanlisSayisi = 0;
        }
    }

    public static void DogruGirildi(string kullaniciAdi)
    {
        denemeler.TryRemove(kullaniciAdi, out _);
    }
}
