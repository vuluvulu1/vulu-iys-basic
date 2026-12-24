package com.vulu.iysmobil.yardimci;

import android.Manifest;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;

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
// Küçültme arka planda yapılır (ekran donmasın); o sırada kutuda dönen bir gösterge görünür.
// Küçük resme uzun basılırsa fotoğraf listeden çıkarılır.
// Yeni kayıt ve rapor ekranlarında kullanılır; ekranın onCreate'inde oluşturulmalıdır.
public class FotografCekici {

    private final AppCompatActivity ekran;
    private final LinearLayout kutu;
    private final List<File> dosyalar = new ArrayList<>();
    private File cekilenDosya;
    private int hazirlanan = 0; // arka planda küçültülmekte olan fotoğraf sayısı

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
            File dosya = cekilenDosya;
            cekilenDosya = null;
            if (!cekildi || dosya == null) {
                if (dosya != null) dosya.delete();
                return;
            }
            fotografiHazirla(dosya);
        });
    }

    // 12 MP'lik bir fotoğrafı küçültmek yavaş telefonda bir saniyeyi bulabilir; bu yüzden arka planda yapılır.
    private void fotografiHazirla(File dosya) {
        hazirlanan++;
        FrameLayout gosterge = hazirlaniyorKutusu();
        kutu.addView(gosterge);

        ArkaPlan.calistir(() -> {
            boolean oldu = Fotograflar.kucult(dosya);
            ArkaPlan.anaEkranda(() -> {
                hazirlanan--;
                if (ekran.isFinishing() || ekran.isDestroyed()) {
                    dosya.delete();
                    return;
                }
                kutu.removeView(gosterge);
                if (oldu) {
                    dosyalar.add(dosya);
                    kucukResimEkle(dosya);
                } else {
                    dosya.delete();
                    Yardimci.uyar(ekran, "Fotoğraf işlenemedi, tekrar çekin.");
                }
            });
        });
    }

    // Fotoğraf hazırlanırken küçük resmin yerinde duran dönen gösterge.
    private FrameLayout hazirlaniyorKutusu() {
        int boyut = (int) (88 * ekran.getResources().getDisplayMetrics().density);
        FrameLayout cerceve = new FrameLayout(ekran);
        LinearLayout.LayoutParams yerlesim = new LinearLayout.LayoutParams(boyut, boyut);
        yerlesim.setMarginEnd(boyut / 10);
        cerceve.setLayoutParams(yerlesim);

        ProgressBar donen = new ProgressBar(ekran);
        cerceve.addView(donen, new FrameLayout.LayoutParams(boyut / 2, boyut / 2, Gravity.CENTER));
        return cerceve;
    }

    // Kaydet'e basılmadan önce bakılır: hazırlanan fotoğraf varsa henüz gönderilmemelidir.
    public boolean hazirlaniyorMu() {
        return hazirlanan > 0;
    }

    public void fotografCek() {
        if (dosyalar.size() + hazirlanan >= 10) {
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
