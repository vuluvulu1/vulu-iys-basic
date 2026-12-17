package com.vulu.iysmobil.ekran;

import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.ServisKaydi;
import com.vulu.iysmobil.yardimci.Yardimci;

import java.util.ArrayList;
import java.util.List;

// Ana ekrandaki kayıt listesini doldurur. Bir satıra dokununca kaydın detayı açılır.
public class KayitAdapter extends RecyclerView.Adapter<KayitAdapter.Satir> {

    private List<ServisKaydi> kayitlar = new ArrayList<>();

    public void kayitlariGoster(List<ServisKaydi> yeniListe) {
        kayitlar = yeniListe;
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public Satir onCreateViewHolder(@NonNull ViewGroup ebeveyn, int tur) {
        View gorunum = LayoutInflater.from(ebeveyn.getContext()).inflate(R.layout.satir_kayit, ebeveyn, false);
        return new Satir(gorunum);
    }

    @Override
    public void onBindViewHolder(@NonNull Satir satir, int sira) {
        ServisKaydi kayit = kayitlar.get(sira);
        satir.txtNo.setText(kayit.no + "  ·  " + Yardimci.tarih(kayit.acilisTarihi));
        satir.txtDurum.setText(kayit.durum);
        satir.txtDurum.setTextColor(Yardimci.durumRengi(satir.itemView.getContext(), kayit.durum));
        satir.txtCihaz.setText(kayit.cihaz);
        satir.txtMusteri.setText(kayit.musteriAdi + "  ·  " + kayit.musteriTelefon);

        satir.itemView.setOnClickListener(v -> {
            Intent detay = new Intent(v.getContext(), KayitDetayActivity.class);
            detay.putExtra(KayitDetayActivity.KAYIT_ID, kayit.id);
            v.getContext().startActivity(detay);
        });
    }

    @Override
    public int getItemCount() {
        return kayitlar.size();
    }

    static class Satir extends RecyclerView.ViewHolder {
        TextView txtNo, txtDurum, txtCihaz, txtMusteri;

        Satir(View gorunum) {
            super(gorunum);
            txtNo = gorunum.findViewById(R.id.txtNo);
            txtDurum = gorunum.findViewById(R.id.txtDurum);
            txtCihaz = gorunum.findViewById(R.id.txtCihaz);
            txtMusteri = gorunum.findViewById(R.id.txtMusteri);
        }
    }
}
