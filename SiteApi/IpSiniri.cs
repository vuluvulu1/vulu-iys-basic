using System.Collections.Concurrent;

namespace SiteApi;

// Aynı IP adresinden bir saat içinde en fazla 5 talep kabul edilir (formu dolduran botlara karşı).
// Sayaç bellekte durur; sunucu yeniden başlayınca sıfırlanır.
public static class IpSiniri
{
    public const int SaatlikHak = 5;

    private static readonly ConcurrentDictionary<string, List<DateTime>> Zamanlar = new();

    public static bool IzinVer(string ip, DateTime simdi)
    {
        List<DateTime> liste = Zamanlar.GetOrAdd(ip, _ => []);
        lock (liste)
        {
            liste.RemoveAll(z => z <= simdi.AddHours(-1));
            if (liste.Count >= SaatlikHak) return false;
            liste.Add(simdi);
            return true;
        }
    }
}
