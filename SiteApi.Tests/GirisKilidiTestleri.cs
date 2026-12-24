using SiteApi;

namespace SiteApi.Tests;

// GirisKilidi statik durum tutar; her test farklı kullanıcı adı kullanır.
public class GirisKilidiTestleri
{
    [Fact]
    public void DortYanlis_KilitYok()
    {
        for (int n = 0; n < 4; n++) GirisKilidi.YanlisGirildi("t1");
        Assert.Equal(0, GirisKilidi.KalanDakika("t1"));
    }

    [Fact]
    public void BesinciYanlis_BesDakikaKilit()
    {
        for (int n = 0; n < 5; n++) GirisKilidi.YanlisGirildi("t2");
        Assert.Equal(5, GirisKilidi.KalanDakika("t2"));
    }

    [Fact]
    public void DogruGiris_SayaciSifirlar()
    {
        for (int n = 0; n < 4; n++) GirisKilidi.YanlisGirildi("t3");
        GirisKilidi.DogruGirildi("t3");
        GirisKilidi.YanlisGirildi("t3");
        Assert.Equal(0, GirisKilidi.KalanDakika("t3"));
    }
}
