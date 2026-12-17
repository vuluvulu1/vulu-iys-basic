package com.vulu.iysmobil.yardimci;

import com.vulu.iysmobil.model.GirisCevabi;
import com.vulu.iysmobil.model.GirisIstegi;
import com.vulu.iysmobil.model.IslemKaydi;
import com.vulu.iysmobil.model.IsletmeBilgisi;
import com.vulu.iysmobil.model.KullanilanParca;
import com.vulu.iysmobil.model.Musteri;
import com.vulu.iysmobil.model.NotIstegi;
import com.vulu.iysmobil.model.Parca;
import com.vulu.iysmobil.model.ParcaKullanIstegi;
import com.vulu.iysmobil.model.ServisKaydi;

import java.util.List;

import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import okhttp3.ResponseBody;
import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.DELETE;
import retrofit2.http.GET;
import retrofit2.http.Header;
import retrofit2.http.Multipart;
import retrofit2.http.POST;
import retrofit2.http.PUT;
import retrofit2.http.Part;
import retrofit2.http.Path;
import retrofit2.http.Query;

// API'nin uygulamada kullanılan adresleri. Retrofit bu arayüzü okuyup istekleri kendisi hazırlar.
// Adresler masaüstü programın kullandığı adreslerle aynıdır (Api/Controllers).
public interface ApiServisi {

    @GET("api/isletme")
    Call<IsletmeBilgisi> isletme();

    @POST("api/kimlik/giris")
    Call<GirisCevabi> girisYap(@Body GirisIstegi istek);

    // Token burada açıkça verilir, çünkü istek giderken telefondaki oturum çoktan silinmiş olur.
    @POST("api/kimlik/cikis")
    Call<Void> cikisYap(@Header("Authorization") String yetki);

    // ---- Servis kayıtları ----

    @GET("api/servis-kayitlari")
    Call<List<ServisKaydi>> kayitlar(@Query("arama") String arama);

    @GET("api/servis-kayitlari/{id}")
    Call<ServisKaydi> kayit(@Path("id") String id);

    @POST("api/servis-kayitlari")
    Call<ServisKaydi> kayitAc(@Body ServisKaydi kayit);

    @PUT("api/servis-kayitlari/{id}")
    Call<Void> kayitGuncelle(@Path("id") String id, @Body ServisKaydi kayit);

    @GET("api/servis-kayitlari/{id}/gecmis")
    Call<List<IslemKaydi>> gecmis(@Path("id") String id);

    @POST("api/servis-kayitlari/{id}/notlar")
    Call<Void> notEkle(@Path("id") String id, @Body NotIstegi istek);

    // Rapor: açıklama, isteğe bağlı yeni durum ve fotoğraflar tek istekte gider.
    // Boş (null) gönderilen alanlar isteğe hiç eklenmez.
    @Multipart
    @POST("api/servis-kayitlari/{id}/raporlar")
    Call<Void> raporEkle(@Path("id") String id,
                         @Part("metin") RequestBody metin,
                         @Part("durum") RequestBody durum,
                         @Part("tur") RequestBody tur,
                         @Part List<MultipartBody.Part> fotograflar);

    @POST("api/servis-kayitlari/{id}/parcalar")
    Call<KullanilanParca> parcaEkle(@Path("id") String id, @Body ParcaKullanIstegi istek);

    @DELETE("api/servis-kayitlari/{id}/parcalar/{satirId}")
    Call<Void> parcaCikar(@Path("id") String id, @Path("satirId") String satirId);

    @GET("api/servis-kayitlari/{id}/kabul-formu")
    Call<ResponseBody> kabulFormu(@Path("id") String id);

    @GET("api/servis-kayitlari/{id}/teslim-formu")
    Call<ResponseBody> teslimFormu(@Path("id") String id);

    // ---- Müşteriler ve stok ----

    @GET("api/musteriler")
    Call<List<Musteri>> musteriler(@Query("arama") String arama);

    @POST("api/musteriler")
    Call<Musteri> musteriEkle(@Body Musteri musteri);

    @GET("api/parcalar")
    Call<List<Parca>> parcalar(@Query("arama") String arama);
}
