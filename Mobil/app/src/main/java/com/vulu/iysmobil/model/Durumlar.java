package com.vulu.iysmobil.model;

// Servis kaydının alabileceği durumlar. Yazılışları API'dekiyle birebir aynı olmalıdır.
public class Durumlar {
    public static final String BEKLEMEDE = "Beklemede";
    public static final String DEVAM_EDIYOR = "Devam ediyor";
    public static final String TAMAMLANDI = "Tamamlandı";
    public static final String TESLIM_EDILDI = "Teslim edildi";
    public static final String IPTAL_EDILDI = "İptal edildi";

    // Rapor ekranında teknisyenin seçebileceği durumlar. "Teslim edildi" ayrı ekrandan yapılır.
    public static final String[] RAPORDA_SECILEBILEN = {BEKLEMEDE, DEVAM_EDIYOR, TAMAMLANDI, IPTAL_EDILDI};
}
