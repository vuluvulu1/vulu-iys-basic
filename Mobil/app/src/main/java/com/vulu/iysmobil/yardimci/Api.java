package com.vulu.iysmobil.yardimci;

import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

// Retrofit'i bir kere kurar ve bütün ekranlar aynı nesneyi kullanır: Api.servis().kayitlar(...)
// Her isteğe giriş yapan kişinin token'ı otomatik eklenir.
public class Api {

    private static ApiServisi servis;
    private static String kurulanAdres = "";

    public static ApiServisi servis() {
        String adres = Oturum.sunucuAdresi();

        // Sunucu adresi giriş ekranında değiştirilirse Retrofit yeniden kurulur.
        if (servis == null || !adres.equals(kurulanAdres)) {
            OkHttpClient istemci = new OkHttpClient.Builder()
                    .addInterceptor(zincir -> {
                        Request.Builder istek = zincir.request().newBuilder();
                        if (Oturum.girisliMi()) {
                            istek.header("Authorization", "Bearer " + Oturum.token());
                        }
                        return zincir.proceed(istek.build());
                    })
                    // Fotoğraf yüklerken yavaş internette zaman tanınsın.
                    .connectTimeout(20, TimeUnit.SECONDS)
                    .writeTimeout(90, TimeUnit.SECONDS)
                    .readTimeout(90, TimeUnit.SECONDS)
                    .build();

            Retrofit retrofit = new Retrofit.Builder()
                    .baseUrl(adres)
                    .client(istemci)
                    .addConverterFactory(GsonConverterFactory.create())
                    .build();

            servis = retrofit.create(ApiServisi.class);
            kurulanAdres = adres;
        }
        return servis;
    }
}
