using SiteApi;

var builder = WebApplication.CreateBuilder(args);

// Atlas bağlantı dizesi gibi gizli ayarlar git'e girmez. Bu bilgisayarda appsettings.Local.json dosyasından,
// Render'da ortam değişkenlerinden (Mongo__BaglantiDizesi gibi) okunur. Örnek: appsettings.Local.ornek.json
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true);

builder.Services.AddControllers();

var app = builder.Build();

// Veritabanına bağlan ve hiç çalışan yoksa ilk hesabı oluştur.
await Veritabani.Baslat(builder.Configuration);

app.MapControllers();
app.Run();
