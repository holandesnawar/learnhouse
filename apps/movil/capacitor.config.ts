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
  // Así la escuela sabe que la abre la app (también en el servidor).
  appendUserAgent: 'NawarApp/1.0',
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
    // La escuela empieza debajo de la barra de estado (la hora, la batería),
    // que queda en el azul de la marca.
    contentInset: 'always',
    backgroundColor: '#1D0084',
    limitsNavigationsToAppBoundDomains: false,
    preferredContentMode: 'mobile',
  },
  android: {
    backgroundColor: '#1D0084',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2500,
      launchAutoHide: true,
      launchFadeOutDuration: 300,
      backgroundColor: '#1D0084',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: false,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#1D0084',
      overlaysWebView: false,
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
      resizeOnFullScreen: true,
    },
  },
}

export default config
