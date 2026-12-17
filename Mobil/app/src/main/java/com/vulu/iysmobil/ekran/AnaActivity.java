package com.vulu.iysmobil.ekran;

import android.content.Intent;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.View;
import android.widget.EditText;
import android.widget.TextView;

import androidx.activity.result.ActivityResultLauncher;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.button.MaterialButtonToggleGroup;
import com.journeyapps.barcodescanner.ScanContract;
import com.journeyapps.barcodescanner.ScanOptions;
import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.ServisKaydi;
import com.vulu.iysmobil.yardimci.Api;
import com.vulu.iysmobil.yardimci.Cevap;
import com.vulu.iysmobil.yardimci.KenarBosluklari;
import com.vulu.iysmobil.yardimci.Oturum;
import com.vulu.iysmobil.yardimci.Yardimci;

import java.util.ArrayList;
import java.util.List;

// Ana ekran: yeni kayıt, QR okutma ve kayıt listesi.
// Kayıtlar ekran her açıldığında API'den alınır; arama telefonda, yazarken anında yapılır.
public class AnaActivity extends TemelActivity {

    private EditText edtArama;
    private MaterialButtonToggleGroup grpFiltre;
    private TextView txtBos;
    private final KayitAdapter adapter = new KayitAdapter();
    private List<ServisKaydi> tumKayitlar = new ArrayList<>();

    // QR okuyucu kapandığında okunan metni (kayıt numarası) verir.
    private final ActivityResultLauncher<ScanOptions> qrOkuyucu =
            registerForActivityResult(new ScanContract(), sonuc -> {
                if (sonuc.getContents() != null) {
                    qrIleKaydiAc(sonuc.getContents().trim());
                }
            });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.ekran_ana);
        KenarBosluklari.uygula(this);

        TextView txtMerhaba = findViewById(R.id.txtMerhaba);
        txtMerhaba.setText("Merhaba " + Oturum.adSoyad());

        edtArama = findViewById(R.id.edtArama);
        grpFiltre = findViewById(R.id.grpFiltre);
        txtBos = findViewById(R.id.txtBos);

        RecyclerView lstKayitlar = findViewById(R.id.lstKayitlar);
        lstKayitlar.setLayoutManager(new LinearLayoutManager(this));
        lstKayitlar.setAdapter(adapter);

        findViewById(R.id.btnYeniKayit).setOnClickListener(v ->
                startActivity(new Intent(this, YeniKayitActivity.class)));
        findViewById(R.id.btnQrOkut).setOnClickListener(v -> qrOkuyucuyuAc());
        findViewById(R.id.btnCikis).setOnClickListener(v -> cikisYap());

        grpFiltre.addOnButtonCheckedListener((grup, butonId, secildi) -> {
            if (secildi) {
                listeyiFiltrele();
            }
        });
        edtArama.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
                listeyiFiltrele();
            }

            @Override
            public void afterTextChanged(Editable s) {
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (Oturum.girisliMi()) {
            kayitlariGetir();
        }
    }

    private void kayitlariGetir() {
        Api.servis().kayitlar(null).enqueue(new Cevap<List<ServisKaydi>>(this) {
            @Override
            public void basarili(List<ServisKaydi> kayitlar) {
                tumKayitlar = kayitlar;
                listeyiFiltrele();
            }
        });
    }

    // Arama kutusuna ve "Açık işler / Tümü" seçimine göre listeyi süzer.
    private void listeyiFiltrele() {
        String aranan = edtArama.getText().toString().trim().toLowerCase(Yardimci.TURKCE);
        boolean sadeceAciklar = grpFiltre.getCheckedButtonId() == R.id.btnAcikIsler;

        List<ServisKaydi> gosterilecek = new ArrayList<>();
        for (ServisKaydi kayit : tumKayitlar) {
            if (sadeceAciklar && kayit.kapaliMi()) {
                continue;
            }
            String metin = (kayit.no + " " + kayit.musteriAdi + " " + kayit.musteriTelefon + " "
                    + kayit.cihaz + " " + kayit.seriNo).toLowerCase(Yardimci.TURKCE);
            if (aranan.isEmpty() || metin.contains(aranan)) {
                gosterilecek.add(kayit);
            }
        }

        adapter.kayitlariGoster(gosterilecek);
        txtBos.setVisibility(gosterilecek.isEmpty() ? View.VISIBLE : View.GONE);
    }

    private void qrOkuyucuyuAc() {
        ScanOptions secenekler = new ScanOptions();
        secenekler.setDesiredBarcodeFormats(ScanOptions.QR_CODE);
        secenekler.setPrompt("Kabul formundaki QR kodu okutun");
        secenekler.setBeepEnabled(true);
        secenekler.setOrientationLocked(false);
        qrOkuyucu.launch(secenekler);
    }

    // QR kodda kayıt numarası yazar (örn. SK-2026-00043). Numarası tutan kayıt açılır.
    private void qrIleKaydiAc(String kayitNo) {
        Api.servis().kayitlar(kayitNo).enqueue(new Cevap<List<ServisKaydi>>(this) {
            @Override
            public void basarili(List<ServisKaydi> kayitlar) {
                for (ServisKaydi kayit : kayitlar) {
                    if (kayit.no.equalsIgnoreCase(kayitNo)) {
                        Intent detay = new Intent(AnaActivity.this, KayitDetayActivity.class);
                        detay.putExtra(KayitDetayActivity.KAYIT_ID, kayit.id);
                        startActivity(detay);
                        return;
                    }
                }
                Yardimci.uyar(AnaActivity.this, "Bu QR koda ait kayıt bulunamadı:\n" + kayitNo);
            }
        });
    }

    private void cikisYap() {
        // Sunucudaki oturumu da kapat; cevabı beklemeye gerek yok.
        Api.servis().cikisYap("Bearer " + Oturum.token()).enqueue(new retrofit2.Callback<Void>() {
            @Override
            public void onResponse(retrofit2.Call<Void> istek, retrofit2.Response<Void> cevap) {
            }

            @Override
            public void onFailure(retrofit2.Call<Void> istek, Throwable hata) {
            }
        });
        Oturum.kapat();
        startActivity(new Intent(this, GirisActivity.class));
        finish();
    }
}
