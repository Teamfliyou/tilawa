package fr.teamfliyou.tilawa.widgets;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import fr.teamfliyou.tilawa.R;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Dessine les trois widgets à partir de {@link Donnees}. */
final class Rendu {

    /** Sourates proposées en attendant que l'utilisateur ait des favoris. */
    private static final int[] SUGGESTIONS = { 18, 36, 67 };
    private static final int[] PUCES = { R.id.w_puce1, R.id.w_puce2, R.id.w_puce3 };

    /** Une mise en page et la place minimale qu'il lui faut, en dp ; de la plus petite à la plus grande. */
    private static final int[][] LECTEUR = {
        { 110, 40, R.layout.w_mini },
        { 110, 110, R.layout.w_carte },
        { 245, 40, R.layout.w_barre },
        { 245, 118, R.layout.w_grand },
        { 245, 172, R.layout.w_tres_grand }
    };
    private static final int[][] RACCOURCI = {
        { 40, 40, R.layout.w_icone },
        { 110, 40, R.layout.w_mini },
        { 110, 110, R.layout.w_carte_sourate }
    };

    private Rendu() {}

    static int[] ids(Context c, Class<?> type) {
        return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, type));
    }

    static void tout(Context c) {
        lecteurs(c, ids(c, WidgetLecteur.class));
        raccourcis(c, ids(c, WidgetRaccourci.class));
        sourates(c, ids(c, WidgetSourates.class));
        listes(c);
    }

    /** Seul le verset ou l'état de lecture a changé : les listes ne bougent pas. */
    static void lecture(Context c) {
        lecteurs(c, ids(c, WidgetLecteur.class));
        raccourcis(c, ids(c, WidgetRaccourci.class));
        Donnees.Etat e = Donnees.etat(c);
        for (int id : ids(c, WidgetSourates.class)) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_sourates);
            tete(c, v, e);
            AppWidgetManager.getInstance(c).partiallyUpdateAppWidget(id, v);
        }
    }

    @SuppressWarnings("deprecation")
    static void listes(Context c) {
        int[] ids = ids(c, WidgetSourates.class);
        if (ids.length > 0) AppWidgetManager.getInstance(c).notifyAppWidgetViewDataChanged(ids, R.id.w_liste);
    }

    // --- Lecteur ---

    static void lecteurs(Context c, int[] ids) {
        if (ids.length == 0) return;
        Donnees.Etat e = Donnees.etat(c);
        for (int id : ids) poser(c, id, LECTEUR, (mise) -> lecteur(c, mise, e));
    }

    private static RemoteViews lecteur(Context c, int mise, Donnees.Etat e) {
        RemoteViews v = new RemoteViews(c.getPackageName(), mise);
        tete(c, v, e);
        Donnees.Sourate s = Donnees.sourate(c, e.sourate);
        if (s == null) return v;
        if (mise == R.layout.w_grand || mise == R.layout.w_tres_grand) v.setImageViewBitmap(R.id.w_arabe, Dessin.arabe(c, s.arabe, 40));
        v.setProgressBar(R.id.w_avance, Math.max(1, s.versets), Math.min(e.verset, s.versets), false);
        v.setOnClickPendingIntent(R.id.w_precedent, porte(c, "precedent", 0, null));
        v.setOnClickPendingIntent(R.id.w_suivant, porte(c, "suivant", 0, null));
        if (mise == R.layout.w_tres_grand) {
            List<Integer> choix = new ArrayList<>(e.favoris.subList(0, Math.min(PUCES.length, e.favoris.size())));
            for (int n : SUGGESTIONS) if (choix.size() < PUCES.length && !choix.contains(n)) choix.add(n);
            for (int i = 0; i < PUCES.length; i++) {
                Donnees.Sourate x = Donnees.sourate(c, choix.get(i));
                if (x == null) continue;
                v.setTextViewText(PUCES[i], x.nom);
                v.setOnClickPendingIntent(PUCES[i], porte(c, "ouvrir", x.numero, null));
            }
        }
        return v;
    }

    /** Ce que tous les widgets partagent : titre, verset, qari, bouton de lecture. */
    private static void tete(Context c, RemoteViews v, Donnees.Etat e) {
        Donnees.Sourate s = Donnees.sourate(c, e.sourate);
        Donnees.Qari q = Donnees.qari(c, e.qari);
        PendingIntent ouvrir = porte(c, "afficher", 0, null);
        v.setOnClickPendingIntent(android.R.id.background, ouvrir);
        if (s == null || q == null) return;
        v.setTextViewText(R.id.w_titre, s.nom);
        v.setTextViewText(R.id.w_sous, e.verset > 0 ? "Verset " + e.verset + " sur " + s.versets : s.francais);
        v.setTextViewText(R.id.w_qari, q.nom);
        v.setImageViewBitmap(R.id.w_portrait, Dessin.portrait(c, q, 56));
        jouer(c, v, e.joue);
        v.setOnClickPendingIntent(R.id.w_jouer, porte(c, "basculer", 0, null));
    }

    private static void jouer(Context c, RemoteViews v, boolean joue) {
        v.setImageViewResource(R.id.w_jouer, joue ? R.drawable.w_pause : R.drawable.w_lire);
        v.setContentDescription(R.id.w_jouer, c.getString(joue ? R.string.w_pause : R.string.w_lire));
    }

    // --- Toutes les sourates ---

    @SuppressWarnings("deprecation")
    static void sourates(Context c, int[] ids) {
        if (ids.length == 0) return;
        Donnees.Etat e = Donnees.etat(c);
        Donnees.Qari q = Donnees.qari(c, e.qari);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_sourates);
            tete(c, v, e);
            String mode = Donnees.mode(c, id);
            puce(c, v, id, R.id.w_toutes, Donnees.TOUTES, mode);
            puce(c, v, id, R.id.w_favoris, Donnees.FAVORIS, mode);
            puce(c, v, id, R.id.w_voix, Donnees.QARIS, mode);
            if (q != null) {
                v.setTextViewText(R.id.w_voix, q.nom);
                v.setContentDescription(R.id.w_voix, c.getString(R.string.w_changer) + ", " + q.nom);
            }
            Intent liste = new Intent(c, ListeService.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
            liste.setData(Uri.parse("tilawa://liste/" + id));
            v.setRemoteAdapter(R.id.w_liste, liste);
            v.setEmptyView(R.id.w_liste, R.id.w_vide);
            // Le système complète cet Intent avec la ligne touchée : il doit être modifiable.
            int modifiable = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;
            Intent modele = new Intent(c, Porte.class).setData(Uri.parse("tilawa://ligne")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            v.setPendingIntentTemplate(R.id.w_liste, PendingIntent.getActivity(c, 0, modele, PendingIntent.FLAG_UPDATE_CURRENT | modifiable));
            AppWidgetManager.getInstance(c).updateAppWidget(id, v);
        }
    }

    private static void puce(Context c, RemoteViews v, int widget, int vue, String mode, String actuel) {
        boolean on = mode.equals(actuel);
        v.setInt(vue, "setBackgroundResource", on ? R.drawable.w_puce_on : R.drawable.w_puce);
        v.setTextColor(vue, on ? 0xFF0E1736 : 0xFFEEF1FB);
        // Toucher de nouveau « voix » referme la liste des récitateurs.
        String cible = on && Donnees.QARIS.equals(mode) ? Donnees.TOUTES : mode;
        Intent i = new Intent(c, WidgetSourates.class).setAction(WidgetSourates.MODE).setData(Uri.parse("tilawa://mode/" + widget + "/" + cible));
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widget).putExtra("mode", cible);
        v.setOnClickPendingIntent(vue, PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }

    // --- Ma sourate ---

    static void raccourcis(Context c, int[] ids) {
        if (ids.length == 0) return;
        Donnees.Etat e = Donnees.etat(c);
        SharedPreferences p = Donnees.prefs(c);
        for (int id : ids) {
            int n = p.getInt("sourate" + id, 0);
            String cle = p.getString("qari" + id, null);
            poser(c, id, RACCOURCI, (mise) -> raccourci(c, mise, e, n, cle));
        }
    }

    /** `n` vaut 0 pour « reprendre ma lecture » ; `cle` est null pour la voix choisie dans l'application. */
    private static RemoteViews raccourci(Context c, int mise, Donnees.Etat e, int n, String cle) {
        RemoteViews v = new RemoteViews(c.getPackageName(), mise);
        Donnees.Sourate s = Donnees.sourate(c, n == 0 ? e.sourate : n);
        Donnees.Qari q = Donnees.qari(c, cle == null ? e.qari : cle);
        if (s == null || q == null) return v;
        boolean ici = s.numero == e.sourate && q.cle.equals(e.qari), joue = ici && e.joue;
        v.setTextViewText(R.id.w_titre, s.nom);
        v.setTextViewText(R.id.w_sous, q.nom);
        v.setTextViewText(R.id.w_qari, q.nom);
        v.setImageViewBitmap(R.id.w_portrait, Dessin.portrait(c, q, 56));
        PendingIntent lancer = ici ? porte(c, "basculer", 0, null) : porte(c, "ouvrir", s.numero, q.cle);
        if (mise == R.layout.w_icone) {
            v.setImageViewResource(R.id.w_badge, joue ? R.drawable.w_pause : R.drawable.w_lire);
            v.setContentDescription(R.id.w_textes, s.nom + ", " + q.nom);
            v.setOnClickPendingIntent(R.id.w_textes, lancer);
        } else {
            jouer(c, v, joue);
            v.setOnClickPendingIntent(R.id.w_jouer, lancer);
            v.setOnClickPendingIntent(android.R.id.background, lancer);
        }
        return v;
    }

    // --- Outils ---

    private interface Mise {
        RemoteViews faire(int mise);
    }

    /** Android 12 choisit lui-même parmi toutes les tailles ; avant, on choisit d'après la place donnée. */
    private static void poser(Context c, int id, int[][] tailles, Mise mise) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> vues = new LinkedHashMap<>();
            for (int[] t : tailles) vues.put(new SizeF(t[0], t[1]), mise.faire(t[2]));
            m.updateAppWidget(id, new RemoteViews(vues));
            return;
        }
        Bundle o = m.getAppWidgetOptions(id);
        int l = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0), h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        int choix = l == 0 ? tailles[tailles.length - 1][2] : tailles[0][2];
        if (l > 0) for (int[] t : tailles) if (t[0] <= l && t[1] <= h) choix = t[2];
        m.updateAppWidget(id, mise.faire(choix));
    }

    static PendingIntent porte(Context c, String action, int sourate, String qari) {
        Intent i = Porte.remplir(new Intent(c, Porte.class), action, sourate, qari);
        // L'adresse rend chaque commande unique : Android ne compare pas les extras.
        i.setData(Uri.parse("tilawa://" + action + "/" + sourate + "/" + qari)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
