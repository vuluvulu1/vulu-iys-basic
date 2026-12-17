package com.vulu.iysmobil.yardimci;

import android.app.Activity;
import android.content.Intent;
import android.widget.Toast;

import com.vulu.iysmobil.ekran.GirisActivity;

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
                mesaj = cevap.errorBody().string();
            }
        } catch (Exception e) {
            mesaj = "";
        }
        if (mesaj.isEmpty() || mesaj.startsWith("{")) {
            mesaj = "İşlem yapılamadı (" + cevap.code() + ").";
        }
        Yardimci.uyar(ekran, mesaj);
        basarisiz();
    }

    @Override
    public void onFailure(Call<T> istek, Throwable hata) {
        if (ekran.isFinishing() || ekran.isDestroyed()) {
            return;
        }
        Yardimci.uyar(ekran, "Sunucuya bağlanılamadı. İnternet bağlantısını kontrol edin.\n(" + Oturum.sunucuAdresi() + ")");
        basarisiz();
    }
}
