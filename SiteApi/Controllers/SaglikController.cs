using Microsoft.AspNetCore.Mvc;

namespace SiteApi.Controllers;

// Site açılınca uyuyan sunucuyu uyandırmak için çağrılır.
[ApiController]
[Route("api/saglik")]
public class SaglikController : ControllerBase
{
    [HttpGet]
    public string Get() => "hazır";
}
