package com.holandesnawar.escuela;

import android.content.pm.ActivityInfo;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Lo nativo propio de la escuela en Android (24/12/2026). La web lo llama por su
 * nombre (`NawarNativo`, apps/web/lib/nawar/app.ts). `girar`: deja girar la app
 * mientras se está en una clase en directo.
 */
@CapacitorPlugin(name = "NawarNativo")
public class NawarNativoPlugin extends Plugin {

    /** Si ahora se puede girar: al cerrar un vídeo se vuelve a esto. */
    static boolean libre = false;

    static int orientacion() {
        return libre ? ActivityInfo.SCREEN_ORIENTATION_FULL_USER : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;
    }

    @PluginMethod
    public void girar(PluginCall call) {
        libre = Boolean.TRUE.equals(call.getBoolean("libre", false));
        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation(orientacion());
            call.resolve();
        });
    }
}
