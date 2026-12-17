package com.vulu.iysmobil.model;

import java.util.ArrayList;
import java.util.List;

// Bir cihazın servis kaydı. Masaüstündeki ServisKaydi sınıfının Java karşılığı.
public class ServisKaydi {
    public String id = "";
    public String no = "";
    public String musteriId = "";
    public String musteriAdi = "";
    public String musteriTelefon = "";
    public String teknisyenId = "";
    public String teknisyenAdi = "";
    public String cihaz = "";
    public String seriNo = "";
    public String sorun = "";
    public String aksesuarlar = "";
    public String yapilanIslem = "";
    public String durum = Durumlar.BEKLEMEDE;
    public double iscilikUcreti;
    public boolean odendiMi;
    public List<KullanilanParca> parcalar = new ArrayList<>();
    public String acilisTarihi;

    public double parcaToplami() {
        double toplam = 0;
        for (KullanilanParca parca : parcalar) {
            toplam += parca.tutar();
        }
        return toplam;
    }

    public double toplamTutar() {
        return iscilikUcreti + parcaToplami();
    }

    // Teslim edilmiş ya da iptal edilmiş kayıtta artık iş yapılmaz.
    public boolean kapaliMi() {
        return durum.equals(Durumlar.TESLIM_EDILDI) || durum.equals(Durumlar.IPTAL_EDILDI);
    }
}
