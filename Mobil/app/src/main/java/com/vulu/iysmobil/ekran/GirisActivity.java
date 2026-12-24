package com.vulu.iysmobil.ekran;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.TextView;

import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import com.google.android.material.button.MaterialButton;
import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.GirisCevabi;
import com.vulu.iysmobil.model.GirisIstegi;
import com.vulu.iysmobil.model.IsletmeBilgisi;
import com.vulu.iysmobil.yardimci.Api;
import com.vulu.iysmobil.yardimci.Cevap;
import com.vulu.iysmobil.yardimci.KenarBosluklari;
import com.vulu.iysmobil.yardimci.Oturum;
import com.vulu.iysmobil.yardimci.Yardimci;

// Uygulamanın ilk ekranı. Masaüstü programdaki kullanıcı adı ve şifreyle giriş yapılır.
// Ekran açılır açılmaz sunucuya küçük bir istek gider: Render'daki sunucu uyuyorsa teknisyen kullanıcı adını
// yazarken uyanmaya başlar ve ekranda ne olduğu yazar.
public class GirisActivity extends AppCompatActivity {

    // Bir istek bu kadar sürede cevap vermezse sunucunun uykudan uyandığı varsayılır.
    private static final long UYANMA_BEKLEMESI = 4000; // 4 saniye

    private EditText edtKullaniciAdi;
    private EditText edtSifre;
    private MaterialButton btnGiris;
    private TextView txtIsletme;
    private TextView txtSunucu;
    private TextView txtDurum;

    private final Handler zamanlayici = new Handler(Looper.getMainLooper());
    private Runnable uyaniyorYazisi;
    private Runnable girisUyaniyorYazisi;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Daha önce giriş yapıldıysa ve süresi dolmadıysa doğrudan ana ekrana geç.
        if (Oturum.girisliMi() && !Oturum.suresiDolduMu()) {
            anaEkranaGec();
            return;
        }

        setContentView(R.layout.ekran_giris);
        KenarBosluklari.uygula(this);

        edtKullaniciAdi = findViewById(R.id.edtKullaniciAdi);
        edtSifre = findViewById(R.id.edtSifre);
        btnGiris = findViewById(R.id.btnGiris);
        txtIsletme = findViewById(R.id.txtIsletme);
        txtSunucu = findViewById(R.id.txtSunucu);
        txtDurum = findViewById(R.id.txtDurum);

        btnGiris.setOnClickListener(v -> girisYap());
        edtSifre.setOnEditorActionListener((v, eylem, olay) -> {
            if (eylem == EditorInfo.IME_ACTION_DONE) {
                girisYap();
                return true;
            }
            return false;
        });
        txtSunucu.setOnClickListener(v -> sunucuAdresiniSor());
        txtDurum.setOnClickListener(v -> isletmeAdiniGetir()); // ulaşılamadıysa dokunarak tekrar denenir

        sunucuyuGoster();
        isletmeAdiniGetir();
    }

    private void girisYap() {
        String kullaniciAdi = edtKullaniciAdi.getText().toString().trim();
        String sifre = edtSifre.getText().toString();
        if (kullaniciAdi.isEmpty() || sifre.isEmpty()) {
            Yardimci.uyar(this, "Kullanıcı adı ve şifreyi yazın.");
            return;
        }

        btnGiris.setEnabled(false);
        btnGiris.setText("Giriş yapılıyor...");
        girisUyaniyorYazisi = () -> btnGiris.setText("Sunucu uyanıyor, bekleyin...");
        zamanlayici.postDelayed(girisUyaniyorYazisi, UYANMA_BEKLEMESI);
        Api.servis().girisYap(new GirisIstegi(kullaniciAdi, sifre)).enqueue(new Cevap<GirisCevabi>(this) {
            @Override
            public void basarili(GirisCevabi cevap) {
                zamanlayici.removeCallbacks(girisUyaniyorYazisi);
                Oturum.girisYapildi(cevap);
                anaEkranaGec();
            }

            @Override
            public void basarisiz() {
                zamanlayici.removeCallbacks(girisUyaniyorYazisi);
                btnGiris.setEnabled(true);
                btnGiris.setText("Giriş yap");
            }
        });
    }

    private void anaEkranaGec() {
        startActivity(new Intent(this, AnaActivity.class));
        finish();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        zamanlayici.removeCallbacksAndMessages(null);
    }

    // Giriş ekranında işletmenin adı görünsün. Bu istek aynı zamanda uyuyan sunucuyu uyandırır
    // ve sunucunun durumunu ekrana yazar.
    private void isletmeAdiniGetir() {
        durumYaz("Sunucuya bağlanılıyor...", R.color.soluk_yazi);
        zamanlayici.removeCallbacks(uyaniyorYazisi);
        uyaniyorYazisi = () -> durumYaz("Sunucu uyanıyor. İlk bağlantı bir dakika kadar sürebilir...", R.color.vurgu);
        zamanlayici.postDelayed(uyaniyorYazisi, UYANMA_BEKLEMESI);

        Api.servis().isletme().enqueue(new retrofit2.Callback<IsletmeBilgisi>() {
            @Override
            public void onResponse(retrofit2.Call<IsletmeBilgisi> istek, retrofit2.Response<IsletmeBilgisi> cevap) {
                if (isFinishing() || isDestroyed()) return;
                zamanlayici.removeCallbacks(uyaniyorYazisi);
                if (cevap.isSuccessful()) {
                    durumYaz("Sunucu hazır", R.color.yesil);
                    if (cevap.body() != null && !Yardimci.bosMu(cevap.body().ad)) {
                        txtIsletme.setText(cevap.body().ad);
                    }
                } else {
                    durumYaz("Sunucu hazır değil (" + cevap.code() + "). Tekrar denemek için dokunun.", R.color.kirmizi);
                }
            }

            @Override
            public void onFailure(retrofit2.Call<IsletmeBilgisi> istek, Throwable hata) {
                if (isFinishing() || isDestroyed()) return;
                zamanlayici.removeCallbacks(uyaniyorYazisi);
                durumYaz("Sunucuya ulaşılamadı. Tekrar denemek için dokunun.", R.color.kirmizi);
            }
        });
    }

    private void durumYaz(String yazi, int renk) {
        txtDurum.setText(yazi);
        txtDurum.setTextColor(ContextCompat.getColor(this, renk));
    }

    private void sunucuyuGoster() {
        txtSunucu.setText("Sunucu: " + Oturum.sunucuAdresi() + "  (değiştir)");
    }

    // Varsayılan sunucu Render adresidir. Bilgisayarda çalışan API ile denemek için emülatörde http://10.0.2.2:5050/ yazılır.
    private void sunucuAdresiniSor() {
        EditText kutu = new EditText(this);
        kutu.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        kutu.setText(Oturum.sunucuAdresi());

        new MaterialAlertDialogBuilder(this)
                .setTitle("Sunucu adresi")
                .setView(Yardimci.kenarliKutu(this, kutu))
                .setPositiveButton("Kaydet", (d, w) -> {
                    String adres = kutu.getText().toString().trim();
                    if (!adres.startsWith("http://") && !adres.startsWith("https://")) {
                        Yardimci.uyar(this, "Adres http:// ya da https:// ile başlamalı.");
                        return;
                    }
                    Oturum.sunucuAdresiniKaydet(adres);
                    sunucuyuGoster();
                    isletmeAdiniGetir();
                })
                .setNeutralButton("Varsayılan", (d, w) -> {
                    Oturum.sunucuAdresiniKaydet(Oturum.VARSAYILAN_ADRES);
                    sunucuyuGoster();
                    isletmeAdiniGetir();
                })
                .setNegativeButton("Vazgeç", null)
                .show();
    }
}
