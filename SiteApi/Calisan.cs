using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SiteApi;

// Yönetim sayfasına giren vulu çalışanı. Tek tür hesap vardır.
public class Calisan
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = "";

    public string KullaniciAdi { get; set; } = "";

    // Şifrenin kendisi değil, BCrypt özeti saklanır; istemciye hiç gönderilmez.
    [JsonIgnore]
    public string SifreHash { get; set; } = "";

    public string AdSoyad { get; set; } = "";
    public bool AktifMi { get; set; } = true;
}
