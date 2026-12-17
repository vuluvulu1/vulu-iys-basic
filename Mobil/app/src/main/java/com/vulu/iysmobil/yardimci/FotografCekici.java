package com.vulu.iysmobil.yardimci;

import android.Manifest;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.widget.ImageView;
import android.widget.LinearLayout;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import com.bumptech.glide.Glide;

import java.io.File;
import java.util.ArrayList;
import java.util.List;

// "Fotoğraf çek" butonunun arkasındaki iş: kamera iznini ister, telefonun kamerasını açar,
// çekilen fotoğrafı küçültür ve ekrandaki kutuya küçük resim olarak ekler.
// Küçük resme uzun basılırsa fotoğraf listeden çıkarılır.
// Yeni kayıt ve rapor ekranlarında kullanılır; ekranın onCreate'inde oluşturulmalıdır.
public class FotografCekici {

    private final AppCompatActivity ekran;
    private final LinearLayout kutu;
    private final List<File> dosyalar = new ArrayList<>();
    private File cekilenDosya;

    private final ActivityResultLauncher<String> izinIste;
    private final ActivityResultLauncher<Uri> kamera;

    public FotografCekici(AppCompatActivity ekran, LinearLayout kutu) {
        this.ekran = ekran;
        this.kutu = kutu;

        izinIste = ekran.registerForActivityResult(new ActivityResultContracts.RequestPermission(), izinVerildi -> {
            if (izinVerildi) {
                kamerayiAc();
            } else {
                Yardimci.uyar(ekran, "Fotoğraf çekmek için kamera izni gerekiyor.");
            }
        });

        kamera = ekran.registerForActivityResult(new ActivityResultContracts.TakePicture(), cekildi -> {
            if (cekildi && Fotograflar.kucult(cekilenDosya)) {
                dosyalar.add(cekilenDosya);
                kucukResimEkle(cekilenDosya);
            } else if (cekilenDosya != null) {
                cekilenDosya.delete();
            }
            cekilenDosya = null;
        });
    }

    public void fotografCek() {
        if (dosyalar.size() >= 10) {
            Yardimci.uyar(ekran, "Bir seferde en fazla 10 fotoğraf eklenebilir.");
            return;
        }
        if (ContextCompat.checkSelfPermission(ekran, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            kamerayiAc();
        } else {
            izinIste.launch(Manifest.permission.CAMERA);
        }
    }

    private void kamerayiAc() {
        cekilenDosya = Fotograflar.yeniDosya(ekran);
        kamera.launch(Fotograflar.adres(ekran, cekilenDosya));
    }

    private void kucukResimEkle(File dosya) {
        int boyut = (int) (88 * ekran.getResources().getDisplayMetrics().density);
        ImageView resim = new ImageView(ekran);
        LinearLayout.LayoutParams yerlesim = new LinearLayout.LayoutParams(boyut, boyut);
        yerlesim.setMarginEnd(boyut / 10);
        resim.setLayoutParams(yerlesim);
        resim.setScaleType(ImageView.ScaleType.CENTER_CROP);
        Glide.with(ekran).load(dosya).into(resim);

        resim.setOnLongClickListener(v -> {
            new MaterialAlertDialogBuilder(ekran)
                    .setMessage("Bu fotoğraf çıkarılsın mı?")
                    .setPositiveButton("Çıkar", (d, w) -> {
                        dosyalar.remove(dosya);
                        dosya.delete();
                        kutu.removeView(resim);
                    })
                    .setNegativeButton("Vazgeç", null)
                    .show();
            return true;
        });
        kutu.addView(resim);
    }

    public List<File> dosyalar() {
        return dosyalar;
    }

    // Fotoğraflar sisteme yüklendikten sonra ya da ekrandan çıkılırken telefondan silinir.
    public void temizle() {
        Fotograflar.sil(dosyalar);
        dosyalar.clear();
        kutu.removeAllViews();
    }
}
