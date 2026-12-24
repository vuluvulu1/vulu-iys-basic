package com.vulu.iysmobil.ekran;

import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.KullanilanParca;
import com.vulu.iysmobil.model.Parca;
import com.vulu.iysmobil.model.ParcaKullanIstegi;
import com.vulu.iysmobil.yardimci.Api;
import com.vulu.iysmobil.yardimci.Cevap;
import com.vulu.iysmobil.yardimci.Yardimci;

import java.util.ArrayList;
import java.util.List;

// Onarımda kullanılan parçayı kayda ekleme. Teknisyen stoğu görür; eklenen parça stoktan düşer.
public class ParcaEkleActivity extends TemelActivity {

    private String kayitId;
    private EditText edtArama;
    private List<Parca> tumParcalar = new ArrayList<>();
    private final ParcaAdapter adapter = new ParcaAdapter();
    private boolean gonderiliyor = false; // parça ekleme isteği yolda mı

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.ekran_parca_ekle);
        geriOkunuGoster("Parça ekle");

        kayitId = getIntent().getStringExtra(KayitDetayActivity.KAYIT_ID);
        edtArama = findViewById(R.id.edtArama);

        RecyclerView lstParcalar = findViewById(R.id.lstParcalar);
        lstParcalar.setLayoutManager(new LinearLayoutManager(this));
        lstParcalar.setAdapter(adapter);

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

        Api.servis().parcalar(null).enqueue(new Cevap<List<Parca>>(this) {
            @Override
            public void basarili(List<Parca> parcalar) {
                tumParcalar = parcalar;
                listeyiFiltrele();
            }
        });
    }

    private void listeyiFiltrele() {
        String aranan = edtArama.getText().toString().trim().toLowerCase(Yardimci.TURKCE);
        List<Parca> gosterilecek = new ArrayList<>();
        for (Parca parca : tumParcalar) {
            String metin = (parca.ad + " " + parca.kod).toLowerCase(Yardimci.TURKCE);
            if (aranan.isEmpty() || metin.contains(aranan)) {
                gosterilecek.add(parca);
            }
        }
        adapter.parcalariGoster(gosterilecek);
    }

    // Parçaya dokununca kaç adet kullanıldığı sorulur.
    private void adetSor(Parca parca) {
        if (parca.stokAdedi <= 0) {
            Yardimci.uyar(this, parca.ad + " stokta yok.");
            return;
        }

        EditText kutu = new EditText(this);
        kutu.setInputType(InputType.TYPE_CLASS_NUMBER);
        kutu.setText("1");
        kutu.selectAll();

        new MaterialAlertDialogBuilder(this)
                .setTitle(parca.ad)
                .setMessage("Kaç adet kullanıldı? (stokta " + parca.stokAdedi + ")")
                .setView(Yardimci.kenarliKutu(this, kutu))
                .setPositiveButton("Ekle", (d, w) -> {
                    int adet;
                    try {
                        adet = Integer.parseInt(kutu.getText().toString());
                    } catch (NumberFormatException e) {
                        adet = 0;
                    }
                    if (adet <= 0) {
                        Yardimci.uyar(this, "Adet en az 1 olmalı.");
                        return;
                    }
                    parcaEkle(parca, adet);
                })
                .setNegativeButton("Vazgeç", null)
                .show();
    }

    private void parcaEkle(Parca parca, int adet) {
        // Yavaş bağlantıda cevap gelmeden aynı parçaya tekrar dokunulursa stoktan iki kez düşmesin.
        if (gonderiliyor) {
            return;
        }
        gonderiliyor = true;
        Api.servis().parcaEkle(kayitId, new ParcaKullanIstegi(parca.id, adet)).enqueue(new Cevap<KullanilanParca>(this) {
            @Override
            public void basarili(KullanilanParca eklenen) {
                Toast.makeText(ParcaEkleActivity.this, eklenen.ad + " eklendi.", Toast.LENGTH_SHORT).show();
                finish();
            }

            @Override
            public void basarisiz() {
                gonderiliyor = false;
            }
        });
    }

    // Parça listesi. Stok kritik seviyedeyse kırmızı görünür.
    private class ParcaAdapter extends RecyclerView.Adapter<ParcaAdapter.Satir> {

        private List<Parca> parcalar = new ArrayList<>();

        void parcalariGoster(List<Parca> yeniListe) {
            parcalar = yeniListe;
            notifyDataSetChanged();
        }

        @NonNull
        @Override
        public Satir onCreateViewHolder(@NonNull ViewGroup ebeveyn, int tur) {
            return new Satir(LayoutInflater.from(ebeveyn.getContext()).inflate(R.layout.satir_parca, ebeveyn, false));
        }

        @Override
        public void onBindViewHolder(@NonNull Satir satir, int sira) {
            Parca parca = parcalar.get(sira);
            satir.txtAd.setText(parca.ad);
            satir.txtFiyat.setText((Yardimci.bosMu(parca.kod) ? "" : parca.kod + "  ·  ") + Yardimci.para(parca.birimFiyat));

            satir.txtStok.setText(parca.stokAdedi <= 0 ? "Stokta yok" : "Stok: " + parca.stokAdedi);
            boolean kritik = parca.stokAdedi <= parca.kritikSeviye;
            satir.txtStok.setTextColor(getColor(kritik ? R.color.kirmizi : R.color.yesil));

            satir.itemView.setOnClickListener(v -> adetSor(parca));
        }

        @Override
        public int getItemCount() {
            return parcalar.size();
        }

        class Satir extends RecyclerView.ViewHolder {
            TextView txtAd, txtFiyat, txtStok;

            Satir(View gorunum) {
                super(gorunum);
                txtAd = gorunum.findViewById(R.id.txtAd);
                txtFiyat = gorunum.findViewById(R.id.txtFiyat);
                txtStok = gorunum.findViewById(R.id.txtStok);
            }
        }
    }
}
