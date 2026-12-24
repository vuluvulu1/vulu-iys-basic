using System.Text.RegularExpressions;

namespace SiteApi;

// Yeni çalışan eklenirken yapılan kontroller.
public static class CalisanDogrulama
{
    // Hata yoksa null döner. Kullanıcı adı kırpılıp küçük harfe çevrilmiş haliyle kontrol edilir.
    public static string? Hata(CalisanIstegi istek)
    {
        string kullaniciAdi = KullaniciAdiniDuzenle(istek.KullaniciAdi);
        if (!Regex.IsMatch(kullaniciAdi, "^[a-z0-9._]{3,30}$"))
        {
            return "Kullanıcı adı 3-30 karakter olmalı; yalnızca harf, rakam, nokta ve alt çizgi.";
        }
        if (string.IsNullOrWhiteSpace(istek.AdSoyad)) return "Ad soyad boş olamaz.";
        if ((istek.Sifre ?? "").Length < 8) return "Şifre en az 8 karakter olmalı.";
        return null;
    }

    public static string KullaniciAdiniDuzenle(string? kullaniciAdi)
    {
        return (kullaniciAdi ?? "").Trim().ToLowerInvariant();
    }
}
