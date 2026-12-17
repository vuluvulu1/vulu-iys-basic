package com.vulu.iysmobil;

import android.app.Application;

import com.vulu.iysmobil.yardimci.Oturum;

// Uygulama açılırken ilk çalışan sınıf (AndroidManifest.xml'de android:name ile belirtilir).
public class VuluUygulamasi extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        Oturum.baslat(this);
    }
}
