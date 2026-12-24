using SiteApi;

namespace SiteApi.Tests;

public class CalisanDogrulamaTestleri
{
    static CalisanIstegi C(string ad) => new() { KullaniciAdi = ad, AdSoyad = "Ayşe K", Sifre = "12345678" };

    [Theory]
    [InlineData("ayse.k")]
    [InlineData("AYSE")]
    [InlineData("ali_12")]
    public void KullaniciAdi_Gecerli(string ad) => Assert.Null(CalisanDogrulama.Hata(C(ad)));

    [Theory]
    [InlineData("ab")]
    [InlineData("ayşe")]
    [InlineData("ali veli")]
    [InlineData("abcdefghijklmnopqrstuvwxyz12345")]
    public void KullaniciAdi_Gecersiz(string ad) => Assert.Equal(
        "Kullanıcı adı 3-30 karakter olmalı; yalnızca harf, rakam, nokta ve alt çizgi.", CalisanDogrulama.Hata(C(ad)));

    [Fact]
    public void AdSoyadBos()
    {
        var c = C("ayse");
        c.AdSoyad = " ";
        Assert.Equal("Ad soyad boş olamaz.", CalisanDogrulama.Hata(c));
    }

    [Fact]
    public void SifreKisa()
    {
        var c = C("ayse");
        c.Sifre = "1234567";
        Assert.Equal("Şifre en az 8 karakter olmalı.", CalisanDogrulama.Hata(c));
    }
}
