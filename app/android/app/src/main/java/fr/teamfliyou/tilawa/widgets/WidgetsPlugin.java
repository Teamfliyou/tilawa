package fr.teamfliyou.tilawa.widgets;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Le pont entre l'application (app/src/widgets.ts) et les widgets. */
@CapacitorPlugin(name = "Widgets")
public class WidgetsPlugin extends Plugin {

    private static volatile WidgetsPlugin actuel;

    /** Vrai dès qu'une écoute a commencé : le service audio garde alors l'application en vie, même en pause. */
    private volatile boolean ecoute;

    static boolean vivant() {
        return actuel != null;
    }

    /** Envoie une commande à l'application sans l'afficher. Faux s'il faut l'ouvrir. */
    static boolean commander(String action, int sourate, String qari) {
        WidgetsPlugin p = actuel;
        if (p == null || !p.ecoute) return false;
        p.envoyer(action, sourate, qari, false);
        return true;
    }

    static void voix(String qari) {
        WidgetsPlugin p = actuel;
        if (p != null) p.envoyer("qari", 0, qari, false);
    }

    private void envoyer(String action, int sourate, String qari, boolean visible) {
        JSObject o = new JSObject().put("action", action).put("visible", visible);
        if (sourate > 0) o.put("sourate", sourate);
        if (qari != null) o.put("qari", qari);
        // Gardée jusqu'à ce que la page soit prête à l'écouter.
        notifyListeners("commande", o, true);
    }

    @Override
    public void load() {
        actuel = this;
    }

    /** Appelée aussi au tout premier lancement. */
    @Override
    protected void handleOnNewIntent(Intent i) {
        super.handleOnNewIntent(i);
        String action = i.getStringExtra(Porte.ACTION);
        long numero = i.getLongExtra(Porte.NUMERO, 0);
        SharedPreferences p = Donnees.prefs(getContext());
        // Android redonne l'ancien Intent quand on revient par les applications récentes : on ne relance rien.
        if (action == null || numero <= p.getLong("dernierNumero", 0)) return;
        p.edit().putLong("dernierNumero", numero).apply();
        envoyer(action, i.getIntExtra(Porte.SOURATE, 0), i.getStringExtra(Porte.QARI), true);
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (actuel != this) return;
        actuel = null;
        Rendu.tout(getContext());
    }

    /** Au démarrage : reçoit la liste des qaris et rend la voix choisie depuis un widget entre-temps. */
    @PluginMethod
    public void preparer(PluginCall call) {
        JSArray qaris = call.getArray("qaris");
        if (qaris != null) Donnees.retenirQaris(getContext(), qaris.toString());
        long version = 0;
        try {
            version = PackageInfoCompat.getLongVersionCode(getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0));
        } catch (PackageManager.NameNotFoundException ignore) {}
        call.resolve(new JSObject().put("version", version).put("qari", Donnees.prefs(getContext()).getString("qariVoulu", null)));
    }

    @PluginMethod
    public void publier(PluginCall call) {
        Context c = getContext();
        Donnees.Etat avant = Donnees.etat(c);
        SharedPreferences p = Donnees.prefs(c);
        SharedPreferences.Editor e = p.edit().putString("etat", call.getData().toString());
        String voulu = p.getString("qariVoulu", null);
        if (voulu != null && voulu.equals(call.getString("qari"))) e.remove("qariVoulu");
        e.apply();
        if (Boolean.TRUE.equals(call.getBoolean("joue"))) ecoute = true;
        Donnees.Etat apres = Donnees.etat(c);
        if (avant.sourate == apres.sourate && avant.favoris.equals(apres.favoris) && apres.qari.equals(avant.qari)) Rendu.lecture(c);
        else Rendu.tout(c);
        call.resolve();
    }

    /** Propose au téléphone d'ajouter un widget à l'écran d'accueil. */
    @PluginMethod
    public void epingler(PluginCall call) {
        String genre = call.getString("genre", "lecteur");
        Class<?> type = "sourates".equals(genre) ? WidgetSourates.class : "raccourci".equals(genre) ? WidgetRaccourci.class : WidgetLecteur.class;
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        boolean ok = m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(getContext(), type), null, null);
        call.resolve(new JSObject().put("ok", ok));
    }
}
