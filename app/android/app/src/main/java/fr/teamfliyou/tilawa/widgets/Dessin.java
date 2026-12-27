package fr.teamfliyou.tilawa.widgets;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.util.LruCache;
import java.io.InputStream;

/** Images que les widgets ne savent pas dessiner seuls : étoile à huit branches et arabe en police Amiri. */
final class Dessin {

    private static final LruCache<String, Bitmap> GARDE = new LruCache<>(60);
    private static Typeface amiri;

    private Dessin() {}

    private static synchronized Typeface amiri(Context c) {
        if (amiri == null) amiri = Typeface.createFromAsset(c.getAssets(), "widget/amiri.ttf");
        return amiri;
    }

    private static int px(Context c, float dp) {
        return Math.round(dp * c.getResources().getDisplayMetrics().density);
    }

    private static Path etoile(float t) {
        Path p = new Path();
        for (int i = 0; i < 16; i++) {
            double a = (i * Math.PI) / 8, r = (t / 2) * (i % 2 == 0 ? 1 : 0.765);
            float x = (float) (t / 2 + r * Math.sin(a)), y = (float) (t / 2 - r * Math.cos(a));
            if (i == 0) p.moveTo(x, y);
            else p.lineTo(x, y);
        }
        p.close();
        return p;
    }

    /** Portrait du qari dans l'étoile ; sa lettre arabe s'il n'y a pas de photo. */
    static Bitmap portrait(Context c, Donnees.Qari q, int dp) {
        String cle = "p" + q.cle + dp;
        Bitmap b = GARDE.get(cle);
        if (b != null) return b;
        int t = px(c, dp);
        b = Bitmap.createBitmap(t, t, Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        p.setColor(q.teinte);
        k.drawPath(etoile(t), p);
        Bitmap photo = null;
        try (InputStream in = c.getAssets().open("public/qaris/" + q.cle + ".webp")) {
            photo = BitmapFactory.decodeStream(in);
        } catch (Exception pasDePhoto) {
            // La lettre prend le relais.
        }
        if (photo != null) {
            BitmapShader s = new BitmapShader(photo, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
            Matrix m = new Matrix();
            float e = (float) t / Math.min(photo.getWidth(), photo.getHeight());
            m.setScale(e, e);
            s.setLocalMatrix(m);
            p.setShader(s);
            k.drawPath(etoile(t), p);
        } else {
            p.setColor(0xFF0E1736);
            p.setTypeface(amiri(c));
            p.setTextSize(t * 0.46f);
            centrer(k, p, q.lettre, t);
        }
        GARDE.put(cle, b);
        return b;
    }

    /** Numéro de sourate dans l'étoile, dorée pour la sourate en cours. */
    static Bitmap numero(Context c, int n, boolean ici, int dp) {
        String cle = "n" + n + ici + dp;
        Bitmap b = GARDE.get(cle);
        if (b != null) return b;
        int t = px(c, dp);
        b = Bitmap.createBitmap(t, t, Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float bord = px(c, 1.2f);
        p.setColor(ici ? 0xFFF5CB6B : 0x80C9D5FF);
        p.setStyle(ici ? Paint.Style.FILL : Paint.Style.STROKE);
        p.setStrokeWidth(bord);
        k.save();
        k.translate(bord, bord);
        k.drawPath(etoile(t - 2 * bord), p);
        k.restore();
        p.setStyle(Paint.Style.FILL);
        p.setColor(ici ? 0xFF0E1736 : 0xFFEEF1FB);
        p.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        p.setTextSize(t * 0.31f);
        centrer(k, p, String.valueOf(n), t);
        GARDE.put(cle, b);
        return b;
    }

    private static void centrer(Canvas k, Paint p, String s, int t) {
        android.graphics.Rect r = new android.graphics.Rect();
        p.getTextBounds(s, 0, s.length(), r);
        k.drawText(s, t / 2f - r.exactCenterX(), t / 2f - r.exactCenterY(), p);
    }

    /** Nom arabe d'une sourate, en Amiri comme dans l'application. */
    static Bitmap arabe(Context c, String texte, int dp) {
        String cle = "a" + texte + dp;
        Bitmap b = GARDE.get(cle);
        if (b != null) return b;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(amiri(c));
        p.setColor(0xFFEEF1FB);
        int h = px(c, dp);
        p.setTextSize(h * 0.66f);
        Paint.FontMetrics f = p.getFontMetrics();
        int l = Math.max(1, (int) Math.ceil(p.measureText(texte)) + px(c, 4));
        b = Bitmap.createBitmap(l, h, Bitmap.Config.ARGB_8888);
        new Canvas(b).drawText(texte, px(c, 2), (h - f.ascent - f.descent) / 2, p);
        GARDE.put(cle, b);
        return b;
    }
}
