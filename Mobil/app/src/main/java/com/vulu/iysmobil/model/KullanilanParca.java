package com.vulu.iysmobil.model;

// Servis kaydında kullanılan parça. Fiyatı, parçanın kayda eklendiği andaki fiyattır.
public class KullanilanParca {
    public String id;
    public String parcaId;
    public String ad;
    public int adet;
    public double birimFiyat;

    public double tutar() {
        return adet * birimFiyat;
    }
}
