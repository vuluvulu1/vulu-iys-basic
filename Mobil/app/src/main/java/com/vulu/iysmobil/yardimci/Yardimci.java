package com.vulu.iysmobil.yardimci;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.Durumlar;
import com.vulu.iysmobil.model.ServisKaydi;

import java.io.File;
import java.io.FileOutputStream;
import java.text.NumberFormat;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import okhttp3.ResponseBody;

// Birkaç ekranda kullanılan küçük yardımcı metotlar.
public class Yardimci {

    public static final Locale TURKCE = Locale.forLanguageTag("tr-TR");

    // Kullanıcıya tamam butonlu bir mesaj gösterir.
    public static void uyar(Context context, String mesaj) {
        new MaterialAlertDialogBuilder(context)
                .setMessage(mesaj)
                .setPositiveButton("Tamam", null)
                .show();
    }

    // "1250.5" → "1.250,50 TL"
    public static String para(double tutar) {
        NumberFormat bicim = NumberFormat.getNumberInstance(TURKCE);
        bicim.setMinimumFractionDigits(2);
        bicim.setMaximumFractionDigits(2);
        return bicim.format(tutar) + " TL";
    }

    // API'den gelen "2026-12-17T11:30:00Z" gibi tarihi telefonun saatine göre "17.12.2026 14:30" yapar.
    public static String tarih(String apiTarihi) {
        if (apiTarihi == null || apiTarihi.isEmpty()) {
            return "";
        }
        try {
            String metin = apiTarihi;
            if (!metin.endsWith("Z") && !metin.contains("+")) {
                metin = metin + "Z"; // saat dilimi yazmıyorsa UTC'dir
            }
            Instant an = Instant.parse(metin);
            return DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm")
                    .withZone(ZoneId.systemDefault())
                    .format(an);
        } catch (Exception e) {
            return apiTarihi;
        }
    }

    public static boolean bosMu(String metin) {
        return metin == null || metin.trim().isEmpty();
    }

    // Listede ve detayda durumun rengi (masaüstündeki renklerle aynı).
    public static int durumRengi(Context context, String durum) {
        int renk = R.color.yazi;
        if (Durumlar.DEVAM_EDIYOR.equals(durum)) renk = R.color.mavi;
        if (Durumlar.TAMAMLANDI.equals(durum)) renk = R.color.yesil;
        if (Durumlar.IPTAL_EDILDI.equals(durum)) renk = R.color.kirmizi;
        if (Durumlar.TESLIM_EDILDI.equals(durum)) renk = R.color.soluk_yazi;
        return ContextCompat.getColor(context, renk);
    }

    // ---- Müşteriyle iletişim ----

    public static void musteriyiAra(Activity ekran, String telefon) {
        if (bosMu(telefon)) {
            uyar(ekran, "Müşterinin telefon numarası kayıtlı değil.");
            return;
        }
        // ACTION_DIAL numarayı yazar ama aramayı teknisyen başlatır; bu yüzden izin gerekmez.
        ekran.startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + telefon)));
    }

    // "0532 111 22 33" gibi bir numarayı WhatsApp'ın istediği "905321112233" biçimine çevirir.
    public static String whatsAppNumarasi(String telefon) {
        String rakamlar = telefon == null ? "" : telefon.replaceAll("[^0-9]", "");
        if (rakamlar.startsWith("90") && rakamlar.length() == 12) return rakamlar;
        if (rakamlar.startsWith("0") && rakamlar.length() == 11) return "9" + rakamlar;
        if (rakamlar.length() == 10) return "90" + rakamlar;
        return "";
    }

    // Kaydın durumuna uygun WhatsApp mesajı (masaüstündeki mesajlarla aynı).
    public static String musteriMesaji(ServisKaydi kayit) {
        String giris = "Merhaba " + kayit.musteriAdi + ", " + kayit.no + " numaralı kayıttaki "
                + kayit.cihaz + " cihazınız ";

        if (Durumlar.DEVAM_EDIYOR.equals(kayit.durum)) {
            return giris + "üzerinde çalışıyoruz. Hazır olduğunda size haber vereceğiz.";
        }
        if (Durumlar.TAMAMLANDI.equals(kayit.durum)) {
            return giris + "hazır. Toplam tutar: " + para(kayit.toplamTutar()) + ". Cihazınızı teslim alabilirsiniz.";
        }
        if (Durumlar.TESLIM_EDILDI.equals(kayit.durum)) {
            return giris + "teslim edilmiştir. Bizi tercih ettiğiniz için teşekkür ederiz.";
        }
        if (Durumlar.IPTAL_EDILDI.equals(kayit.durum)) {
            return giris + "için servis kaydı kapatılmıştır. Cihazınızı teslim alabilirsiniz.";
        }
        return giris + "servisimize alınmıştır. Durumu hakkında sizi bilgilendireceğiz.";
    }

    // ---- PDF formlar ----

    // API'den gelen PDF'i telefona kaydeder ve paylaşma penceresini açar (WhatsApp, e-posta, yazdır...).
    public static void pdfPaylas(Activity ekran, ResponseBody pdf, String dosyaAdi) {
        try {
            File klasor = new File(ekran.getCacheDir(), "formlar");
            klasor.mkdirs();
            File dosya = new File(klasor, dosyaAdi);
            FileOutputStream yazici = new FileOutputStream(dosya);
            yazici.write(pdf.bytes());
            yazici.close();

            Uri adres = FileProvider.getUriForFile(ekran, Fotograflar.DOSYA_SAGLAYICI, dosya);
            Intent paylas = new Intent(Intent.ACTION_SEND);
            paylas.setType("application/pdf");
            paylas.putExtra(Intent.EXTRA_STREAM, adres);
            paylas.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            ekran.startActivity(Intent.createChooser(paylas, "Formu gönder"));
        } catch (Exception e) {
            uyar(ekran, "Form kaydedilemedi: " + e.getMessage());
        }
    }

    // Pencereye konan yazı kutusunu kenarlardan biraz içeri alır (yoksa pencerenin kenarına yapışır).
    public static android.view.View kenarliKutu(Context context, android.widget.EditText kutu) {
        int bosluk = (int) (24 * context.getResources().getDisplayMetrics().density);
        android.widget.FrameLayout cerceve = new android.widget.FrameLayout(context);
        cerceve.setPadding(bosluk, 0, bosluk, 0);
        cerceve.addView(kutu);
        return cerceve;
    }
}
