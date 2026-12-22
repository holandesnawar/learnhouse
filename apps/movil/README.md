# La app de la escuela Holandés Nawar (iPhone y Android)

La app abre la escuela de siempre (app.holandesnawar.com) dentro de un marco
nativo (Capacitor 9). **Todo lo que cambia en la escuela sale también en la app,
sin subir otra versión a las tiendas.** Solo hay que subir una versión nueva
cuando cambia algo de aquí: el icono, los permisos o los complementos.

Lo que la escuela hace distinto dentro de la app está en
`apps/web/lib/nawar/app.ts`:

- **Los avisos** llegan por Firebase. En el servidor: `apps/api/src/services/avisos_movil/fcm.py`.
- **Las descargas** se guardan con la hoja de compartir del móvil.
- **Los enlaces de fuera** se abren sin salir de la app.
- **No se enseña nada para pagar.**
- **«Borrar mi cuenta»** sale en Mi cuenta.

- Identificador: `com.holandesnawar.escuela`
- Nombre en la tienda: «Holandés Nawar». Bajo el icono del iPhone: «Nawar» (el nombre largo no cabe).

## Sin Mac: compilar el iPhone en GitHub (18/12/2026)

No hay Mac: la app de iPhone se compila en un Mac de GitHub y se sube sola a
App Store Connect (TestFlight). Actions → «App iPhone → TestFlight» → Run
workflow (`.github/workflows/app-ios.yaml`, cabecera: leerla). Firma en la nube
con una clave de la API de App Store Connect de papel «Admin», en los secretos
`ASC_KEY_ID`, `ASC_ISSUER_ID` y `ASC_KEY_P8`. Team ID `5TS28MQJNQ`. Cada
ejecución sube con el número de compilación de GitHub (`run_number`).

La cuenta de Apple Developer está a nombre personal (no hay empresa). En la
App Store la app se llama «Nawar», con el subtítulo «Holandés para
hispanohablantes»; Android dice también «Nawar» bajo el icono. Firebase:
proyecto `nawar-662ef`, clave de avisos de Apple (Key ID `F9QA2W588X`) subida
en desarrollo y producción.

## Lo que hace falta en el Mac (una vez)

1. **Node 24 o más**, desde nodejs.org. Capacitor 9 no arranca con una versión más vieja.
2. **Xcode**, desde la App Store del Mac.
3. **Android Studio**, desde developer.android.com/studio. Ábrelo una vez y deja que instale lo que pida.
4. Bajar el código: abre la app «Terminal» y pega esto:

```bash
git clone https://github.com/holandesnawar/learnhouse.git
cd learnhouse/apps/movil
npm install
npx cap sync
```

## Los dos archivos de Firebase

Bájalos de la consola de Firebase: Configuración del proyecto → Tus apps.

- `GoogleService-Info.plist` → ponlo en `ios/App/App/`. Luego, en Xcode, arrástralo dentro de la carpeta «App» y marca «Copy items if needed».
- `google-services.json` → ponlo en `android/app/`.

No son secretos: pueden subirse al repositorio.

## Probar en tu móvil

**iPhone:**

1. Conecta el iPhone al Mac por cable.
2. En Terminal, escribe `npx cap open ios`. Se abre Xcode.
3. Arriba, elige tu iPhone.
4. Pulsa ▶.
5. La primera vez:
   - En «Signing & Capabilities», elige tu equipo de Apple Developer.
   - Comprueba que salen «Push Notifications» y «Associated Domains» (los pone el archivo `App.entitlements`).

**Android:**

1. Escribe `npx cap open android`. Se abre Android Studio.
2. Activa el «modo desarrollador» en el móvil y conéctalo por cable.
3. Pulsa ▶.

## Subir a las tiendas

**iPhone:**

1. En Xcode, menú Product → Archive.
2. Luego Distribute App → App Store Connect.
3. Primero va a TestFlight, para probarla. Después se manda a revisión.

**Android:**

1. En Android Studio, menú Build → Generate Signed App Bundle.
2. Crea la llave de firma. **Guárdala bien: sin ella no se puede volver a actualizar la app.**
3. Sube el archivo `.aab` a Google Play Console.

Para que los enlaces de los correos abran la app, pon en Railway estas dos variables (no son secretas):

- `LEARNHOUSE_APPLE_TEAM_ID`: el Team ID de Apple, un código de 10 letras.
- `LEARNHOUSE_ANDROID_SHA256`: la huella SHA-256 de la firma. Está en Play Console → Integridad de la app.

## Cambiar el icono o la pantalla de carga

Los diseños salen de `recursos/generar.cjs`: azul noche (#160E70) y la «N» del logo nuevo (`recursos/nawar-n.svg`, en vectores).

```bash
node recursos/generar.cjs   # hace los dibujos en assets/
npm run iconos              # los pasa a todos los tamaños de iPhone y Android
```

`generar.cjs` necesita Playwright. Si no lo tienes: `npx playwright install chromium`.

La animación de entrada (`apps/web/components/Objects/App/IntroApp.tsx`) empieza justo en la pantalla de carga: si cambia el color o el tamaño de la N aquí, cambiarlo también allí.

## Avisos: cómo funcionan

1. Al tocar «Activar avisos» dentro de la app, el móvil pide permiso.
2. Firebase le da un código al móvil y la escuela lo guarda: es una fila de `aviso_movil` con `endpoint = fcm:<código>`.
3. Cada aviso de la escuela (clases, correcciones, mensajes, tu rato de neerlandés…) sale también a la app, con las mismas reglas de siempre.

Hace falta la variable `LEARNHOUSE_FCM_CUENTA` en Railway, con el JSON de la cuenta de servicio de Firebase. Sin ella, la app funciona igual, pero no le llegan avisos.

En el iPhone, Firebase entrega los avisos a Apple con la clave **.p8**. Esa clave se sube en Firebase → Cloud Messaging → Configuración de app de Apple.
