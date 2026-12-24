using SiteApi;

var builder = WebApplication.CreateBuilder(args);

// Atlas bağlantı dizesi gibi gizli ayarlar git'e girmez. Bu bilgisayarda appsettings.Local.json dosyasından,
// Render'da ortam değişkenlerinden (Mongo__BaglantiDizesi gibi) okunur. Örnek: appsettings.Local.ornek.json
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true);

builder.Services.AddControllers();

// Tarayıcılar yalnızca vulu sitesinin adresinden gelen isteklere izin verir.
// Adresler virgülle ayrılır: Render'da Site__Adres ortam değişkeni.
string[] siteAdresleri = (builder.Configuration["Site:Adres"] ?? "")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
builder.Services.AddCors(secenekler => secenekler.AddDefaultPolicy(kural => kural
    .WithOrigins(siteAdresleri)
    .WithHeaders("Content-Type", "Authorization")
    .WithMethods("GET", "POST", "PUT", "DELETE")));

var app = builder.Build();

// Veritabanına bağlan ve hiç çalışan yoksa ilk hesabı oluştur.
await Veritabani.Baslat(builder.Configuration);

app.UseCors();
app.MapControllers();
app.Run();
