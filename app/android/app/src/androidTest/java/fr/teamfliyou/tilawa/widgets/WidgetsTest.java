package fr.teamfliyou.tilawa.widgets;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.app.Activity;
import android.app.Instrumentation;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.ParcelFileDescriptor;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ListView;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import fr.teamfliyou.tilawa.MainActivity;
import fr.teamfliyou.tilawa.R;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.function.BooleanSupplier;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Pose de vrais widgets par-dessus l'application, touche leurs boutons et photographie le résultat. */
@RunWith(AndroidJUnit4.class)
public class WidgetsTest {

    private final Instrumentation inst = InstrumentationRegistry.getInstrumentation();
    private final Context c = inst.getTargetContext();
    private Activity page;
    private FrameLayout fond;
    private AppWidgetHost hote;

    @Test
    public void lesWidgetsPilotentLeLecteur() throws Exception {
        commande("appwidget grantbind --package " + c.getPackageName() + " --user 0");
        page = inst.startActivitySync(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        // La page a démarré quand elle a envoyé son premier état.
        attendre("l'application démarre", 60, () -> Donnees.prefs(c).contains("etat"));
        assertEquals(114, Donnees.sourates(c).size());
        photo("1-application");

        inst.runOnMainSync(() -> {
            hote = new AppWidgetHost(c, 7);
            hote.startListening();
            fond = new FrameLayout(page);
            fond.setBackgroundColor(0xFF6E7F8C);
            page.addContentView(fond, new ViewGroup.LayoutParams(-1, -1));
        });

        View lecteur = poser(WidgetLecteur.class, 10, 40, 340, 190);
        poser(WidgetLecteur.class, 10, 240, 340, 130);
        poser(WidgetLecteur.class, 10, 380, 340, 64);
        poser(WidgetLecteur.class, 10, 454, 165, 64);
        poser(WidgetLecteur.class, 185, 454, 165, 150);
        poser(WidgetRaccourci.class, 10, 530, 80, 90);
        Thread.sleep(2500);
        photo("2-tailles");

        // L'écoute n'a pas commencé : le widget ouvre l'application et lance la lecture.
        toucher(lecteur, R.id.w_jouer);
        attendre("la lecture commence", 60, () -> Donnees.etat(c).joue);
        Thread.sleep(1500);
        photo("3-lecture");
        int verset = Donnees.etat(c).verset;
        toucher(lecteur, R.id.w_suivant);
        attendre("le verset avance", 15, () -> Donnees.etat(c).verset > verset);
        toucher(lecteur, R.id.w_jouer);
        attendre("la pause répond", 15, () -> !Donnees.etat(c).joue);

        inst.runOnMainSync(() -> fond.removeAllViews());
        View sourates = poser(WidgetSourates.class, 10, 40, 340, 420);
        attendre("la liste se remplit", 20, () -> nombre(sourates) == 114);
        Thread.sleep(2500);
        photo("4-sourates");

        ligne(sourates, 2);
        attendre("la sourate 3 se lance", 30, () -> Donnees.etat(c).sourate == 3 && Donnees.etat(c).joue);

        toucher(sourates, R.id.w_voix);
        attendre("les voix s'affichent", 20, () -> nombre(sourates) == Donnees.qaris(c).size());
        Thread.sleep(2500);
        photo("5-voix");
        ligne(sourates, 2);
        String voulu = Donnees.qaris(c).get(2).cle;
        attendre("la voix change et la lecture continue", 40, () -> !Donnees.prefs(c).contains("qariVoulu") && voulu.equals(Donnees.etat(c).qari) && Donnees.etat(c).joue && Donnees.etat(c).sourate == 3);
        attendre("la liste revient aux sourates", 20, () -> nombre(sourates) == 114);
        Thread.sleep(2000);
        photo("6-voix-changee");
        toucher(sourates, R.id.w_jouer);
        attendre("la pause répond", 15, () -> !Donnees.etat(c).joue);
    }

    @Test
    public void leReglageDuRaccourciSouvre() throws Exception {
        Intent i = new Intent(c, ReglageRaccourci.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 999).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        Activity a = inst.startActivitySync(i);
        Thread.sleep(2500);
        photo("7-reglage");
        inst.runOnMainSync(a::finish);
    }

    private View poser(Class<?> type, int x, int y, int l, int h) {
        AppWidgetHostView[] vue = new AppWidgetHostView[1];
        float d = page.getResources().getDisplayMetrics().density;
        inst.runOnMainSync(() -> {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int id = hote.allocateAppWidgetId();
            assertTrue("widget refusé", m.bindAppWidgetIdIfAllowed(id, new ComponentName(c, type)));
            vue[0] = hote.createView(page.getApplicationContext(), id, m.getAppWidgetInfo(id));
            vue[0].setPadding(0, 0, 0, 0);
            FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(Math.round(l * d), Math.round(h * d));
            p.leftMargin = Math.round(x * d);
            p.topMargin = Math.round(y * d);
            fond.addView(vue[0], p);
        });
        return vue[0];
    }

    private void toucher(View widget, int id) throws Exception {
        Thread.sleep(800);
        inst.runOnMainSync(() -> {
            View v = widget.findViewById(id);
            assertNotNull("bouton absent", v);
            assertTrue("bouton sans action", v.callOnClick());
        });
    }

    private void ligne(View widget, int i) {
        inst.runOnMainSync(() -> {
            ListView l = widget.findViewById(R.id.w_liste);
            // Dans un widget, c'est la liste qui reçoit le toucher d'une ligne.
            assertTrue("ligne sans action", l.performItemClick(l.getChildAt(i - l.getFirstVisiblePosition()), i, l.getItemIdAtPosition(i)));
        });
    }

    private int nombre(View widget) {
        int[] n = { -1 };
        inst.runOnMainSync(() -> {
            ListView l = widget.findViewById(R.id.w_liste);
            if (l != null && l.getAdapter() != null) n[0] = l.getAdapter().getCount();
        });
        return n[0];
    }

    private void attendre(String quoi, int secondes, BooleanSupplier vrai) throws Exception {
        for (int i = 0; i < secondes * 4; i++) {
            if (vrai.getAsBoolean()) return;
            Thread.sleep(250);
        }
        photo("echec");
        throw new AssertionError(quoi + " : non. État : " + Donnees.prefs(c).getAll());
    }

    private void photo(String nom) throws Exception {
        Bitmap b = inst.getUiAutomation().takeScreenshot();
        if (b == null) return;
        try (FileOutputStream f = new FileOutputStream(new File(c.getExternalFilesDir(null), nom + ".png"))) {
            b.compress(Bitmap.CompressFormat.PNG, 100, f);
        }
    }

    private void commande(String s) throws Exception {
        try (ParcelFileDescriptor p = inst.getUiAutomation().executeShellCommand(s); InputStream in = new FileInputStream(p.getFileDescriptor())) {
            while (in.read() >= 0) {}
        }
    }
}
