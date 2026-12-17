using Microsoft.AspNetCore.Mvc;
using Modeller;
using MongoDB.Driver;

namespace Api.Controllers;

// Rapor fotoğraflarını ve teslim imzalarını resim olarak gönderir.
// Fotoğraflar müşteri cihazlarına ait olduğu için yalnızca giriş yapmış personel görebilir.
[ApiController]
[Route("api/fotograflar")]
public class FotograflarController : ControllerBase
{
    [HttpGet("{id}")]
    public async Task<IActionResult> Getir(string id)
    {
        var ben = await Oturumlar.KullaniciyiBul(Request);
        if (ben == null) return Unauthorized();

        var fotograf = await Veritabani.Fotograflar.Find(f => f.Id == id).FirstOrDefaultAsync();
        if (fotograf == null) return NotFound("Fotoğraf bulunamadı.");

        return File(fotograf.Veri, fotograf.IcerikTuru);
    }
}
