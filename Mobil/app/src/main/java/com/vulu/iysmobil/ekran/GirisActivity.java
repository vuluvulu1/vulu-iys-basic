package com.vulu.iysmobil.ekran;

import android.content.Intent;
import android.os.Bundle;
import android.text.InputType;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.TextView;

import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import androidx.appcompat.app.AppCompatActivity;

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
public class GirisActivity extends AppCompatActivity {

    private EditText edtKullaniciAdi;
    private EditText edtSifre;
    private MaterialButton btnGiris;
    private TextView txtIsletme;
    private TextView txtSunucu;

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

        btnGiris.setOnClickListener(v -> girisYap());
        edtSifre.setOnEditorActionListener((v, eylem, olay) -> {
            if (eylem == EditorInfo.IME_ACTION_DONE) {
                girisYap();
                return true;
            }
            return false;
        });
        txtSunucu.setOnClickListener(v -> sunucuAdresiniSor());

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
        Api.servis().girisYap(new GirisIstegi(kullaniciAdi, sifre)).enqueue(new Cevap<GirisCevabi>(this) {
            @Override
            public void basarili(GirisCevabi cevap) {
                Oturum.girisYapildi(cevap);
                anaEkranaGec();
            }

            @Override
            public void basarisiz() {
                btnGiris.setEnabled(true);
                btnGiris.setText("Giriş yap");
            }
        });
    }

    private void anaEkranaGec() {
        startActivity(new Intent(this, AnaActivity.class));
        finish();
    }

    // Giriş ekranında işletmenin adı görünsün. Sunucuya ulaşılamazsa sessizce "vulu İYS" kalır.
    private void isletmeAdiniGetir() {
        Api.servis().isletme().enqueue(new retrofit2.Callback<IsletmeBilgisi>() {
            @Override
            public void onResponse(retrofit2.Call<IsletmeBilgisi> istek, retrofit2.Response<IsletmeBilgisi> cevap) {
                if (cevap.isSuccessful() && cevap.body() != null && !Yardimci.bosMu(cevap.body().ad)) {
                    txtIsletme.setText(cevap.body().ad);
                }
            }

            @Override
            public void onFailure(retrofit2.Call<IsletmeBilgisi> istek, Throwable hata) {
            }
        });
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
                })
                .setNegativeButton("Vazgeç", null)
                .show();
    }
}
