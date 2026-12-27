package fr.teamfliyou.tilawa.widgets;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;
import fr.teamfliyou.tilawa.R;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Réglage du widget « Ma sourate » : une voix, puis une sourate. Toucher la sourate valide. */
public class ReglageRaccourci extends Activity {

    private int widget;
    private String qari;
    private final List<Donnees.Sourate> lignes = new ArrayList<>();
    private LinearLayout voix;
    private boolean filtre;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        widget = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0);
        // Sans validation, le système retire le widget qu'on était en train d'ajouter.
        setResult(RESULT_CANCELED, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widget));
        if (widget == 0) {
            finish();
            return;
        }
        qari = etat != null ? etat.getString("qari") : Donnees.prefs(this).getString("qari" + widget, null);

        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setFitsSystemWindows(true);
        page.addView(titre(R.string.w_choisir_voix));
        voix = new LinearLayout(this);
        voix.setPadding(px(12), 0, px(12), 0);
        HorizontalScrollView defile = new HorizontalScrollView(this);
        defile.setHorizontalScrollBarEnabled(false);
        defile.addView(voix);
        page.addView(defile);
        montrerVoix();

        page.addView(titre(R.string.w_choisir));
        EditText cherche = new EditText(this);
        cherche.setHint(R.string.w_chercher);
        cherche.setSingleLine(true);
        cherche.setTextSize(16);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, px(52));
        p.setMargins(px(16), 0, px(16), px(4));
        page.addView(cherche, p);

        Liste adaptateur = new Liste();
        ListView liste = new ListView(this);
        liste.setDivider(null);
        liste.setAdapter(adaptateur);
        liste.setOnItemClickListener((a, v, i, id) -> valider((int) id));
        page.addView(liste, new LinearLayout.LayoutParams(-1, 0, 1));
        cherche.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int a, int b, int d) {}

            @Override
            public void onTextChanged(CharSequence s, int a, int b, int d) {}

            @Override
            public void afterTextChanged(Editable s) {
                filtrer(s.toString());
                adaptateur.notifyDataSetChanged();
            }
        });
        filtrer("");
        setContentView(page);
    }

    @Override
    protected void onSaveInstanceState(Bundle etat) {
        super.onSaveInstanceState(etat);
        etat.putString("qari", qari);
    }

    private void valider(int sourate) {
        SharedPreferences.Editor e = Donnees.prefs(this).edit().putInt("sourate" + widget, sourate);
        if (qari == null) e.remove("qari" + widget);
        else e.putString("qari" + widget, qari);
        e.apply();
        Rendu.raccourcis(this, new int[] { widget });
        setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widget));
        finish();
    }

    private void montrerVoix() {
        voix.removeAllViews();
        Donnees.Qari appli = Donnees.qari(this, Donnees.etat(this).qari);
        if (appli != null) voix.addView(jeton(null, getString(R.string.w_voix_appli), Dessin.portrait(this, appli, 56)));
        for (Donnees.Qari q : Donnees.qaris(this)) voix.addView(jeton(q.cle, q.nom, Dessin.portrait(this, q, 56)));
    }

    private View jeton(String cle, String nom, Bitmap image) {
        boolean on = TextUtils.equals(cle, qari);
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setGravity(Gravity.CENTER_HORIZONTAL);
        v.setPadding(px(6), px(8), px(6), px(8));
        ImageView i = new ImageView(this);
        i.setImageBitmap(image);
        i.setAlpha(on ? 1f : 0.6f);
        v.addView(i, new LinearLayout.LayoutParams(px(56), px(56)));
        TextView t = texte(nom, 12, on ? 0xFFF5CB6B : 0xFFC3CCEA);
        t.setGravity(Gravity.CENTER);
        t.setMaxLines(2);
        t.setPadding(0, px(6), 0, 0);
        v.addView(t, new LinearLayout.LayoutParams(px(84), px(42)));
        v.setSelected(on);
        v.setContentDescription(nom);
        v.setOnClickListener((x) -> {
            qari = cle;
            montrerVoix();
        });
        return v;
    }

    private static String norme(String s) {
        return Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD).replaceAll("[^a-z0-9\u0621-\u064a]", "");
    }

    private void filtrer(String saisie) {
        String brut = saisie.trim(), c = norme(brut);
        filtre = !brut.isEmpty();
        lignes.clear();
        for (Donnees.Sourate s : Donnees.sourates(this)) {
            boolean garde = !filtre || brut.equals(String.valueOf(s.numero)) || (!c.isEmpty() && norme(s.nom + s.francais + s.arabe).contains(c));
            if (garde) lignes.add(s);
        }
    }

    private int px(int dp) {
        return Math.round(dp * getResources().getDisplayMetrics().density);
    }

    private TextView texte(String s, int sp, int couleur) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(couleur);
        return t;
    }

    private TextView titre(int texte) {
        TextView t = texte(getString(texte), 20, 0xFFF4F6FD);
        t.setPadding(px(18), px(18), px(18), px(6));
        return t;
    }

    /** La première ligne, « Reprendre ma lecture », porte le numéro 0. */
    private final class Liste extends BaseAdapter {

        @Override
        public int getCount() {
            return lignes.size() + (filtre ? 0 : 1);
        }

        @Override
        public Donnees.Sourate getItem(int i) {
            return filtre ? lignes.get(i) : i == 0 ? null : lignes.get(i - 1);
        }

        @Override
        public long getItemId(int i) {
            Donnees.Sourate s = getItem(i);
            return s == null ? 0 : s.numero;
        }

        @Override
        public View getView(int i, View ancienne, ViewGroup parent) {
            View v = ancienne != null ? ancienne : getLayoutInflater().inflate(R.layout.w_ligne, parent, false);
            Donnees.Sourate s = getItem(i);
            ImageView numero = v.findViewById(R.id.w_portrait), arabe = v.findViewById(R.id.w_arabe);
            TextView sous = v.findViewById(R.id.w_sous);
            v.setBackground(null);
            numero.setVisibility(s == null ? View.GONE : View.VISIBLE);
            arabe.setVisibility(s == null ? View.GONE : View.VISIBLE);
            sous.setVisibility(s == null ? View.GONE : View.VISIBLE);
            ((TextView) v.findViewById(R.id.w_titre)).setText(s == null ? getString(R.string.w_reprendre) : s.nom);
            if (s == null) return v;
            numero.setImageBitmap(Dessin.numero(ReglageRaccourci.this, s.numero, false, 40));
            arabe.setImageBitmap(Dessin.arabe(ReglageRaccourci.this, s.arabe, 34));
            sous.setText(s.francais + " · " + s.versets + "\u00a0versets");
            return v;
        }
    }
}
