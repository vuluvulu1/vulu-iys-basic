using SiteApi;

namespace SiteApi.Tests;

// IpSiniri statik durum tutar; her test kendi IP adresini kullanır.
public class IpSiniriTestleri
{
    static readonly DateTime T0 = new(2026, 12, 24, 9, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void IlkBesKabul_AltinciRed()
    {
        for (int n = 0; n < 5; n++) Assert.True(IpSiniri.IzinVer("10.0.0.1", T0));
        Assert.False(IpSiniri.IzinVer("10.0.0.1", T0));
    }

    [Fact]
    public void PencereKayar()
    {
        for (int n = 0; n < 5; n++) IpSiniri.IzinVer("10.0.0.2", T0);
        Assert.False(IpSiniri.IzinVer("10.0.0.2", T0.AddMinutes(59)));
        Assert.True(IpSiniri.IzinVer("10.0.0.2", T0.AddMinutes(61)));
    }

    [Fact]
    public void FarkliIpEtkilenmez()
    {
        for (int n = 0; n < 5; n++) IpSiniri.IzinVer("10.0.0.3", T0);
        Assert.True(IpSiniri.IzinVer("10.0.0.4", T0));
    }
}
