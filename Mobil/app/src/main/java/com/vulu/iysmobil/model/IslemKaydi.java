package com.vulu.iysmobil.model;

import java.util.ArrayList;
import java.util.List;

// Servis kaydının geçmişindeki bir satır (rapor): kim, ne zaman, ne yaptı, hangi fotoğraflar.
public class IslemKaydi {
    public String id;
    public String tarih;
    public String kullaniciAdi;
    public String aciklama;
    public List<String> fotografIdleri = new ArrayList<>();
}
