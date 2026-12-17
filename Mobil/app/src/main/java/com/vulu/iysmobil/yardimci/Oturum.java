package com.vulu.iysmobil.yardimci;

import android.content.Context;
import android.content.SharedPreferences;

import com.vulu.iysmobil.model.GirisCevabi;

// Giriş yapan kişinin bilgilerini telefonda saklar (SharedPreferences).
// Uygulama kapatılıp açılsa da oturum devam eder; 30 dakika kullanılmazsa kapanır.
public class Oturum {

    // Uygulama varsayılan olarak işletmenin Render'daki API'sine bağlanır.
    // (Emülatörde bilgisayardaki API için http://10.0.2.2:5050/ kullanılır; 10.0.2.2 bilgisayarın kendisidir.)
    public static final String VARSAYILAN_ADRES = "https://vulu-iys-basic.onrender.com/";

    private static final long ZAMAN_ASIMI = 30 * 60 * 1000; // 30 dakika (milisaniye)

    private static SharedPreferences ayarlar;

    // Uygulama açılırken bir kere çağrılır (bkz. VuluUygulamasi).
    public static void baslat(Context context) {
        ayarlar = context.getSharedPreferences("oturum", Context.MODE_PRIVATE);
    }

    public static void girisYapildi(GirisCevabi cevap) {
        ayarlar.edit()
                .putString("token", cevap.token)
                .putString("kullaniciId", cevap.kullanici.id)
                .putString("adSoyad", cevap.kullanici.adSoyad)
                .putLong("sonKullanim", System.currentTimeMillis())
                .apply();
    }

    public static void kapat() {
        ayarlar.edit()
                .remove("token")
                .remove("kullaniciId")
                .remove("adSoyad")
                .apply();
    }

    public static boolean girisliMi() {
        return !token().isEmpty();
    }

    public static boolean suresiDolduMu() {
        long gecenSure = System.currentTimeMillis() - ayarlar.getLong("sonKullanim", 0);
        return gecenSure > ZAMAN_ASIMI;
    }

    // Her ekran açıldığında çağrılır; zaman aşımı sayacını sıfırlar.
    public static void dokun() {
        ayarlar.edit().putLong("sonKullanim", System.currentTimeMillis()).apply();
    }

    public static String token() {
        return ayarlar.getString("token", "");
    }

    public static String kullaniciId() {
        return ayarlar.getString("kullaniciId", "");
    }

    public static String adSoyad() {
        return ayarlar.getString("adSoyad", "");
    }

    public static String sunucuAdresi() {
        return ayarlar.getString("sunucuAdresi", VARSAYILAN_ADRES);
    }

    public static void sunucuAdresiniKaydet(String adres) {
        adres = adres.trim();
        if (!adres.endsWith("/")) {
            adres = adres + "/";
        }
        ayarlar.edit().putString("sunucuAdresi", adres).apply();
    }
}
