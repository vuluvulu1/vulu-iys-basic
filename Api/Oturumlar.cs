using System.Collections.Concurrent;
using System.Security.Cryptography;
using Modeller;
using MongoDB.Driver;

namespace Api;

// Giriş yapan her kullanıcıya rastgele bir token verilir ve burada hangi kullanıcıya ait olduğu tutulur.
// Masaüstü ve mobil uygulama her istekte bu tokenı "Authorization: Bearer <token>" başlığıyla gönderir.
// Tokenlar bellekte durur: API yeniden başlarsa herkesin tekrar giriş yapması gerekir.
public static class Oturumlar
{
    // Bu kadar süre hiç kullanılmayan token geçersiz olur (unutulan açık oturumlar sonsuza kadar açık kalmasın).
    private static readonly TimeSpan BosKalmaSuresi = TimeSpan.FromHours(8);

    private class Oturum
    {
        public string KullaniciId = "";
        public DateTime SonKullanim;
    }

    private static readonly ConcurrentDictionary<string, Oturum> tokenlar = new();

    public static string Ac(string kullaniciId)
    {
        string token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        tokenlar[token] = new Oturum { KullaniciId = kullaniciId, SonKullanim = DateTime.UtcNow };
        return token;
    }

    public static void Kapat(HttpRequest istek)
    {
        tokenlar.TryRemove(TokeniOku(istek), out _);
    }

    // İsteği gönderen kullanıcıyı döner; token yoksa, süresi dolmuşsa ya da hesap pasifse null döner.
    // Kullanıcı her seferinde veritabanından okunur, böylece rolü değişen ya da pasif yapılan hesap hemen etkilenir.
    public static async Task<Kullanici?> KullaniciyiBul(HttpRequest istek)
    {
        string token = TokeniOku(istek);
        if (!tokenlar.TryGetValue(token, out Oturum? oturum))
        {
            return null;
        }

        if (DateTime.UtcNow - oturum.SonKullanim > BosKalmaSuresi)
        {
            tokenlar.TryRemove(token, out _);
            return null;
        }
        oturum.SonKullanim = DateTime.UtcNow;

        var kullanici = await Veritabani.Kullanicilar.Find(k => k.Id == oturum.KullaniciId).FirstOrDefaultAsync();
        if (kullanici == null || !kullanici.AktifMi)
        {
            return null;
        }
        return kullanici;
    }

    private static string TokeniOku(HttpRequest istek)
    {
        string baslik = istek.Headers.Authorization.ToString();
        if (baslik.StartsWith("Bearer "))
        {
            return baslik.Substring("Bearer ".Length);
        }
        return "";
    }
}
