package com.vulu.iysmobil.yardimci;

import android.os.Handler;
import android.os.Looper;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

// Ekranı dondurabilecek işleri (fotoğraf küçültme, imzayı dosyaya yazma) arka planda yapar.
// Ekrandaki görünümlere yalnızca ana iş parçacığından dokunulabilir; iş bitince sonuç anaEkranda(...) ile oraya döner.
// Kullanımı:
//   ArkaPlan.calistir(() -> {
//       boolean oldu = Fotograflar.kucult(dosya);           // arka planda
//       ArkaPlan.anaEkranda(() -> kucukResimEkle(dosya));    // ekranda
//   });
public class ArkaPlan {

    // Tek bir işçi yeter: fotoğraflar sırayla küçültülür, telefonun belleği zorlanmaz.
    private static final ExecutorService isci = Executors.newSingleThreadExecutor();
    private static final Handler anaIsParcacigi = new Handler(Looper.getMainLooper());

    public static void calistir(Runnable is) {
        isci.execute(is);
    }

    public static void anaEkranda(Runnable is) {
        anaIsParcacigi.post(is);
    }
}
