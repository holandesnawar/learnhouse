package com.holandesnawar.escuela;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

/**
 * El marco de la escuela en Android. Siempre en vertical (24/12/2026): al girar
 * el móvil salía la escuela del ordenador. Gira un vídeo a pantalla completa
 * (VideoCompleto) y la clase en directo (NawarNativoPlugin).
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NawarNativoPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        if (getBridge() != null) {
            getBridge().getWebView().setWebChromeClient(new VideoCompleto(getBridge(), this));
        }
    }
}
