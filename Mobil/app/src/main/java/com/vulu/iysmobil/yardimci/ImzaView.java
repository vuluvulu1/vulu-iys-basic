package com.vulu.iysmobil.yardimci;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.util.AttributeSet;
import android.view.MotionEvent;
import android.view.View;

import java.io.ByteArrayOutputStream;

// Müşterinin parmağıyla imza attığı beyaz alan.
// Parmak ekrana değdikçe çizgi (Path) uzar; imza PNG resmi olarak alınıp API'ye gönderilir.
public class ImzaView extends View {

    private final Path cizgi = new Path();
    private final Paint kalem = new Paint();
    private boolean bos = true;

    public ImzaView(Context context, AttributeSet ozellikler) {
        super(context, ozellikler);
        kalem.setColor(Color.BLACK);
        kalem.setStyle(Paint.Style.STROKE);
        kalem.setStrokeWidth(6f);
        kalem.setStrokeCap(Paint.Cap.ROUND);
        kalem.setStrokeJoin(Paint.Join.ROUND);
        kalem.setAntiAlias(true);
        setBackgroundColor(Color.WHITE);
    }

    @Override
    protected void onDraw(Canvas tuval) {
        super.onDraw(tuval);
        tuval.drawPath(cizgi, kalem);
    }

    @Override
    public boolean onTouchEvent(MotionEvent olay) {
        float x = olay.getX();
        float y = olay.getY();

        if (olay.getAction() == MotionEvent.ACTION_DOWN) {
            // İmza atılırken sayfanın kaymasın.
            getParent().requestDisallowInterceptTouchEvent(true);
            cizgi.moveTo(x, y);
            bos = false;
        } else if (olay.getAction() == MotionEvent.ACTION_MOVE) {
            cizgi.lineTo(x, y);
        } else if (olay.getAction() == MotionEvent.ACTION_UP) {
            cizgi.lineTo(x, y);
            performClick();
        }
        invalidate(); // ekranı yeniden çiz
        return true;
    }

    @Override
    public boolean performClick() {
        return super.performClick();
    }

    public boolean bosMu() {
        return bos;
    }

    public void temizle() {
        cizgi.reset();
        bos = true;
        invalidate();
    }

    // İmzayı beyaz zeminli PNG olarak verir.
    public byte[] pngOlarakAl() {
        Bitmap resim = Bitmap.createBitmap(getWidth(), getHeight(), Bitmap.Config.ARGB_8888);
        Canvas tuval = new Canvas(resim);
        tuval.drawColor(Color.WHITE);
        tuval.drawPath(cizgi, kalem);

        ByteArrayOutputStream cikti = new ByteArrayOutputStream();
        resim.compress(Bitmap.CompressFormat.PNG, 100, cikti);
        return cikti.toByteArray();
    }
}
