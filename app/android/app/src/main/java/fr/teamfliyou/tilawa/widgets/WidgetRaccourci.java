package fr.teamfliyou.tilawa.widgets;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;

/** Une sourate et une voix choisies une fois, lancées d'un geste. */
public class WidgetRaccourci extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        Rendu.raccourcis(c, ids);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        Rendu.raccourcis(c, new int[] { id });
    }

    @Override
    public void onDeleted(Context c, int[] ids) {
        SharedPreferences.Editor e = Donnees.prefs(c).edit();
        for (int id : ids) e.remove("sourate" + id).remove("qari" + id);
        e.apply();
    }
}
