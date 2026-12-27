package fr.teamfliyou.tilawa.widgets;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import fr.teamfliyou.tilawa.MainActivity;

/**
 * Reçoit les touches des widgets, sans rien afficher.
 * Le son est joué par la page de l'application : si une écoute est déjà ouverte, la commande part en
 * arrière-plan ; sinon il faut ouvrir l'application, ce qu'Android n'autorise que depuis une activité.
 */
public class Porte extends Activity {

    static final String ACTION = "tilawa.action", SOURATE = "tilawa.sourate", QARI = "tilawa.qari", NUMERO = "tilawa.numero";

    static Intent remplir(Intent i, String action, int sourate, String qari) {
        i.putExtra(ACTION, action);
        if (sourate > 0) i.putExtra(SOURATE, sourate);
        if (qari != null) i.putExtra(QARI, qari);
        return i;
    }

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        Intent i = getIntent();
        String action = i.getStringExtra(ACTION), qari = i.getStringExtra(QARI);
        int sourate = i.getIntExtra(SOURATE, 0);
        if ("qari".equals(action) && qari != null) voix(this, qari);
        else if (action != null) {
            if ("afficher".equals(action) || !WidgetsPlugin.commander(action, sourate, qari)) {
                Intent ouvrir = remplir(new Intent(this, MainActivity.class), action, sourate, qari);
                ouvrir.putExtra(NUMERO, System.currentTimeMillis()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(ouvrir);
            }
        }
        finish();
        overridePendingTransition(0, 0);
    }

    /** Changer de voix n'ouvre pas l'application : elle l'apprendra tout de suite si elle tourne, sinon à son démarrage. */
    private static void voix(Context c, String qari) {
        Donnees.prefs(c).edit().putString("qariVoulu", qari).apply();
        WidgetsPlugin.voix(qari);
        for (int id : Rendu.ids(c, WidgetSourates.class)) WidgetSourates.mode(c, id, Donnees.TOUTES);
        Rendu.tout(c);
    }
}
