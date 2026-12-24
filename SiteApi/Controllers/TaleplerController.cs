using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;

namespace SiteApi.Controllers;

// Sitedeki formdan gelen demo talepleri. Göndermek herkese açık; görmek ve değiştirmek giriş ister.
[ApiController]
[Route("api/talepler")]
public class TaleplerController : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Gonder(TalepIstegi istek)
    {
        // Görünmez tuzak alanı doldurulmuşsa gönderen bir bottur: kaydetmeden "tamam" denir.
        if (TalepDogrulama.TuzakDoluMu(istek)) return Ok(new { });

        string? hata = TalepDogrulama.Hata(istek);
        if (hata != null) return BadRequest(hata);

        string ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "";
        if (!IpSiniri.IzinVer(ip, DateTime.UtcNow))
        {
            return StatusCode(429, "Kısa sürede çok fazla talep gönderildi. Bir süre sonra tekrar deneyin ya da WhatsApp'tan yazın.");
        }

        Talep talep = TalepDogrulama.TalebeCevir(istek, DateTime.UtcNow);
        await Veritabani.Talepler.InsertOneAsync(talep);
        return Ok(new { id = talep.Id });
    }

    [HttpGet]
    public async Task<IActionResult> Listele()
    {
        var ben = await Oturumlar.CalisaniBul(Request);
        if (ben == null) return Unauthorized();

        var liste = await Veritabani.Talepler.Find(_ => true).SortByDescending(t => t.Tarih).ToListAsync();
        return Ok(liste);
    }

    [HttpPut("{id}/durum")]
    public async Task<IActionResult> DurumDegistir(string id, DurumIstegi istek)
    {
        var ben = await Oturumlar.CalisaniBul(Request);
        if (ben == null) return Unauthorized();

        if (!TalepDurumlari.GecerliMi(istek.Durum)) return BadRequest("Geçersiz durum.");

        Talep? talep = await Bul(id);
        if (talep == null) return NotFound("Talep bulunamadı.");
        if (talep.Durum == istek.Durum) return Ok(talep);

        var satir = new TalepGecmisSatiri
        {
            Tarih = DateTime.UtcNow,
            KullaniciAdi = ben.KullaniciAdi,
            Aciklama = "Durum: " + talep.Durum + " → " + istek.Durum,
        };
        await Veritabani.Talepler.UpdateOneAsync(
            t => t.Id == id,
            Builders<Talep>.Update.Set(t => t.Durum, istek.Durum).Push(t => t.Gecmis, satir));
        return Ok(await Bul(id));
    }

    [HttpPost("{id}/notlar")]
    public async Task<IActionResult> NotEkle(string id, NotIstegi istek)
    {
        var ben = await Oturumlar.CalisaniBul(Request);
        if (ben == null) return Unauthorized();

        string metin = (istek.Metin ?? "").Trim();
        if (metin == "") return BadRequest("Not boş olamaz.");
        if (metin.Length > 1000) return BadRequest("Not en fazla 1000 karakter olabilir.");

        Talep? talep = await Bul(id);
        if (talep == null) return NotFound("Talep bulunamadı.");

        var satir = new TalepGecmisSatiri { Tarih = DateTime.UtcNow, KullaniciAdi = ben.KullaniciAdi, Aciklama = "Not: " + metin };
        await Veritabani.Talepler.UpdateOneAsync(t => t.Id == id, Builders<Talep>.Update.Push(t => t.Gecmis, satir));
        return Ok(await Bul(id));
    }

    // Kişi KVKK kapsamında silinmesini isterse talep ve geçmişi kalıcı olarak silinir.
    [HttpDelete("{id}")]
    public async Task<IActionResult> Sil(string id)
    {
        var ben = await Oturumlar.CalisaniBul(Request);
        if (ben == null) return Unauthorized();

        if (!MongoDB.Bson.ObjectId.TryParse(id, out _)) return NotFound("Talep bulunamadı.");
        var sonuc = await Veritabani.Talepler.DeleteOneAsync(t => t.Id == id);
        if (sonuc.DeletedCount == 0) return NotFound("Talep bulunamadı.");
        return Ok();
    }

    // Geçersiz biçimdeki bir id de "bulunamadı" sayılır.
    private static async Task<Talep?> Bul(string id)
    {
        if (!MongoDB.Bson.ObjectId.TryParse(id, out _)) return null;
        return await Veritabani.Talepler.Find(t => t.Id == id).FirstOrDefaultAsync();
    }
}
