using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;

namespace SiteApi.Controllers;

[ApiController]
[Route("api/kimlik")]
public class KimlikController : ControllerBase
{
    [HttpPost("giris")]
    public async Task<IActionResult> Giris(GirisIstegi istek)
    {
        string kullaniciAdi = CalisanDogrulama.KullaniciAdiniDuzenle(istek.KullaniciAdi);

        // Üst üste çok yanlış şifre girilen kullanıcı adı bir süre kilitlenir (bkz. GirisKilidi).
        int kalanDakika = GirisKilidi.KalanDakika(kullaniciAdi);
        if (kalanDakika > 0)
        {
            return BadRequest("Çok fazla yanlış deneme yapıldı. " + kalanDakika + " dakika sonra tekrar deneyin.");
        }

        var calisan = await Veritabani.Calisanlar.Find(c => c.KullaniciAdi == kullaniciAdi).FirstOrDefaultAsync();

        // Kullanıcı adı mı şifre mi yanlış, bilerek söylemiyoruz.
        if (calisan == null || !BCrypt.Net.BCrypt.Verify(istek.Sifre, calisan.SifreHash))
        {
            GirisKilidi.YanlisGirildi(kullaniciAdi);
            return BadRequest("Kullanıcı adı ya da şifre yanlış.");
        }
        if (!calisan.AktifMi)
        {
            return BadRequest("Bu hesap pasif durumda.");
        }

        GirisKilidi.DogruGirildi(kullaniciAdi);

        return Ok(new GirisCevabi { Token = Oturumlar.Ac(calisan.Id), Calisan = calisan });
    }

    [HttpPost("cikis")]
    public IActionResult Cikis()
    {
        Oturumlar.Kapat(Request);
        return Ok();
    }

    [HttpPost("sifre-degistir")]
    public async Task<IActionResult> SifreDegistir(SifreDegistirIstegi istek)
    {
        var ben = await Oturumlar.CalisaniBul(Request);
        if (ben == null) return Unauthorized();

        if (!BCrypt.Net.BCrypt.Verify(istek.EskiSifre, ben.SifreHash))
        {
            return BadRequest("Eski şifre yanlış.");
        }
        if (istek.YeniSifre.Length < 8)
        {
            return BadRequest("Yeni şifre en az 8 karakter olmalı.");
        }

        string yeniHash = BCrypt.Net.BCrypt.HashPassword(istek.YeniSifre);
        await Veritabani.Calisanlar.UpdateOneAsync(
            c => c.Id == ben.Id,
            Builders<Calisan>.Update.Set(c => c.SifreHash, yeniHash));
        return Ok();
    }
}
