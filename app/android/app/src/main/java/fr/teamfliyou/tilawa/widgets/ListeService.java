package fr.teamfliyou.tilawa.widgets;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import fr.teamfliyou.tilawa.R;
import java.util.ArrayList;
import java.util.List;

/** Fournit au widget les lignes de sa liste : des sourates, ou des récitateurs. */
public class ListeService extends RemoteViewsService {

    @Override
    public RemoteViewsFactory onGetViewFactory(Intent i) {
        return new Lignes(getApplicationContext(), i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0));
    }

    static final class Lignes implements RemoteViewsFactory {

        private final Context c;
        private final int widget;
        private boolean voix;
        private Donnees.Etat e;
        private List<Donnees.Sourate> sourates = new ArrayList<>();
        private List<Donnees.Qari> qaris = new ArrayList<>();

        Lignes(Context c, int widget) {
            this.c = c;
            this.widget = widget;
        }

        @Override
        public void onCreate() {}

        @Override
        public void onDataSetChanged() {
            String mode = Donnees.mode(c, widget);
            e = Donnees.etat(c);
            voix = Donnees.QARIS.equals(mode);
            sourates = new ArrayList<>(Donnees.liste(c, mode, e));
            qaris = new ArrayList<>(Donnees.qaris(c));
        }

        @Override
        public int getCount() {
            return voix ? qaris.size() : sourates.size();
        }

        @Override
        public RemoteViews getViewAt(int i) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_ligne);
            if (i < 0 || i >= getCount()) return v;
            if (voix) {
                Donnees.Qari q = qaris.get(i);
                boolean ici = q.cle.equals(e.qari);
                v.setImageViewBitmap(R.id.w_portrait, Dessin.portrait(c, q, 40));
                v.setTextViewText(R.id.w_titre, q.nom);
                v.setTextColor(R.id.w_titre, ici ? 0xFFF5CB6B : 0xFFF4F6FD);
                v.setViewVisibility(R.id.w_sous, View.GONE);
                v.setViewVisibility(R.id.w_arabe, View.GONE);
                v.setOnClickFillInIntent(R.id.w_ligne, Porte.remplir(new Intent(), "qari", 0, q.cle));
                return v;
            }
            Donnees.Sourate s = sourates.get(i);
            boolean ici = s.numero == e.sourate;
            v.setImageViewBitmap(R.id.w_portrait, Dessin.numero(c, s.numero, ici && e.commence, 40));
            v.setTextViewText(R.id.w_titre, s.nom);
            v.setTextColor(R.id.w_titre, 0xFFF4F6FD);
            v.setViewVisibility(R.id.w_sous, View.VISIBLE);
            v.setTextViewText(R.id.w_sous, s.francais + " · " + s.versets + "\u00a0versets");
            v.setViewVisibility(R.id.w_arabe, View.VISIBLE);
            v.setImageViewBitmap(R.id.w_arabe, Dessin.arabe(c, s.arabe, 34));
            v.setOnClickFillInIntent(R.id.w_ligne, Porte.remplir(new Intent(), "ouvrir", s.numero, null));
            return v;
        }

        @Override
        public RemoteViews getLoadingView() {
            return null;
        }

        @Override
        public int getViewTypeCount() {
            return 1;
        }

        @Override
        public long getItemId(int i) {
            return voix ? 1000 + i : i < sourates.size() ? sourates.get(i).numero : i;
        }

        @Override
        public boolean hasStableIds() {
            return true;
        }

        @Override
        public void onDestroy() {}
    }
}
