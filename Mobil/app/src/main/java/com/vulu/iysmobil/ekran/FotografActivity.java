package com.vulu.iysmobil.ekran;

import android.os.Bundle;
import android.widget.ImageView;

import com.bumptech.glide.Glide;
import com.vulu.iysmobil.R;
import com.vulu.iysmobil.yardimci.Fotograflar;

// Geçmişteki bir fotoğrafı tam ekran gösterir. Dokununca kapanır.
public class FotografActivity extends TemelActivity {

    public static final String FOTOGRAF_ID = "fotografId";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.ekran_fotograf);
        geriOkunuGoster("Fotoğraf");

        ImageView resim = findViewById(R.id.resim);
        String fotografId = getIntent().getStringExtra(FOTOGRAF_ID);
        Glide.with(this).load(Fotograflar.apiAdresi(fotografId)).into(resim);
        resim.setOnClickListener(v -> finish());
    }
}
