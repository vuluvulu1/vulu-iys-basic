using System.Collections.Concurrent;
using System.Security.Cryptography;
using MongoDB.Driver;

namespace SiteApi;

// Giriş yapan her çalışana rastgele bir token verilir ve burada hangi çalışana ait olduğu tutulur.
// Yönetim sayfası her istekte bu tokenı "Authorization: Bearer <token>" başlığıyla gönderir.
// Tokenlar bellekte durur: sunucu yeniden başlarsa herkesin tekrar giriş yapması gerekir.
// (Mevcut Api/Oturumlar.cs'nin kopyası; iki proje birbirine bağlanmasın diye ayrı tutulur.)
public static class Oturumlar
{
    // Bu kadar süre hiç kullanılmayan token geçersiz olur.
    private static readonly TimeSpan BosKalmaSuresi = TimeSpan.FromHours(8);

    private class Oturum
    {
        public string CalisanId = "";
        public DateTime SonKullanim;
    }

    private static readonly ConcurrentDictionary<string, Oturum> tokenlar = new();

    public static string Ac(string calisanId)
    {
        string token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        tokenlar[token] = new Oturum { CalisanId = calisanId, SonKullanim = DateTime.UtcNow };
        return token;
    }

    public static void Kapat(HttpRequest istek)
    {
        tokenlar.TryRemove(TokeniOku(istek), out _);
    }

    // İsteği gönderen çalışanı döner; token yoksa, süresi dolmuşsa ya da hesap pasifse null döner.
    // Çalışan her seferinde veritabanından okunur, böylece pasif yapılan hesap hemen etkilenir.
    public static async Task<Calisan?> CalisaniBul(HttpRequest istek)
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

        var calisan = await Veritabani.Calisanlar.Find(c => c.Id == oturum.CalisanId).FirstOrDefaultAsync();
        if (calisan == null || !calisan.AktifMi)
        {
            return null;
        }
        return calisan;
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
