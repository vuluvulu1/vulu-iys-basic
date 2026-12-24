package com.vulu.iysmobil.ekran;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.google.android.material.dialog.MaterialAlertDialogBuilder;

import com.bumptech.glide.Glide;
import com.google.android.material.button.MaterialButton;
import com.vulu.iysmobil.R;
import com.vulu.iysmobil.model.Durumlar;
import com.vulu.iysmobil.model.IslemKaydi;
import com.vulu.iysmobil.model.KullanilanParca;
import com.vulu.iysmobil.model.NotIstegi;
import com.vulu.iysmobil.model.ServisKaydi;
import com.vulu.iysmobil.yardimci.Api;
import com.vulu.iysmobil.yardimci.Cevap;
import com.vulu.iysmobil.yardimci.Fotograflar;
import com.vulu.iysmobil.yardimci.Oturum;
import com.vulu.iysmobil.yardimci.Yardimci;

import java.util.List;

import okhttp3.ResponseBody;

// Bir servis kaydının her şeyi: özet, müşteriyle iletişim, parçalar, fotoğraflı geçmiş
// ve teknisyenin yapacağı işler (rapor, parça, teslim).
public class KayitDetayActivity extends TemelActivity {

    public static final String KAYIT_ID = "kayitId";
    public static final String YENI_ACILDI = "yeniAcildi";

    private String kayitId;
    private ServisKaydi kayit;

    private TextView txtNo, txtDurum, txtCihaz, txtBilgi, txtSorun, txtYapilanBaslik, txtYapilanIslem, txtUcret;
    private LinearLayout kutuParcalar, kutuGecmis;
    private MaterialButton btnForm, btnRapor, btnParca, btnTeslim, btnHazirHaber;
    private View kutuHazir;
    private TextView txtHaberDurumu;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.ekran_kayit_detay);
        geriOkunuGoster("Servis kaydı");

        kayitId = getIntent().getStringExtra(KAYIT_ID);

        txtNo = findViewById(R.id.txtNo);
        txtDurum = findViewById(R.id.txtDurum);
        txtCihaz = findViewById(R.id.txtCihaz);
        txtBilgi = findViewById(R.id.txtBilgi);
        txtSorun = findViewById(R.id.txtSorun);
        txtYapilanBaslik = findViewById(R.id.txtYapilanBaslik);
        txtYapilanIslem = findViewById(R.id.txtYapilanIslem);
        txtUcret = findViewById(R.id.txtUcret);
        kutuParcalar = findViewById(R.id.kutuParcalar);
        kutuGecmis = findViewById(R.id.kutuGecmis);
        btnForm = findViewById(R.id.btnForm);
        btnRapor = findViewById(R.id.btnRapor);
        btnParca = findViewById(R.id.btnParca);
        btnTeslim = findViewById(R.id.btnTeslim);
        kutuHazir = findViewById(R.id.kutuHazir);
        btnHazirHaber = findViewById(R.id.btnHazirHaber);
        txtHaberDurumu = findViewById(R.id.txtHaberDurumu);
        btnHazirHaber.setOnClickListener(v -> whatsAppAc());

        findViewById(R.id.btnAra).setOnClickListener(v -> {
            if (kayit != null) Yardimci.musteriyiAra(this, kayit.musteriTelefon);
        });
        findViewById(R.id.btnWhatsApp).setOnClickListener(v -> whatsAppAc());
        btnForm.setOnClickListener(v -> formuPaylas());
        btnRapor.setOnClickListener(v -> ekraniAc(RaporActivity.class));
        btnParca.setOnClickListener(v -> ekraniAc(ParcaEkleActivity.class));
        btnTeslim.setOnClickListener(v -> ekraniAc(TeslimActivity.class));
    }

    // Rapor, parça ya da teslim ekranından dönünce güncel hali görünsün diye her seferinde yeniden yüklenir.
    @Override
    protected void onResume() {
        super.onResume();
        if (Oturum.girisliMi()) {
            kaydiGetir();
        }
    }

    private void kaydiGetir() {
        Api.servis().kayit(kayitId).enqueue(new Cevap<ServisKaydi>(this) {
            @Override
            public void basarili(ServisKaydi gelen) {
                kayit = gelen;
                kaydiGoster();
                gecmisiGetir();
                yeniKayitIseFormuSor();
            }
        });
    }

    private void kaydiGoster() {
        txtNo.setText(kayit.no);
        txtDurum.setText(kayit.durum);
        txtDurum.setTextColor(Yardimci.durumRengi(this, kayit.durum));
        txtCihaz.setText(kayit.cihaz);

        String bilgi = "Müşteri: " + kayit.musteriAdi + "  ·  " + kayit.musteriTelefon;
        if (!Yardimci.bosMu(kayit.seriNo)) bilgi += "\nSeri no: " + kayit.seriNo;
        if (!Yardimci.bosMu(kayit.aksesuarlar)) bilgi += "\nYanında: " + kayit.aksesuarlar;
        if (!Yardimci.bosMu(kayit.teknisyenAdi)) bilgi += "\nTeknisyen: " + kayit.teknisyenAdi;
        bilgi += "\nAçılış: " + Yardimci.tarih(kayit.acilisTarihi);
        txtBilgi.setText(bilgi);

        txtSorun.setText(kayit.sorun);

        boolean islemVar = !Yardimci.bosMu(kayit.yapilanIslem);
        txtYapilanBaslik.setVisibility(islemVar ? View.VISIBLE : View.GONE);
        txtYapilanIslem.setVisibility(islemVar ? View.VISIBLE : View.GONE);
        txtYapilanIslem.setText(kayit.yapilanIslem);

        parcalariGoster();

        txtUcret.setText("İşçilik: " + Yardimci.para(kayit.iscilikUcreti)
                + "\nParçalar: " + Yardimci.para(kayit.parcaToplami())
                + "\nToplam: " + Yardimci.para(kayit.toplamTutar())
                + (kayit.odendiMi ? "  ·  Ödendi" : "  ·  Ödenmedi"));

        // Kapanmış kayıtta iş yapılmaz; yalnızca teslim formu gönderilebilir.
        boolean teslimEdildi = Durumlar.TESLIM_EDILDI.equals(kayit.durum);
        btnForm.setText(teslimEdildi ? "Teslim formu" : "Kabul formu");
        findViewById(R.id.kutuIsButonlari).setVisibility(kayit.kapaliMi() ? View.GONE : View.VISIBLE);

        // Cihaz hazırsa müşteriye haber verme butonu öne çıkar; haber verilip verilmediği geçmiş gelince yazılır.
        kutuHazir.setVisibility(Durumlar.TAMAMLANDI.equals(kayit.durum) ? View.VISIBLE : View.GONE);
    }

    private void parcalariGoster() {
        kutuParcalar.removeAllViews();
        if (kayit.parcalar.isEmpty()) {
            TextView bos = new TextView(this);
            bos.setText("Parça kullanılmadı.");
            bos.setTextColor(getColor(R.color.soluk_yazi));
            kutuParcalar.addView(bos);
            return;
        }

        for (KullanilanParca parca : kayit.parcalar) {
            TextView satir = new TextView(this);
            satir.setText(parca.adet + " × " + parca.ad + "  —  " + Yardimci.para(parca.tutar()));
            satir.setTextColor(getColor(R.color.yazi));
            satir.setTextSize(15);
            satir.setPadding(0, 8, 0, 8);
            if (!kayit.kapaliMi()) {
                // Yanlış eklenen parça uzun basılarak çıkarılır; stoğa geri döner.
                satir.setOnLongClickListener(v -> {
                    parcaCikarSor(parca);
                    return true;
                });
            }
            kutuParcalar.addView(satir);
        }
    }

    private void parcaCikarSor(KullanilanParca parca) {
        new MaterialAlertDialogBuilder(this)
                .setMessage(parca.ad + " kayıttan çıkarılsın mı? Parça stoğa geri döner.")
                .setPositiveButton("Çıkar", (d, w) ->
                        Api.servis().parcaCikar(kayitId, parca.id).enqueue(new Cevap<Void>(this) {
                            @Override
                            public void basarili(Void sonuc) {
                                kaydiGetir();
                            }
                        }))
                .setNegativeButton("Vazgeç", null)
                .show();
    }

    // ---- Geçmiş (raporlar) ----

    private void gecmisiGetir() {
        Api.servis().gecmis(kayitId).enqueue(new Cevap<List<IslemKaydi>>(this) {
            @Override
            public void basarili(List<IslemKaydi> gecmis) {
                gecmisiGoster(gecmis);
            }
        });
    }

    private void gecmisiGoster(List<IslemKaydi> gecmis) {
        haberDurumunuGoster(gecmis);
        kutuGecmis.removeAllViews();
        LayoutInflater sisirici = LayoutInflater.from(this);
        int resimBoyutu = (int) (80 * getResources().getDisplayMetrics().density);

        for (IslemKaydi satir : gecmis) {
            View gorunum = sisirici.inflate(R.layout.satir_gecmis, kutuGecmis, false);
            ((TextView) gorunum.findViewById(R.id.txtUst)).setText(Yardimci.tarih(satir.tarih) + "  ·  " + satir.kullaniciAdi);
            ((TextView) gorunum.findViewById(R.id.txtAciklama)).setText(satir.aciklama);

            if (satir.fotografIdleri != null && !satir.fotografIdleri.isEmpty()) {
                gorunum.findViewById(R.id.kaydirmaResimler).setVisibility(View.VISIBLE);
                LinearLayout kutuResimler = gorunum.findViewById(R.id.kutuResimler);

                for (String fotografId : satir.fotografIdleri) {
                    ImageView resim = new ImageView(this);
                    LinearLayout.LayoutParams yerlesim = new LinearLayout.LayoutParams(resimBoyutu, resimBoyutu);
                    yerlesim.setMarginEnd(resimBoyutu / 10);
                    resim.setLayoutParams(yerlesim);
                    // Resmin tamamı görünsün (imza gibi geniş resimler kırpılmasın).
                    resim.setScaleType(ImageView.ScaleType.FIT_CENTER);
                    resim.setBackgroundColor(getColor(R.color.kutu));
                    Glide.with(this).load(Fotograflar.apiAdresi(fotografId)).into(resim);

                    resim.setOnClickListener(v -> {
                        Intent buyuk = new Intent(this, FotografActivity.class);
                        buyuk.putExtra(FotografActivity.FOTOGRAF_ID, fotografId);
                        startActivity(buyuk);
                    });
                    kutuResimler.addView(resim);
                }
            }
            kutuGecmis.addView(gorunum);
        }
    }

    // Geçmişte "Müşteri WhatsApp ile bilgilendirildi (Tamamlandı)." notu varsa müşteriye hazır olduğu söylenmiştir.
    // Bu notu hem telefon hem masaüstü aynı metinle yazar. Geçmiş en yeniden eskiye sıralı gelir.
    private void haberDurumunuGoster(List<IslemKaydi> gecmis) {
        String arananNot = "Müşteri WhatsApp ile bilgilendirildi (" + Durumlar.TAMAMLANDI + ")";
        for (IslemKaydi satir : gecmis) {
            if (satir.aciklama != null && satir.aciklama.startsWith(arananNot)) {
                txtHaberDurumu.setText("Müşteriye haber verildi: " + Yardimci.tarih(satir.tarih) + "  ·  " + satir.kullaniciAdi);
                btnHazirHaber.setText("Müşteriye tekrar haber ver");
                return;
            }
        }
        txtHaberDurumu.setText("Müşteriye henüz haber verilmedi.");
        btnHazirHaber.setText("Cihaz hazır: müşteriye haber ver");
    }

    // ---- İletişim ve form ----

    // Durumuna uygun mesajı WhatsApp'ta hazır açar. Mesajı teknisyen gönderir; geçmişe not düşülür.
    private void whatsAppAc() {
        if (kayit == null) return;
        String numara = Yardimci.whatsAppNumarasi(kayit.musteriTelefon);
        if (numara.isEmpty()) {
            Yardimci.uyar(this, "Müşterinin telefon numarası kayıtlı değil ya da geçersiz.");
            return;
        }

        String adres = "https://wa.me/" + numara + "?text=" + Uri.encode(Yardimci.musteriMesaji(kayit));
        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(adres)));

        NotIstegi not = new NotIstegi("Müşteri WhatsApp ile bilgilendirildi (" + kayit.durum + ").");
        Api.servis().notEkle(kayitId, not).enqueue(new Cevap<Void>(this) {
            @Override
            public void basarili(Void sonuc) {
                gecmisiGetir(); // "haber verildi" yazısı ve geçmiş güncellensin
            }
        });
    }

    // Teslim edilmişse teslim formu, değilse kabul formu (QR kodlu) PDF olarak paylaşılır.
    private void formuPaylas() {
        if (kayit == null) return;
        boolean teslim = Durumlar.TESLIM_EDILDI.equals(kayit.durum);
        String dosyaAdi = kayit.no + (teslim ? "-teslim" : "-kabul") + ".pdf";

        btnForm.setEnabled(false);
        (teslim ? Api.servis().teslimFormu(kayitId) : Api.servis().kabulFormu(kayitId))
                .enqueue(new Cevap<ResponseBody>(this) {
                    @Override
                    public void basarili(ResponseBody pdf) {
                        btnForm.setEnabled(true);
                        Yardimci.pdfPaylas(KayitDetayActivity.this, pdf, dosyaAdi);
                    }

                    @Override
                    public void basarisiz() {
                        btnForm.setEnabled(true);
                    }
                });
    }

    // Kayıt az önce açıldıysa kabul formunun müşteriye gönderilmesi önerilir (bir kere).
    private void yeniKayitIseFormuSor() {
        if (!getIntent().getBooleanExtra(YENI_ACILDI, false)) {
            return;
        }
        getIntent().removeExtra(YENI_ACILDI);

        new MaterialAlertDialogBuilder(this)
                .setTitle("Kayıt açıldı: " + kayit.no)
                .setMessage("Kabul formu (QR kodlu) müşteriye gönderilsin mi?")
                .setPositiveButton("Gönder", (d, w) -> formuPaylas())
                .setNegativeButton("Şimdi değil", null)
                .show();
    }

    private void ekraniAc(Class<?> ekran) {
        Intent ac = new Intent(this, ekran);
        ac.putExtra(KAYIT_ID, kayitId);
        startActivity(ac);
    }
}
