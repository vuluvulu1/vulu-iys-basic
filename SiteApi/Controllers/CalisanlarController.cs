using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;

namespace SiteApi.Controllers;

// vulu çalışanları. Tek tür hesap vardır: giriş yapan her çalışan başka çalışan ekleyebilir ya da pasif yapabilir.
[ApiController]
[Route("api/calisanlar")]
public class CalisanlarController : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listele()
    {
        var ben = await Oturumlar.CalisaniBul(Request);
        if (ben == null) return Unauthorized();

        var liste = await Veritabani.Calisanlar.Find(_ => true).SortBy(c => c.KullaniciAdi).ToListAsync();
        return Ok(liste);
    }

    [HttpPost]
    public async Task<IActionResult> Ekle(CalisanIstegi istek)
    {
        var ben = await Oturumlar.CalisaniBul(Request);
        if (ben == null) return Unauthorized();

        string? hata = CalisanDogrulama.Hata(istek);
        if (hata != null) return BadRequest(hata);

        var calisan = new Calisan
        {
            Id = Veritabani.YeniId(),
            KullaniciAdi = CalisanDogrulama.KullaniciAdiniDuzenle(istek.KullaniciAdi),
            AdSoyad = istek.AdSoyad.Trim(),
            SifreHash = BCrypt.Net.BCrypt.HashPassword(istek.Sifre),
        };

        try
        {
            await Veritabani.Calisanlar.InsertOneAsync(calisan);
        }
        catch (MongoWriteException e) when (e.WriteError.Category == ServerErrorCategory.DuplicateKey)
        {
            return BadRequest("Bu kullanıcı adı zaten var.");
        }
        return Ok(calisan);
    }

    [HttpPut("{id}/aktif")]
    public async Task<IActionResult> AktifligiDegistir(string id, AktiflikIstegi istek)
    {
        var ben = await Oturumlar.CalisaniBul(Request);
        if (ben == null) return Unauthorized();

        if (id == ben.Id && !istek.AktifMi)
        {
            return BadRequest("Kendi hesabınızı pasif yapamazsınız.");
        }

        var sonuc = await Veritabani.Calisanlar.UpdateOneAsync(
            c => c.Id == id,
            Builders<Calisan>.Update.Set(c => c.AktifMi, istek.AktifMi));
        if (sonuc.MatchedCount == 0) return NotFound("Çalışan bulunamadı.");
        return Ok();
    }
}
