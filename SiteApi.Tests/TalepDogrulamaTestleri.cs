using SiteApi;

namespace SiteApi.Tests;

public class TalepDogrulamaTestleri
{
    static TalepIstegi Gecerli() => new() { Telefon = "0555 201 11 01", KvkkOnay = true };

    [Fact]
    public void GecerliTalep_HataYok() => Assert.Null(TalepDogrulama.Hata(Gecerli()));

    [Theory]
    [InlineData("0555 201 11 01")]
    [InlineData("+90 555 201 11 01")]
    [InlineData("05552011101")]
    [InlineData("(0555) 201-11-01")]
    public void TelefonYazilislari_Gecerli(string tel)
    {
        var i = Gecerli();
        i.Telefon = tel;
        Assert.Null(TalepDogrulama.Hata(i));
    }

    [Theory]
    [InlineData("")]
    [InlineData("555 11")]
    [InlineData("12345678901234")]
    public void TelefonGecersiz_Hata(string tel)
    {
        var i = Gecerli();
        i.Telefon = tel;
        Assert.Equal("Geçerli bir telefon numarası yazın.", TalepDogrulama.Hata(i));
    }

    [Fact]
    public void KvkkOnaysiz_Hata()
    {
        var i = Gecerli();
        i.KvkkOnay = false;
        Assert.Equal("KVKK aydınlatma metnini onaylamanız gerekiyor.", TalepDogrulama.Hata(i));
    }

    [Fact]
    public void UzunAlanlar_Hata()
    {
        var i = Gecerli(); i.AdSoyad = new string('a', 101);
        Assert.Equal("Ad soyad çok uzun.", TalepDogrulama.Hata(i));
        i = Gecerli(); i.Isletme = new string('a', 101);
        Assert.Equal("İşletme adı çok uzun.", TalepDogrulama.Hata(i));
        i = Gecerli(); i.Sehir = new string('a', 51);
        Assert.Equal("Şehir çok uzun.", TalepDogrulama.Hata(i));
        i = Gecerli(); i.Not = new string('a', 1001);
        Assert.Equal("Not en fazla 1000 karakter olabilir.", TalepDogrulama.Hata(i));
    }

    [Theory]
    [InlineData("")]
    [InlineData("1")]
    [InlineData("2–3")]
    [InlineData("4 ve üzeri")]
    public void TeknisyenSayisi_Gecerli(string s)
    {
        var i = Gecerli();
        i.TeknisyenSayisi = s;
        Assert.Null(TalepDogrulama.Hata(i));
    }

    [Fact]
    public void TeknisyenSayisi_Gecersiz()
    {
        var i = Gecerli();
        i.TeknisyenSayisi = "10";
        Assert.Equal("Teknisyen sayısı geçerli değil.", TalepDogrulama.Hata(i));
    }

    [Fact]
    public void Tuzak()
    {
        var i = Gecerli();
        Assert.False(TalepDogrulama.TuzakDoluMu(i));
        i.Website = "http://spam";
        Assert.True(TalepDogrulama.TuzakDoluMu(i));
    }

    [Fact]
    public void TalebeCevir_KirpilirVeYeniOlur()
    {
        var simdi = new DateTime(2026, 12, 24, 9, 0, 0, DateTimeKind.Utc);
        var i = Gecerli();
        i.AdSoyad = "  Kemal Arı ";
        i.Not = " Fiyat ";
        Talep t = TalepDogrulama.TalebeCevir(i, simdi);
        Assert.Equal("Kemal Arı", t.AdSoyad);
        Assert.Equal("Fiyat", t.Not);
        Assert.Equal("Yeni", t.Durum);
        Assert.Equal(simdi, t.Tarih);
        Assert.Empty(t.Gecmis);
        Assert.False(string.IsNullOrEmpty(t.Id));
    }
}
