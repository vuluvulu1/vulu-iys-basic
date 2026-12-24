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
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import com.google.android.material.chip.Chip;
import com.google.android.material.chip.ChipGroup;
import com.journeyapps.barcodescanner.ScanContract;
import com.journeyapps.barcodescanner.ScanOptions;
import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.Durumlar;
import com.vulu.iysmobil.model.ServisKaydi;
import com.vulu.iysmobil.yardimci.Api;
import com.vulu.iysmobil.yardimci.Cevap;
import com.vulu.iysmobil.yardimci.KenarBosluklari;
import com.vulu.iysmobil.yardimci.Oturum;
import com.vulu.iysmobil.yardimci.Yardimci;

import java.util.ArrayList;
import java.util.List;

// Ana ekran: yeni kayıt, QR okutma ve kayıt listesi.
// Kayıtlar ekran her açıldığında ve liste aşağı çekildiğinde API'den alınır.
// Arama ve durum filtresi telefonda, anında yapılır.
public class AnaActivity extends TemelActivity {

    private EditText edtArama;
    private ChipGroup grpFiltre;
    private SwipeRefreshLayout yenile;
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
        yenile = findViewById(R.id.yenile);
        yenile.setColorSchemeResources(R.color.vurgu);
        yenile.setProgressBackgroundColorSchemeResource(R.color.yuzey);
        yenile.setOnRefreshListener(this::kayitlariGetir);

        RecyclerView lstKayitlar = findViewById(R.id.lstKayitlar);
        lstKayitlar.setLayoutManager(new LinearLayoutManager(this));
        lstKayitlar.setAdapter(adapter);

        findViewById(R.id.btnYeniKayit).setOnClickListener(v ->
                startActivity(new Intent(this, YeniKayitActivity.class)));
        findViewById(R.id.btnQrOkut).setOnClickListener(v -> qrOkuyucuyuAc());
        findViewById(R.id.btnCikis).setOnClickListener(v -> cikisYap());

        grpFiltre.setOnCheckedStateChangeListener((grup, seciliIdler) -> listeyiFiltrele());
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
        yenile.setRefreshing(true);
        Api.servis().kayitlar(null).enqueue(new Cevap<List<ServisKaydi>>(this) {
            @Override
            public void basarili(List<ServisKaydi> kayitlar) {
                yenile.setRefreshing(false);
                tumKayitlar = kayitlar != null ? kayitlar : new ArrayList<>();
                cipSayilariniYaz();
                listeyiFiltrele();
            }

            @Override
            public void basarisiz() {
                yenile.setRefreshing(false);
            }
        });
    }

    // Seçili çipe göre kaydın listede görünüp görünmeyeceği.
    private boolean filtreyeUyar(ServisKaydi kayit, int cipId) {
        if (cipId == R.id.cipTumu) return true;
        if (cipId == R.id.cipAcik) return !kayit.kapaliMi();
        String durum = cipDurumu(cipId);
        return durum != null && durum.equals(kayit.durum);
    }

    // Durum çipinin karşılık geldiği durum adı ("Açık işler" ve "Tümü" için null).
    private String cipDurumu(int cipId) {
        if (cipId == R.id.cipBeklemede) return Durumlar.BEKLEMEDE;
        if (cipId == R.id.cipDevam) return Durumlar.DEVAM_EDIYOR;
        if (cipId == R.id.cipTamamlandi) return Durumlar.TAMAMLANDI;
        if (cipId == R.id.cipTeslim) return Durumlar.TESLIM_EDILDI;
        if (cipId == R.id.cipIptal) return Durumlar.IPTAL_EDILDI;
        return null;
    }

    // Her çipin yanına o filtredeki kayıt sayısını yazar: "Beklemede (3)".
    private void cipSayilariniYaz() {
        String[] adlar = {"Açık işler", "Beklemede", "Devam ediyor", "Tamamlandı", "Teslim edildi", "İptal edildi", "Tümü"};
        int[] idler = {R.id.cipAcik, R.id.cipBeklemede, R.id.cipDevam, R.id.cipTamamlandi, R.id.cipTeslim, R.id.cipIptal, R.id.cipTumu};
        for (int i = 0; i < idler.length; i++) {
            int sayi = 0;
            for (ServisKaydi kayit : tumKayitlar) {
                if (filtreyeUyar(kayit, idler[i])) sayi++;
            }
            Chip cip = findViewById(idler[i]);
            cip.setText(adlar[i] + " (" + sayi + ")");
        }
    }

    // Arama kutusuna ve seçili durum çipine göre listeyi süzer.
    private void listeyiFiltrele() {
        String aranan = edtArama.getText().toString().trim().toLowerCase(Yardimci.TURKCE);
        int seciliCip = grpFiltre.getCheckedChipId();

        List<ServisKaydi> gosterilecek = new ArrayList<>();
        for (ServisKaydi kayit : tumKayitlar) {
            if (!filtreyeUyar(kayit, seciliCip)) {
                continue;
            }
            String metin = (kayit.no + " " + kayit.musteriAdi + " " + kayit.musteriTelefon + " "
                    + kayit.cihaz + " " + kayit.seriNo).toLowerCase(Yardimci.TURKCE);
            if (aranan.isEmpty() || metin.contains(aranan)) {
                gosterilecek.add(kayit);
            }
        }

        adapter.kayitlariGoster(gosterilecek);
        txtBos.setText(tumKayitlar.isEmpty() ? "Kayıt yok." : "Bu filtreye uyan kayıt yok.");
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
