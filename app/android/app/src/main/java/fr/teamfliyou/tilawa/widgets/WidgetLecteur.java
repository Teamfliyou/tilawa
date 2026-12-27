package fr.teamfliyou.tilawa.widgets;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** La sourate en cours, du simple bouton au lecteur complet selon la taille donnée. */
public class WidgetLecteur extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        Rendu.lecteurs(c, ids);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        Rendu.lecteurs(c, new int[] { id });
    }
}
