package com.vulu.iysmobil.yardimci;

import android.app.Activity;
import android.content.Intent;
import android.widget.Toast;

import com.vulu.iysmobil.ekran.GirisActivity;

import com.google.gson.JsonParseException;

import java.io.IOException;
import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;

import javax.net.ssl.SSLException;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// API'den gelen cevabı karşılar. Her ekranda aynı hata kontrolünü tekrar yazmamak için:
//  - başarılıysa basarili(...) çağrılır,
//  - oturum kapanmışsa (401) giriş ekranına dönülür,
//  - API bir hata mesajı gönderdiyse (örn. "Stokta yeterli ekran yok.") ekranda gösterilir.
// Kullanımı:  Api.servis().kayit(id).enqueue(new Cevap<ServisKaydi>(this) { ... });
public abstract class Cevap<T> implements Callback<T> {

    private final Activity ekran;

    public Cevap(Activity ekran) {
        this.ekran = ekran;
    }

    public abstract void basarili(T sonuc);

    // İstek başarısız olursa çağrılır; örneğin kilitlenen butonu tekrar açmak için ezilebilir.
    public void basarisiz() {
    }

    @Override
    public void onResponse(Call<T> istek, Response<T> cevap) {
        if (ekran.isFinishing() || ekran.isDestroyed()) {
            return;
        }

        if (cevap.code() == 401) {
            Oturum.kapat();
            Toast.makeText(ekran, "Oturumunuz kapandı, tekrar giriş yapın.", Toast.LENGTH_LONG).show();
            Intent giris = new Intent(ekran, GirisActivity.class);
            giris.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            ekran.startActivity(giris);
            return;
        }

        if (cevap.isSuccessful()) {
            basarili(cevap.body());
            return;
        }

        // API hata mesajını düz metin olarak gönderir.
        String mesaj = "";
        try {
            if (cevap.errorBody() != null) {
                mesaj = cevap.errorBody().string().trim();
            }
        } catch (Exception e) {
            mesaj = "";
        }
        // JSON ya da HTML (örneğin Render'ın "uyanıyor" sayfası) kullanıcıya gösterilmez; yerine durum koduna göre mesaj yazılır.
        if (mesaj.isEmpty() || mesaj.startsWith("{") || mesaj.startsWith("<") || mesaj.length() > 300) {
            mesaj = durumMesaji(cevap.code());
        }
        Yardimci.uyar(ekran, mesaj);
        basarisiz();
    }

    @Override
    public void onFailure(Call<T> istek, Throwable hata) {
        if (ekran.isFinishing() || ekran.isDestroyed()) {
            return;
        }
        Yardimci.uyar(ekran, baglantiMesaji(hata));
        basarisiz();
    }

    // API kendi mesajını göndermediyse durum koduna göre anlaşılır bir açıklama.
    static String durumMesaji(int kod) {
        switch (kod) {
            case 403:
                return "Bu işlem için yetkiniz yok.";
            case 404:
                return "Aranan kayıt bulunamadı. Silinmiş olabilir.";
            case 413:
                return "Gönderilen dosya çok büyük.";
            case 502:
            case 503:
            case 504:
                // Render'ın ücretsiz planında sunucu uykudan uyanırken bu kodlar dönebilir.
                return "Sunucu şu an hazır değil (uykudan uyanıyor olabilir). Bir dakika sonra tekrar deneyin.";
            default:
                if (kod >= 500) {
                    return "Sunucuda bir hata oluştu (" + kod + "). Tekrar deneyin; düzelmezse yöneticiye haber verin.";
                }
                return "İşlem yapılamadı (" + kod + ").";
        }
    }

    // Sunucuya hiç ulaşılamadığında ya da cevap okunamadığında hatanın türüne göre mesaj.
    static String baglantiMesaji(Throwable hata) {
        if (hata instanceof SocketTimeoutException) {
            return "Sunucu zamanında cevap vermedi. Sunucu uykudan uyanıyor olabilir; biraz sonra tekrar deneyin.";
        }
        if (hata instanceof UnknownHostException) {
            return "İnternet bağlantısı yok ya da sunucu adresi yanlış.\n(" + Oturum.sunucuAdresi() + ")";
        }
        if (hata instanceof ConnectException) {
            return "Sunucuya bağlanılamadı. Sunucu kapalı olabilir.\n(" + Oturum.sunucuAdresi() + ")";
        }
        if (hata instanceof SSLException) {
            return "Güvenli bağlantı kurulamadı. Telefonun tarih ve saatini kontrol edin.";
        }
        if (hata instanceof JsonParseException || hata instanceof IllegalStateException) {
            return "Sunucudan beklenmeyen bir cevap geldi. Sunucu adresi doğru mu?\n(" + Oturum.sunucuAdresi() + ")";
        }
        if (hata instanceof IOException) {
            return "Bağlantı koptu. İnternet bağlantısını kontrol edip tekrar deneyin.";
        }
        return "Beklenmeyen bir hata oluştu: " + hata.getMessage();
    }
}
