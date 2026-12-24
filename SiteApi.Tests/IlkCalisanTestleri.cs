using SiteApi;

namespace SiteApi.Tests;

// Veritabanında hiç çalışan yokken açılan ilk hesabın bilgileri.
public class IlkCalisanTestleri
{
    [Fact]
    public void AyarYoksa_OrnekHesap()
    {
        var (kullaniciAdi, sifre) = Veritabani.IlkCalisanBilgileri(null, null);
        Assert.Equal("vulu", kullaniciAdi);
        Assert.Equal("vulu1234", sifre);
    }

    // Render'da değer boş bırakılırsa kullanıcı adı ve şifresi boş bir hesap açılmamalı.
    [Fact]
    public void BosBirakilanAyar_BosSifreliHesapAcmaz()
    {
        var (kullaniciAdi, sifre) = Veritabani.IlkCalisanBilgileri("", "   ");
        Assert.Equal("vulu", kullaniciAdi);
        Assert.Equal("vulu1234", sifre);
    }

    [Fact]
    public void VerilenAyarKullanilir()
    {
        var (kullaniciAdi, sifre) = Veritabani.IlkCalisanBilgileri("  Ayse.K ", "uzun-gizli-sifre");
        Assert.Equal("ayse.k", kullaniciAdi);
        Assert.Equal("uzun-gizli-sifre", sifre);
    }
}
