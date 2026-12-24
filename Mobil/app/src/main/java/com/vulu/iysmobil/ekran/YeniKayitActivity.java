package com.vulu.iysmobil.ekran;

import android.content.Intent;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.activity.result.ActivityResultLauncher;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;

import com.google.android.material.button.MaterialButton;
import com.google.android.material.chip.Chip;
import com.google.android.material.chip.ChipGroup;
import com.google.android.material.textfield.TextInputLayout;
import com.journeyapps.barcodescanner.ScanContract;
import com.journeyapps.barcodescanner.ScanOptions;
import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.Musteri;
import com.vulu.iysmobil.model.ServisKaydi;
import com.vulu.iysmobil.yardimci.Api;
import com.vulu.iysmobil.yardimci.Cevap;
import com.vulu.iysmobil.yardimci.FotografCekici;
import com.vulu.iysmobil.yardimci.Fotograflar;
import com.vulu.iysmobil.yardimci.Oturum;
import com.vulu.iysmobil.yardimci.Yardimci;

import java.util.ArrayList;
import java.util.List;

// Tezgâhta, müşteri karşıdayken yeni servis kaydı açma.
// Sıra: (gerekirse yeni müşteri) → servis kaydı → kabul fotoğrafları rapor olarak eklenir → detay ekranı.
public class YeniKayitActivity extends TemelActivity {

    private static final String[] AKSESUARLAR = {"Şarj aleti", "Kablo", "Kılıf", "Kutu", "SIM kart", "Hafıza kartı"};

    private EditText edtTelefon, edtAdSoyad, edtCihaz, edtSeriNo, edtSorun;
    private TextView txtMusteriDurumu;
    private ChipGroup grpAksesuarlar;
    private MaterialButton btnKaydet;
    private FotografCekici fotografCekici;

    // "Bul" ile seçilen kayıtlı müşteri. null ise kayıt açılırken yeni müşteri eklenir.
    private Musteri secilenMusteri;

    private final ActivityResultLauncher<ScanOptions> barkodOkuyucu =
            registerForActivityResult(new ScanContract(), sonuc -> {
                if (sonuc.getContents() != null) {
                    edtSeriNo.setText(sonuc.getContents().trim());
                }
            });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.ekran_yeni_kayit);
        geriOkunuGoster("Yeni kayıt");

        edtTelefon = findViewById(R.id.edtTelefon);
        edtAdSoyad = findViewById(R.id.edtAdSoyad);
        edtCihaz = findViewById(R.id.edtCihaz);
        edtSeriNo = findViewById(R.id.edtSeriNo);
        edtSorun = findViewById(R.id.edtSorun);
        txtMusteriDurumu = findViewById(R.id.txtMusteriDurumu);
        grpAksesuarlar = findViewById(R.id.grpAksesuarlar);
        btnKaydet = findViewById(R.id.btnKaydet);

        fotografCekici = new FotografCekici(this, (LinearLayout) findViewById(R.id.kutuFotograflar));

        for (String aksesuar : AKSESUARLAR) {
            Chip cip = (Chip) getLayoutInflater().inflate(R.layout.cip_secim, grpAksesuarlar, false);
            cip.setText(aksesuar);
            grpAksesuarlar.addView(cip);
        }

        findViewById(R.id.btnMusteriBul).setOnClickListener(v -> musteriBul());
        findViewById(R.id.btnFotografCek).setOnClickListener(v -> fotografCekici.fotografCek());
        btnKaydet.setOnClickListener(v -> kaydet());

        TextInputLayout kutuSeriNo = findViewById(R.id.kutuSeriNo);
        kutuSeriNo.setEndIconOnClickListener(v -> barkodOkuyucuyuAc());

        // Seçilen müşteriden sonra telefon değiştirilirse seçim iptal olur.
        edtTelefon.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
            }

            @Override
            public void afterTextChanged(Editable s) {
                if (secilenMusteri != null && !s.toString().equals(secilenMusteri.telefon)) {
                    musteriSeciminiKaldir();
                }
            }
        });
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        // Kaydedilmeden çıkılırsa çekilen fotoğraflar telefonda kalmasın.
        fotografCekici.temizle();
    }

    // ---- Müşteri ----

    private void musteriBul() {
        String telefon = edtTelefon.getText().toString().trim();
        if (telefon.length() < 4) {
            Yardimci.uyar(this, "Telefon numarasını yazın.");
            return;
        }

        Api.servis().musteriler(telefon).enqueue(new Cevap<List<Musteri>>(this) {
            @Override
            public void basarili(List<Musteri> musteriler) {
                if (musteriler.isEmpty()) {
                    musteriSeciminiKaldir();
                    txtMusteriDurumu.setText("Kayıtlı müşteri yok. Adını yazın, yeni müşteri olarak eklenecek.");
                    edtAdSoyad.requestFocus();
                } else if (musteriler.size() == 1) {
                    musteriyiSec(musteriler.get(0));
                } else {
                    musteriSecimiSor(musteriler);
                }
            }
        });
    }

    private void musteriSecimiSor(List<Musteri> musteriler) {
        String[] adlar = new String[musteriler.size()];
        for (int i = 0; i < musteriler.size(); i++) {
            adlar[i] = musteriler.get(i).adSoyad + "  ·  " + musteriler.get(i).telefon;
        }
        new MaterialAlertDialogBuilder(this)
                .setTitle("Müşteriyi seçin")
                .setItems(adlar, (d, sira) -> musteriyiSec(musteriler.get(sira)))
                .setNegativeButton("Vazgeç", null)
                .show();
    }

    private void musteriyiSec(Musteri musteri) {
        secilenMusteri = musteri;
        edtTelefon.setText(musteri.telefon);
        edtAdSoyad.setText(musteri.adSoyad);
        edtAdSoyad.setEnabled(false);
        txtMusteriDurumu.setText("✓ Kayıtlı müşteri seçildi.");
        txtMusteriDurumu.setTextColor(getColor(R.color.yesil));
        edtCihaz.requestFocus();
    }

    private void musteriSeciminiKaldir() {
        secilenMusteri = null;
        edtAdSoyad.setEnabled(true);
        txtMusteriDurumu.setTextColor(getColor(R.color.soluk_yazi));
        txtMusteriDurumu.setText("Yeni müşteri olarak eklenecek.");
    }

    private void barkodOkuyucuyuAc() {
        ScanOptions secenekler = new ScanOptions();
        secenekler.setPrompt("Cihazın seri no / IMEI barkodunu okutun");
        secenekler.setBeepEnabled(true);
        secenekler.setOrientationLocked(false);
        barkodOkuyucu.launch(secenekler);
    }

    // ---- Kaydet ----

    private void kaydet() {
        if (fotografCekici.hazirlaniyorMu()) {
            Yardimci.uyar(this, "Fotoğraflar hazırlanıyor, birkaç saniye sonra tekrar deneyin.");
            return;
        }
        String telefon = edtTelefon.getText().toString().trim();
        String adSoyad = edtAdSoyad.getText().toString().trim();

        if (secilenMusteri == null && (telefon.isEmpty() || adSoyad.isEmpty())) {
            Yardimci.uyar(this, "Müşterinin telefonunu ve adını yazın.");
            return;
        }
        if (Yardimci.bosMu(edtCihaz.getText().toString())) {
            Yardimci.uyar(this, "Cihazın marka ve modelini yazın.");
            return;
        }
        if (Yardimci.bosMu(edtSorun.getText().toString())) {
            Yardimci.uyar(this, "Müşterinin şikâyetini yazın.");
            return;
        }

        butonuKilitle(true);

        if (secilenMusteri != null) {
            kaydiAc(secilenMusteri);
            return;
        }

        // Önce yeni müşteriyi ekle, sonra kaydı aç.
        Musteri yeni = new Musteri();
        yeni.adSoyad = adSoyad;
        yeni.telefon = telefon;
        Api.servis().musteriEkle(yeni).enqueue(new Cevap<Musteri>(this) {
            @Override
            public void basarili(Musteri eklenen) {
                // Hata olur da tekrar basılırsa aynı müşteri ikinci kez eklenmesin.
                musteriyiSec(eklenen);
                kaydiAc(eklenen);
            }

            @Override
            public void basarisiz() {
                butonuKilitle(false);
            }
        });
    }

    private void kaydiAc(Musteri musteri) {
        ServisKaydi kayit = new ServisKaydi();
        kayit.musteriId = musteri.id;
        kayit.teknisyenId = Oturum.kullaniciId(); // kaydı açan teknisyen işi üstlenir
        kayit.cihaz = edtCihaz.getText().toString().trim();
        kayit.seriNo = edtSeriNo.getText().toString().trim();
        kayit.sorun = edtSorun.getText().toString().trim();
        kayit.aksesuarlar = seciliAksesuarlar();

        Api.servis().kayitAc(kayit).enqueue(new Cevap<ServisKaydi>(this) {
            @Override
            public void basarili(ServisKaydi acilan) {
                if (fotografCekici.dosyalar().isEmpty()) {
                    detayaGec(acilan);
                } else {
                    fotograflariYukle(acilan);
                }
            }

            @Override
            public void basarisiz() {
                butonuKilitle(false);
            }
        });
    }

    // Kabul fotoğrafları kaydın geçmişine ilk rapor olarak eklenir.
    private void fotograflariYukle(ServisKaydi acilan) {
        btnKaydet.setText("Fotoğraflar yükleniyor...");
        Api.servis().raporEkle(acilan.id,
                Fotograflar.metin("Kabul fotoğrafları"),
                null,
                null,
                Fotograflar.parcalar(fotografCekici.dosyalar(), "image/jpeg")
        ).enqueue(new Cevap<Void>(this) {
            @Override
            public void basarili(Void sonuc) {
                detayaGec(acilan);
            }

            @Override
            public void basarisiz() {
                // Kayıt açıldı ama fotoğraflar gitmedi; teknisyen detay ekranından rapor olarak tekrar ekleyebilir.
                detayaGec(acilan);
            }
        });
    }

    private void detayaGec(ServisKaydi acilan) {
        fotografCekici.temizle();
        Intent detay = new Intent(this, KayitDetayActivity.class);
        detay.putExtra(KayitDetayActivity.KAYIT_ID, acilan.id);
        detay.putExtra(KayitDetayActivity.YENI_ACILDI, true);
        startActivity(detay);
        finish();
    }

    private String seciliAksesuarlar() {
        List<String> secilenler = new ArrayList<>();
        for (int i = 0; i < grpAksesuarlar.getChildCount(); i++) {
            Chip cip = (Chip) grpAksesuarlar.getChildAt(i);
            if (cip.isChecked()) {
                secilenler.add(cip.getText().toString());
            }
        }
        return String.join(", ", secilenler);
    }

    private void butonuKilitle(boolean kilitli) {
        btnKaydet.setEnabled(!kilitli);
        btnKaydet.setText(kilitli ? "Kaydediliyor..." : "Kaydı aç");
    }
}
