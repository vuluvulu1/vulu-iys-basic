package com.vulu.iysmobil.yardimci;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.net.Uri;

import androidx.core.content.FileProvider;
import androidx.exifinterface.media.ExifInterface;

import com.bumptech.glide.load.model.GlideUrl;
import com.bumptech.glide.load.model.LazyHeaders;

import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.List;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;

// Fotoğraf dosyalarıyla ilgili işler.
// Fotoğraflar uygulamanın kendi önbellek klasörüne çekilir; telefonun galerisine düşmez.
// Sisteme yüklendikten sonra telefondan silinir, böylece müşteri verisi teknisyenin telefonunda kalmaz.
public class Fotograflar {

    // AndroidManifest.xml'deki FileProvider'ın adı.
    public static final String DOSYA_SAGLAYICI = "com.vulu.iysmobil.dosyalar";

    private static final int EN_BUYUK_KENAR = 1600; // piksel

    public static File yeniDosya(Context context) {
        File klasor = new File(context.getCacheDir(), "fotograflar");
        klasor.mkdirs();
        return new File(klasor, "foto_" + System.currentTimeMillis() + ".jpg");
    }

    // Kamera uygulamasının fotoğrafı yazabilmesi için dosyanın paylaşılabilir adresi.
    public static Uri adres(Context context, File dosya) {
        return FileProvider.getUriForFile(context, DOSYA_SAGLAYICI, dosya);
    }

    // Kameranın çektiği büyük fotoğrafı (birkaç MB) küçültür, yan çekildiyse düzeltir
    // ve yaklaşık 300 KB'lık bir JPEG olarak aynı dosyaya yazar.
    public static boolean kucult(File dosya) {
        try {
            // 1) Önce yalnızca boyutları oku.
            BitmapFactory.Options secenekler = new BitmapFactory.Options();
            secenekler.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(dosya.getAbsolutePath(), secenekler);
            if (secenekler.outWidth <= 0) {
                return false;
            }

            // 2) Kabaca küçülterek oku (2'nin katları).
            int oran = 1;
            while (Math.max(secenekler.outWidth, secenekler.outHeight) / (oran * 2) >= EN_BUYUK_KENAR) {
                oran = oran * 2;
            }
            secenekler = new BitmapFactory.Options();
            secenekler.inSampleSize = oran;
            Bitmap resim = BitmapFactory.decodeFile(dosya.getAbsolutePath(), secenekler);

            // 3) Tam boyuta getir ve telefonun tutuluş yönüne göre döndür.
            float olcek = Math.min(1f, (float) EN_BUYUK_KENAR / Math.max(resim.getWidth(), resim.getHeight()));
            Matrix matris = new Matrix();
            matris.postScale(olcek, olcek);
            matris.postRotate(donmeAcisi(dosya));
            Bitmap sonuc = Bitmap.createBitmap(resim, 0, 0, resim.getWidth(), resim.getHeight(), matris, true);

            // 4) Sıkıştırıp aynı dosyanın üstüne yaz.
            FileOutputStream yazici = new FileOutputStream(dosya);
            sonuc.compress(Bitmap.CompressFormat.JPEG, 80, yazici);
            yazici.close();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private static int donmeAcisi(File dosya) {
        try {
            ExifInterface exif = new ExifInterface(dosya.getAbsolutePath());
            int yon = exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
            if (yon == ExifInterface.ORIENTATION_ROTATE_90) return 90;
            if (yon == ExifInterface.ORIENTATION_ROTATE_180) return 180;
            if (yon == ExifInterface.ORIENTATION_ROTATE_270) return 270;
        } catch (Exception e) {
            // Yön bilgisi okunamazsa fotoğraf olduğu gibi kalır.
        }
        return 0;
    }

    // ---- API'ye göndermek için ----

    // Metni çok parçalı isteğin bir alanı yapar. Boş metin gönderilmez (null döner).
    public static RequestBody metin(String deger) {
        if (deger == null || deger.trim().isEmpty()) {
            return null;
        }
        return RequestBody.create(MediaType.parse("text/plain; charset=utf-8"), deger.trim());
    }

    // Dosyaları API'nin beklediği "fotograflar" alanı olarak hazırlar.
    public static List<MultipartBody.Part> parcalar(List<File> dosyalar, String icerikTuru) {
        List<MultipartBody.Part> parcalar = new ArrayList<>();
        for (File dosya : dosyalar) {
            RequestBody icerik = RequestBody.create(MediaType.parse(icerikTuru), dosya);
            parcalar.add(MultipartBody.Part.createFormData("fotograflar", dosya.getName(), icerik));
        }
        return parcalar;
    }

    public static void sil(List<File> dosyalar) {
        for (File dosya : dosyalar) {
            dosya.delete();
        }
    }

    // ---- API'deki fotoğrafı göstermek için ----

    // Glide'ın fotoğrafı indirirken token'ı da göndermesi için adres + başlık.
    public static GlideUrl apiAdresi(String fotografId) {
        return new GlideUrl(Oturum.sunucuAdresi() + "api/fotograflar/" + fotografId,
                new LazyHeaders.Builder()
                        .addHeader("Authorization", "Bearer " + Oturum.token())
                        .build());
    }
}
