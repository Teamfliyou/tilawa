package fr.teamfliyou.tilawa.widgets;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import fr.teamfliyou.tilawa.R;

/** Les 114 sourates, les favoris et le choix de la voix. */
public class WidgetSourates extends AppWidgetProvider {

    static final String MODE = "fr.teamfliyou.tilawa.MODE";

    static void mode(Context c, int id, String mode) {
        Donnees.prefs(c).edit().putString("mode" + id, mode).apply();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onReceive(Context c, Intent i) {
        if (!MODE.equals(i.getAction())) {
            super.onReceive(c, i);
            return;
        }
        int id = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0);
        String mode = i.getStringExtra("mode");
        if (id == 0 || mode == null) return;
        mode(c, id, mode);
        Rendu.sourates(c, new int[] { id });
        AppWidgetManager.getInstance(c).notifyAppWidgetViewDataChanged(id, R.id.w_liste);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        Rendu.sourates(c, ids);
    }

    @Override
    public void onDeleted(Context c, int[] ids) {
        SharedPreferences.Editor e = Donnees.prefs(c).edit();
        for (int id : ids) e.remove("mode" + id);
        e.apply();
    }
}
