package com.vulu.iysmobil.ekran;

import android.graphics.Bitmap;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.TextView;

import com.google.android.material.dialog.MaterialAlertDialogBuilder;

import com.google.android.material.button.MaterialButton;
import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.Durumlar;
import com.vulu.iysmobil.model.ServisKaydi;
import com.vulu.iysmobil.yardimci.Api;
import com.vulu.iysmobil.yardimci.ArkaPlan;
import com.vulu.iysmobil.yardimci.Cevap;
import com.vulu.iysmobil.yardimci.FotografTuru;
import com.vulu.iysmobil.yardimci.Fotograflar;
import com.vulu.iysmobil.yardimci.ImzaView;
import com.vulu.iysmobil.yardimci.Yardimci;

import java.io.File;
import java.io.FileOutputStream;
import java.util.Collections;

import okhttp3.ResponseBody;

// Cihazı müşteriye teslim etme.
// Sıra: ücret ve yapılan işlem kayda yazılır → imza rapor olarak eklenir ve durum "Teslim edildi" olur
// → teslim formu (imzalı) müşteriye gönderilebilir.
public class TeslimActivity extends TemelActivity {

    private String kayitId;
    private ServisKaydi kayit;

    private EditText edtYapilanIslem, edtIscilik;
    private TextView txtToplam;
    private CheckBox chkOdendi;
    private ImzaView imza;
    private MaterialButton btnTeslimEt;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.ekran_teslim);
        geriOkunuGoster("Teslim et");

        kayitId = getIntent().getStringExtra(KayitDetayActivity.KAYIT_ID);
        edtYapilanIslem = findViewById(R.id.edtYapilanIslem);
        edtIscilik = findViewById(R.id.edtIscilik);
        txtToplam = findViewById(R.id.txtToplam);
        chkOdendi = findViewById(R.id.chkOdendi);
        imza = findViewById(R.id.imza);
        btnTeslimEt = findViewById(R.id.btnTeslimEt);

        findViewById(R.id.btnImzaTemizle).setOnClickListener(v -> imza.temizle());
        btnTeslimEt.setOnClickListener(v -> teslimEt());
        btnTeslimEt.setEnabled(false); // kayıt yüklenince açılır

        edtIscilik.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
            }

            @Override
            public void afterTextChanged(Editable s) {
                toplamiGoster();
            }
        });

        Api.servis().kayit(kayitId).enqueue(new Cevap<ServisKaydi>(this) {
            @Override
            public void basarili(ServisKaydi gelen) {
                kayit = gelen;
                ((TextView) findViewById(R.id.txtKayit)).setText(kayit.no + "  ·  " + kayit.cihaz + "  ·  " + kayit.musteriAdi);
                edtYapilanIslem.setText(kayit.yapilanIslem);
                if (kayit.iscilikUcreti > 0) {
                    edtIscilik.setText(String.valueOf(kayit.iscilikUcreti));
                }
                chkOdendi.setChecked(kayit.odendiMi);
                toplamiGoster();
                btnTeslimEt.setEnabled(true);
            }
        });
    }

    // "350,50" ya da "350.50" yazılabilir. Okunamazsa -1 döner.
    private double iscilik() {
        String metin = edtIscilik.getText().toString().trim().replace(",", ".");
        if (metin.isEmpty()) {
            return 0;
        }
        try {
            return Double.parseDouble(metin);
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    private void toplamiGoster() {
        if (kayit == null) return;
        double iscilik = Math.max(0, iscilik());
        txtToplam.setText("Parçalar: " + Yardimci.para(kayit.parcaToplami())
                + "\nToplam: " + Yardimci.para(iscilik + kayit.parcaToplami()));
    }

    private void teslimEt() {
        String yapilanIslem = edtYapilanIslem.getText().toString().trim();
        double iscilik = iscilik();

        if (yapilanIslem.isEmpty()) {
            Yardimci.uyar(this, "Cihaza yapılan işlemi yazın; teslim formunda yer alır.");
            return;
        }
        if (iscilik < 0) {
            Yardimci.uyar(this, "İşçilik ücretini sayı olarak yazın.");
            return;
        }
        if (imza.bosMu()) {
            Yardimci.uyar(this, "Müşteri teslim aldığını imzayla onaylamalı.");
            return;
        }

        btnTeslimEt.setEnabled(false);
        btnTeslimEt.setText("Kaydediliyor...");

        // 1) Ücret, ödeme ve yapılan işlem kayda yazılır.
        kayit.yapilanIslem = yapilanIslem;
        kayit.iscilikUcreti = iscilik;
        kayit.odendiMi = chkOdendi.isChecked();
        Api.servis().kayitGuncelle(kayitId, kayit).enqueue(new Cevap<Void>(this) {
            @Override
            public void basarili(Void sonuc) {
                imzayiGonder();
            }

            @Override
            public void basarisiz() {
                butonuAc();
            }
        });
    }

    // 2) İmza rapor olarak eklenir; aynı raporda durum "Teslim edildi" olur.
    private void imzayiGonder() {
        File dosya = new File(getCacheDir(), "fotograflar/imza_" + System.currentTimeMillis() + ".png");
        Bitmap resim = imza.resimAl();

        // PNG'ye çevirip dosyaya yazmak ekranı dondurmasın diye arka planda yapılır.
        ArkaPlan.calistir(() -> {
            String hata = null;
            try {
                dosya.getParentFile().mkdirs();
                FileOutputStream yazici = new FileOutputStream(dosya);
                resim.compress(Bitmap.CompressFormat.PNG, 100, yazici);
                yazici.close();
            } catch (Exception e) {
                hata = e.getMessage();
            }
            String sonHata = hata;
            ArkaPlan.anaEkranda(() -> {
                if (isFinishing() || isDestroyed()) {
                    dosya.delete();
                    return;
                }
                if (sonHata != null) {
                    Yardimci.uyar(this, "İmza kaydedilemedi: " + sonHata);
                    butonuAc();
                    return;
                }
                imzaDosyasiniYukle(dosya);
            });
        });
    }

    private void imzaDosyasiniYukle(File dosya) {
        Api.servis().raporEkle(kayitId,
                Fotograflar.metin("Cihaz müşteriye teslim edildi."),
                Fotograflar.metin(Durumlar.TESLIM_EDILDI),
                Fotograflar.metin(FotografTuru.IMZA),
                Fotograflar.parcalar(Collections.singletonList(dosya), "image/png")
        ).enqueue(new Cevap<Void>(this) {
            @Override
            public void basarili(Void sonuc) {
                dosya.delete();
                teslimFormunuSor();
            }

            @Override
            public void basarisiz() {
                dosya.delete();
                butonuAc();
            }
        });
    }

    // 3) Müşterinin imzası basılı teslim formu gönderilebilir.
    private void teslimFormunuSor() {
        new MaterialAlertDialogBuilder(this)
                .setTitle("Cihaz teslim edildi")
                .setMessage("İmzalı teslim formu müşteriye gönderilsin mi?")
                .setCancelable(false)
                .setPositiveButton("Gönder", (d, w) -> teslimFormunuGonder())
                .setNegativeButton("Şimdi değil", (d, w) -> finish())
                .show();
    }

    private void teslimFormunuGonder() {
        Api.servis().teslimFormu(kayitId).enqueue(new Cevap<ResponseBody>(this) {
            @Override
            public void basarili(ResponseBody pdf) {
                Yardimci.pdfPaylas(TeslimActivity.this, pdf, kayit.no + "-teslim.pdf");
                finish();
            }

            @Override
            public void basarisiz() {
                finish();
            }
        });
    }

    private void butonuAc() {
        btnTeslimEt.setEnabled(true);
        btnTeslimEt.setText("Teslim et");
    }
}
