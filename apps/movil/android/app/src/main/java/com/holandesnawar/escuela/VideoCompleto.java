package com.holandesnawar.escuela;

import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.widget.FrameLayout;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebChromeClient;

/**
 * Los vídeos a pantalla completa (24/12/2026). El marco de Capacitor los cancela
 * nada más pedirlos (BridgeWebChromeClient.onShowCustomView), así que el botón
 * de pantalla completa de una lección no hacía nada en Android. Aquí el vídeo
 * ocupa la pantalla, se puede girar y el botón atrás lo cierra.
 */
class VideoCompleto extends BridgeWebChromeClient {

    private final AppCompatActivity pantalla;
    private View video;
    private CustomViewCallback alCerrar;
    private final OnBackPressedCallback atras = new OnBackPressedCallback(false) {
        @Override
        public void handleOnBackPressed() {
            onHideCustomView();
        }
    };

    VideoCompleto(Bridge bridge, AppCompatActivity pantalla) {
        super(bridge);
        this.pantalla = pantalla;
    }

    @Override
    public void onShowCustomView(View view, CustomViewCallback callback) {
        if (video != null) {
            callback.onCustomViewHidden();
            return;
        }
        video = view;
        alCerrar = callback;
        view.setBackgroundColor(Color.BLACK);
        Window ventana = pantalla.getWindow();
        ((ViewGroup) ventana.getDecorView()).addView(
            view,
            new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        );
        WindowInsetsControllerCompat barras = WindowCompat.getInsetsController(ventana, ventana.getDecorView());
        barras.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        barras.hide(WindowInsetsCompat.Type.systemBars());
        pantalla.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_FULL_USER);
        // Se añade ahora para que mande sobre el «atrás» de la escuela.
        atras.setEnabled(true);
        pantalla.getOnBackPressedDispatcher().addCallback(pantalla, atras);
    }

    @Override
    public void onHideCustomView() {
        if (video == null) return;
        View quitar = video;
        CustomViewCallback avisar = alCerrar;
        video = null;
        alCerrar = null;
        atras.setEnabled(false);
        atras.remove();
        Window ventana = pantalla.getWindow();
        ((ViewGroup) ventana.getDecorView()).removeView(quitar);
        WindowCompat.getInsetsController(ventana, ventana.getDecorView()).show(WindowInsetsCompat.Type.systemBars());
        pantalla.setRequestedOrientation(NawarNativoPlugin.orientacion());
        if (avisar != null) avisar.onCustomViewHidden();
    }
}
