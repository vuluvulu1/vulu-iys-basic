namespace SiteApi;

// İstemciden gelen ve istemciye giden küçük veri paketleri.

public class TalepIstegi
{
    public string AdSoyad { get; set; } = "";
    public string Isletme { get; set; } = "";
    public string Telefon { get; set; } = "";
    public string Sehir { get; set; } = "";
    public string TeknisyenSayisi { get; set; } = "";
    public string Not { get; set; } = "";
    public bool KvkkOnay { get; set; }

    // Bot tuzağı: formda görünmez. Gerçek ziyaretçi bunu boş bırakır.
    public string Website { get; set; } = "";
}

public class GirisIstegi
{
    public string KullaniciAdi { get; set; } = "";
    public string Sifre { get; set; } = "";
}

public class GirisCevabi
{
    public string Token { get; set; } = "";
    public Calisan Calisan { get; set; } = new();
}

public class DurumIstegi
{
    public string Durum { get; set; } = "";
}

public class NotIstegi
{
    public string Metin { get; set; } = "";
}

public class SifreDegistirIstegi
{
    public string EskiSifre { get; set; } = "";
    public string YeniSifre { get; set; } = "";
}

public class CalisanIstegi
{
    public string KullaniciAdi { get; set; } = "";
    public string AdSoyad { get; set; } = "";
    public string Sifre { get; set; } = "";
}

public class AktiflikIstegi
{
    public bool AktifMi { get; set; }
}
