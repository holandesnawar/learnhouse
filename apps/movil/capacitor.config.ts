import type { CapacitorConfig } from '@capacitor/cli'

/**
 * La app de la escuela Holandés Nawar (14/12/2026). Abre la escuela de siempre
 * (app.holandesnawar.com) dentro de un marco nativo: lo que se cambia en la
 * escuela sale también en la app, sin pasar otra vez por Apple ni Google.
 * Lo que cambia dentro de la app, en apps/web/lib/nawar/app.ts.
 * Cómo se compila y se sube a las tiendas: README.md.
 */
const config: CapacitorConfig = {
  appId: 'com.holandesnawar.escuela',
  appName: 'Holandés Nawar',
  webDir: 'www',
  // Así la escuela sabe que la abre la app (también en el servidor). Desde la
  // 2.0 (18/12/2026) la escuela llega hasta el borde de arriba del iPhone y se
  // aparta ella de la hora y la batería (lib/nawar/app.ts, `app-borde`); la
  // 1.0 la ponía debajo de una franja azul.
  appendUserAgent: 'NawarApp/2.1',
  backgroundColor: '#1D0084',
  server: {
    url: 'https://app.holandesnawar.com',
    // Sin conexión, la pantalla propia de la app (www/offline.html) en vez
    // del error en blanco del sistema.
    errorPath: 'offline.html',
    // Solo la escuela se abre dentro de la app; el resto, fuera (lib/nawar/app.ts).
    allowNavigation: ['app.holandesnawar.com', 'academia.holandesnawar.nl'],
  },
  ios: {
    // La escuela ocupa la pantalla entera, también detrás de la hora y la
    // batería: su barra de arriba llega hasta el borde (la zona segura la
    // pone la escuela con env(safe-area-inset-*)).
    contentInset: 'never',
    backgroundColor: '#1D0084',
    limitsNavigationsToAppBoundDomains: false,
    preferredContentMode: 'mobile',
  },
  android: {
    backgroundColor: '#1D0084',
  },
  plugins: {
    SplashScreen: {
      // Se quita cuando la escuela ya está pintada (PuenteApp): esto es solo
      // el tope si la red va lenta.
      launchShowDuration: 8000,
      launchAutoHide: true,
      launchFadeOutDuration: 300,
      // El azul claro de la pantalla de carga (18/12/2026, recursos/generar.cjs).
      backgroundColor: '#1C9CF2',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: false,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      // La escuela va DEBAJO de la hora y la batería (18/12/2026). Con
      // `false`, el plugin bajaba la escuela entera y pintaba una franja azul
      // propia encima: la barra no llegaba arriba y, con el menú abierto, la
      // hora salía oscura sobre azul. Lo aparta la escuela (app-borde).
      overlaysWebView: true,
    },
    SystemBars: {
      insetsHandling: 'native',
      style: 'DARK',
    },
    FirebaseMessaging: {
      // Con la app abierta, el aviso también se enseña (si no, iOS lo calla).
      presentationOptions: ['alert', 'badge', 'sound'],
    },
    Keyboard: {
      // El marco no cambia con el teclado: se aparta la escuela con lo que
      // mide el teclado (PuenteApp, 19/12/2026). Lo pide también al arrancar.
      resize: 'none' as any,
      resizeOnFullScreen: true,
    },
  },
}

export default config
