package com.vulu.iysmobil.ekran;

import android.os.Bundle;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.google.android.material.button.MaterialButton;
import com.google.android.material.chip.Chip;
import com.google.android.material.chip.ChipGroup;
import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.Durumlar;
import com.vulu.iysmobil.model.ServisKaydi;
import com.vulu.iysmobil.yardimci.Api;
import com.vulu.iysmobil.yardimci.Cevap;
import com.vulu.iysmobil.yardimci.FotografCekici;
import com.vulu.iysmobil.yardimci.Fotograflar;
import com.vulu.iysmobil.yardimci.Yardimci;

// Kayda rapor ekleme: açıklama + (isteğe bağlı) yeni durum + fotoğraflar tek seferde gider.
// API bunu geçmişe tek satır olarak yazar; satır sonradan değiştirilemez.
public class RaporActivity extends TemelActivity {

    private String kayitId;
    private String suankiDurum = "";

    private EditText edtMetin;
    private ChipGroup grpDurum;
    private MaterialButton btnKaydet;
    private FotografCekici fotografCekici;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.ekran_rapor);
        geriOkunuGoster("Rapor ekle");

        kayitId = getIntent().getStringExtra(KayitDetayActivity.KAYIT_ID);
        edtMetin = findViewById(R.id.edtMetin);
        grpDurum = findViewById(R.id.grpDurum);
        btnKaydet = findViewById(R.id.btnKaydet);
        fotografCekici = new FotografCekici(this, (LinearLayout) findViewById(R.id.kutuFotograflar));

        findViewById(R.id.btnFotografCek).setOnClickListener(v -> fotografCekici.fotografCek());
        btnKaydet.setOnClickListener(v -> kaydet());

        kaydiGetir();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        fotografCekici.temizle();
    }

    // Kaydın şu anki durumu seçili gelsin diye kayıt okunur.
    private void kaydiGetir() {
        Api.servis().kayit(kayitId).enqueue(new Cevap<ServisKaydi>(this) {
            @Override
            public void basarili(ServisKaydi kayit) {
                suankiDurum = kayit.durum;
                ((TextView) findViewById(R.id.txtKayit)).setText(kayit.no + "  ·  " + kayit.cihaz + "  ·  " + kayit.musteriAdi);
                durumlariGoster();
            }
        });
    }

    private void durumlariGoster() {
        grpDurum.removeAllViews();
        grpDurum.setSingleSelection(true);
        grpDurum.setSelectionRequired(true);
        for (String durum : Durumlar.RAPORDA_SECILEBILEN) {
            Chip cip = (Chip) getLayoutInflater().inflate(R.layout.cip_secim, grpDurum, false);
            cip.setText(durum);
            cip.setId(android.view.View.generateViewId());
            grpDurum.addView(cip);
            if (durum.equals(suankiDurum)) {
                cip.setChecked(true);
            }
        }
    }

    private String seciliDurum() {
        int id = grpDurum.getCheckedChipId();
        if (id == android.view.View.NO_ID) {
            return suankiDurum;
        }
        return ((Chip) findViewById(id)).getText().toString();
    }

    private void kaydet() {
        if (fotografCekici.hazirlaniyorMu()) {
            Yardimci.uyar(this, "Fotoğraflar hazırlanıyor, birkaç saniye sonra tekrar deneyin.");
            return;
        }
        String metin = edtMetin.getText().toString().trim();
        String durum = seciliDurum();
        boolean durumDegisti = !durum.equals(suankiDurum);

        if (metin.isEmpty() && fotografCekici.dosyalar().isEmpty() && !durumDegisti) {
            Yardimci.uyar(this, "Bir açıklama yazın, fotoğraf çekin ya da durumu değiştirin.");
            return;
        }

        btnKaydet.setEnabled(false);
        btnKaydet.setText(fotografCekici.dosyalar().isEmpty() ? "Kaydediliyor..." : "Fotoğraflar yükleniyor...");

        Api.servis().raporEkle(kayitId,
                Fotograflar.metin(metin),
                durumDegisti ? Fotograflar.metin(durum) : null,
                null,
                Fotograflar.parcalar(fotografCekici.dosyalar(), "image/jpeg")
        ).enqueue(new Cevap<Void>(this) {
            @Override
            public void basarili(Void sonuc) {
                fotografCekici.temizle();
                finish();
            }

            @Override
            public void basarisiz() {
                btnKaydet.setEnabled(true);
                btnKaydet.setText("Raporu kaydet");
            }
        });
    }
}
