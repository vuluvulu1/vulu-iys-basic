using SiteApi;

namespace SiteApi.Tests;

public class TalepDurumlariTestleri
{
    [Fact]
    public void Hepsi_Sirali() =>
        Assert.Equal(new[] { "Yeni", "Arandı", "Demo kuruldu", "Satıldı", "Vazgeçti" }, TalepDurumlari.Hepsi);

    [Fact]
    public void GecerliMi()
    {
        Assert.True(TalepDurumlari.GecerliMi("Arandı"));
        Assert.False(TalepDurumlari.GecerliMi("arandı"));
        Assert.False(TalepDurumlari.GecerliMi(""));
    }
}
