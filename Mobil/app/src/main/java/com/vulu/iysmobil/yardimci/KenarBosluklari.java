package com.vulu.iysmobil.yardimci;

import android.app.Activity;
import android.view.View;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

// Android 15 ve sonrasında uygulama ekranın tamamına çizilir: üstteki saat/pil çubuğunun ve alttaki
// gezinme çubuğunun altına da. Bu sınıf ekranın içeriğine o çubuklar (ve açıksa klavye) kadar boşluk verir,
// böylece yazılar ve butonlar çubukların ya da klavyenin altında kalmaz.
public class KenarBosluklari {

    public static void uygula(Activity ekran) {
        View icerik = ekran.findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(icerik, (gorunum, kenarlar) -> {
            Insets cubuklar = kenarlar.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime());
            gorunum.setPadding(cubuklar.left, cubuklar.top, cubuklar.right, cubuklar.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
    }
}
