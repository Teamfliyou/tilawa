package fr.teamfliyou.tilawa.widgets;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Ce que les widgets savent : la liste des sourates et des qaris, et le dernier état envoyé par l'application. */
final class Donnees {

    static final class Sourate {

        final int numero, versets;
        final String arabe, nom, francais;

        Sourate(JSONObject o) {
            numero = o.optInt("n");
            versets = o.optInt("v");
            arabe = o.optString("ar");
            nom = o.optString("nom");
            francais = o.optString("fr");
        }
    }

    static final class Qari {

        final String cle, nom, lettre;
        final int teinte;

        Qari(JSONObject o) {
            cle = o.optString("cle");
            nom = o.optString("nom");
            lettre = o.optString("lettre");
            int t = 0xFFB9C8FF;
            try {
                t = Color.parseColor(o.optString("teinte"));
            } catch (IllegalArgumentException ignore) {}
            teinte = t;
        }
    }

    /** État de l'application, relu à chaque dessin. */
    static final class Etat {

        String qari;
        int sourate = 1, verset = 0;
        boolean joue, commence;
        final List<Integer> favoris = new ArrayList<>();
    }

    static final String TOUTES = "toutes", FAVORIS = "favoris", QARIS = "qaris";

    private static List<Sourate> sourates;
    private static List<Qari> qaris;

    private Donnees() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("widgets", Context.MODE_PRIVATE);
    }

    private static synchronized void charger(Context c) {
        if (sourates != null) return;
        List<Sourate> s = new ArrayList<>();
        List<Qari> q = new ArrayList<>();
        try (InputStream in = c.getAssets().open("public/widgets.json")) {
            ByteArrayOutputStream tout = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int n; (n = in.read(b)) > 0; ) tout.write(b, 0, n);
            JSONObject o = new JSONObject(new String(tout.toByteArray(), StandardCharsets.UTF_8));
            JSONArray a = o.getJSONArray("sourates");
            for (int i = 0; i < a.length(); i++) s.add(new Sourate(a.getJSONObject(i)));
            // Une mise à jour du site peut avoir ajouté des qaris depuis l'installation de l'APK.
            String recents = prefs(c).getString("qaris", null);
            a = recents != null ? new JSONArray(recents) : o.getJSONArray("qaris");
            for (int i = 0; i < a.length(); i++) q.add(new Qari(a.getJSONObject(i)));
        } catch (Exception e) {
            Log.e("TilawaWidgets", "Liste des sourates illisible", e);
        }
        sourates = s;
        qaris = q;
    }

    static List<Sourate> sourates(Context c) {
        charger(c);
        return sourates;
    }

    static List<Qari> qaris(Context c) {
        charger(c);
        return qaris;
    }

    static synchronized void retenirQaris(Context c, String json) {
        if (json.equals(prefs(c).getString("qaris", null))) return;
        prefs(c).edit().putString("qaris", json).apply();
        sourates = null;
        qaris = null;
    }

    static Sourate sourate(Context c, int n) {
        List<Sourate> l = sourates(c);
        return n >= 1 && n <= l.size() ? l.get(n - 1) : null;
    }

    static Qari qari(Context c, String cle) {
        List<Qari> l = qaris(c);
        for (Qari q : l) if (q.cle.equals(cle)) return q;
        return l.isEmpty() ? null : l.get(0);
    }

    static Etat etat(Context c) {
        SharedPreferences p = prefs(c);
        Etat e = new Etat();
        try {
            JSONObject o = new JSONObject(p.getString("etat", "{}"));
            e.qari = o.optString("qari", "");
            e.sourate = Math.max(1, Math.min(114, o.optInt("sourate", 1)));
            e.verset = o.optInt("verset", 0);
            e.commence = o.optBoolean("commence");
            // Si le lecteur n'existe plus, plus rien ne joue, quoi que dise le dernier état.
            e.joue = o.optBoolean("joue") && WidgetsPlugin.vivant();
            JSONArray f = o.optJSONArray("favoris");
            for (int i = 0; f != null && i < f.length(); i++) if (sourate(c, f.optInt(i)) != null) e.favoris.add(f.optInt(i));
        } catch (JSONException ignore) {}
        // Voix choisie depuis un widget, pas encore prise en compte par l'application.
        String voulu = p.getString("qariVoulu", null);
        if (voulu != null) e.qari = voulu;
        return e;
    }

    static String mode(Context c, int widget) {
        return prefs(c).getString("mode" + widget, TOUTES);
    }

    /** Sourates montrées par la liste d'un widget. */
    static List<Sourate> liste(Context c, String mode, Etat e) {
        if (!FAVORIS.equals(mode)) return sourates(c);
        List<Sourate> l = new ArrayList<>();
        for (Sourate s : sourates(c)) if (e.favoris.contains(s.numero)) l.add(s);
        return l;
    }
}
