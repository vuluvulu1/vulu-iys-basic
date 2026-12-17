package com.vulu.iysmobil.ekran;

import android.content.Intent;

import androidx.appcompat.app.AppCompatActivity;

import com.vulu.iysmobil.R;
import com.vulu.iysmobil.yardimci.KenarBosluklari;
import com.vulu.iysmobil.yardimci.Oturum;

// Giriş ekranı dışındaki bütün ekranlar bundan türer.
// Ekran her açıldığında oturumu kontrol eder: giriş yoksa ya da 30 dakika kullanılmadıysa giriş ekranına döner.
public class TemelActivity extends AppCompatActivity {

    @Override
    protected void onResume() {
        super.onResume();
        if (!Oturum.girisliMi() || Oturum.suresiDolduMu()) {
            Oturum.kapat();
            Intent giris = new Intent(this, GirisActivity.class);
            giris.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(giris);
            finish();
            return;
        }
        Oturum.dokun();
    }

    // Üst çubuktaki geri okuna basılınca ekranı kapat.
    @Override
    public boolean onSupportNavigateUp() {
        finish();
        return true;
    }

    // Alt ekranlarda ekranın üstündeki çubuğu (layout/ust_cubuk.xml) başlık çubuğu yapar ve geri oku gösterir.
    protected void geriOkunuGoster(String baslik) {
        setSupportActionBar(findViewById(R.id.ustCubuk));
        if (getSupportActionBar() != null) {
            getSupportActionBar().setTitle(baslik);
            getSupportActionBar().setDisplayHomeAsUpEnabled(true);
        }
        KenarBosluklari.uygula(this);
    }
}
