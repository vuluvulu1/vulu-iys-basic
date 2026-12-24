# vulu web sitesinin API'sinin (SiteApi) Render'da çalışan imajı.
# Derleme bağlamı depo köküdür: docker build -f SiteApi/Dockerfile .  (kök .dockerignore geçerli)
# İmaja yalnızca SiteApi girer; işletme API'si, masaüstü programı ve paketleyici girmez.

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS derleme
WORKDIR /kaynak

COPY SiteApi/SiteApi.csproj SiteApi/
RUN dotnet restore SiteApi/SiteApi.csproj

COPY SiteApi/ SiteApi/
RUN dotnet publish SiteApi/SiteApi.csproj -c Release -o /uygulama --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /uygulama
COPY --from=derleme /uygulama .
USER $APP_UID

# Render isteği kendi vekil sunucusu üzerinden iletir. Bu ayar ziyaretçinin gerçek IP'sini
# X-Forwarded-For'dan okutur; talep formundaki IP başına sınır buna dayanır.
ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true

# Render, dinlenecek portu PORT değişkeniyle verir.
CMD ["sh", "-c", "ASPNETCORE_HTTP_PORTS=${PORT:-8080} exec dotnet SiteApi.dll"]
