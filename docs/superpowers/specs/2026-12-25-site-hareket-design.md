# vulu İYS sitesi: hareket ve telefonda üst menü (kısa tasarım)

Tarih: 2026-12-25
Taslak: `docs/superpowers/taslaklar/web-sitesi/hareket-secenekleri.html` (B seçeneği)

## Ne ve neden

Proje sahibi sitenin daha modern ve canlı görünmesini, hareket eklenmesini istiyor. Bugün site durağan ve bölümler
birbirine benziyor. Taslaktaki üç yön arasından **B · Canlı ürün** seçildi: hareketin asıl işi, programın ne yaptığını
ziyaretçiye okumadan göstermek. Telefonda üst menü ilk ekranın üçte birini kapladığı için o da bu işe girdi.

## Hedefler

- **Kendi kendine çalışan program görseli** (ana sayfanın giriş bölümü): yaklaşık 10 saniyelik bir döngü.
  1. Listeye yeni bir kayıt düşer ("SK-00041 · Galaxy A54 · Mert Aydın", durumu "Yeni"); "Bugün açılan" 2'den 3'e çıkar.
  2. Telefonda "QR okut" düğmesinde tarama çizgisi gidip gelir.
  3. Bir işin durumu "Devam ediyor"dan "Tamamlandı"ya döner, rozet bir kez parlar.
  4. "WhatsApp mesajı hazır" bildirimi çıkar, birkaç saniye sonra kaybolur; döngü baştan başlar.
  Telefon görseli dar ekranda zaten gizli; orada döngü yalnızca pencerede (1, 3, 4) oynar.
- **Açılış:** giriş bölümündeki parçalar sırayla yumuşakça belirir; program penceresi ve telefon kayarak gelir;
  özet sayıları sayarak gelir. Arkada hafifçe nefes alan sıcak bir ışık.
- **Kaydırınca:** ana sayfadaki bölüm başlıkları ve kartlar ekrana girerken sırayla süzülerek gelir (bir kez).
- **Dokunuş:** kartlar üstüne gelince hafifçe kalkar; ana düğmede ışık süzülür, düğmeler hafifçe kalkar.
- **Telefonda üst menü (≤ 640 px):** tek satır: logo, WhatsApp düğmesi ve "☰" düğmesi. "☰" menüyü (bölüm
  bağlantıları ve "Demo talep et") açar ve kapatır; bir bağlantıya basınca menü kapanır. Klavye ve ekran okuyucuyla
  kullanılabilir (`aria-expanded`, `aria-controls`). Geniş ekranda menü bugünkü gibi.

## Kapsam dışı

- Demo, KVKK ve yönetim sayfaları (demo zaten etkileşimli; yönetim çalışanların aracı). Ortak düğme ve kart
  hareketleri bu sayfalarda da görünürse sorun değil.
- Renk, yazı tipi, metin ve bölüm düzeninde değişiklik.
- C seçeneğindeki süzülen lekeler, buzlu cam, eğilen görsel, kayan şerit.

## Olmaması gerekenler

- **Yavaşlayan site:** dış kütüphane, video ya da animasyon dosyası yok. Yalnızca `transform` ve `opacity` ile
  hareket; sürekli çalışan iş görünmüyorken durur (sekme arka plandaysa ya da görsel ekran dışındaysa döngü bekler).
- **Hareket rahatsızlığı:** "hareketi azalt" ayarı açıksa her şey son hâliyle sabit durur, döngü hiç başlamaz.
- **JavaScript kapalıysa görünmeyen içerik:** gizlenip sonra gösterilen her şey yalnızca JavaScript çalışınca
  gizlenir (`html` etiketine eklenen bir sınıfla); JavaScript yoksa sayfa bugünkü gibi görünür.
- **Uydurma iddia:** döngüde yalnızca programın gerçekten yaptığı işler görünür.
- **Karmaşık kod:** düz, okunur CSS ve JavaScript; projenin geri kalanı gibi.

## Yaklaşımlar

| Yol | Artısı | Eksisi |
|---|---|---|
| **Sitenin kendi CSS'i + küçük bir JS dosyası (seçilen)** | Paket yok, hafif, metinler HTML'de kalır | Döngü elle zamanlanır |
| Hazır animasyon kütüphanesi | Zamanlama kolay | Sitede hiç dış paket yok; bu kadar hareket için fazla ve ağır |
| Video / hazır animasyon dosyası | Görsel serbestlik | Yavaş açılır, yazılar değiştirilemez, keskin görünmez |

Proje sahibi sonuçtan söz etti, nasıl yapılacağını bize bıraktı; ilk yol, sitenin "derleme yok, paket yok, düz kod"
kuralına uyan tek yol olduğu için seçildi.

## Kurucuya kalanlar

- Dosya adları ve düzeni: hareket stilleri `site.css` içinde ayrı bir bölümde ya da ayrı bir dosyada;
  JavaScript `js/hareket.js` gibi ayrı bir dosyada, `index.html`'e eklenir.
- Süreler ve eğriler taslaktakine yakın: açılış ~0,7 sn, sıra arası ~90 ms.
- Döngünün saf (DOM'suz) kısımları Node testleriyle, menü ve görünürlük tarayıcı testleriyle sınanır; var olan
  testler bozulmaz.
- Bitince VDS'teki sayfalar güncellenir (`/srv/vulu-iys-site/site`), sunucu değişmez.
