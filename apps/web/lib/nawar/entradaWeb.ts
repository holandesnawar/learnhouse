/**
 * La pantalla de entrada de la escuela en el navegador (27/12/2026): azul noche
 * con la N mientras carga, como campus.udia.es. Sustituye a la pantalla blanca
 * con el circulito, y es la misma que enseña la web al tocar «Acceso alumnos»
 * (nawar-web, components/home-v2/EntradaEscuela.astro): si cambia una, la otra.
 *
 * Solo al ENTRAR: la primera página de cada pestaña, la que viene después de
 * iniciar sesión y el inicio de sesión cuando se llega desde la web. Entre
 * páginas sigue el circulito (en la app el usuario quitó el logo ahí: dura tan
 * poco que parpadea). Ni en la app (tiene la suya, IntroApp), ni en el Panel,
 * ni en las páginas de fuera de la escuela (pagar, crear cuenta, legales).
 *
 * Este código va escrito en el <head> para que se vea desde el primer instante,
 * antes de que llegue el resto. Quitarla es cosa de EntradaWeb.tsx.
 */
export const SIN_ENTRADA = '^/(auth|dash|editor|admin|board|embed|certificates|signup|forgot|reset|verify-email|payments)(/|$)'

export const GUION_ENTRADA = `(function(){try{
var w=window,l=w.location,s=w.sessionStorage,d=w.document;
if(/NawarApp/.test(w.navigator.userAgent)||w.top!==w||new RegExp('${SIN_ENTRADA}').test(l.pathname))return;
var login=/^\\/login\\/?$/.test(l.pathname),k=login?'nawar.entrada.login':'nawar.entrada';
var deFuera=!!d.referrer&&d.referrer.indexOf(l.origin+'/')!==0;
if(login)s.removeItem('nawar.entrada');
if(s.getItem(k)&&!(login&&deFuera))return;
s.setItem(k,'1');
d.documentElement.classList.add('entrada');
}catch(e){}})()`

/** Lo mínimo que se ve, para que no sea un parpadeo, y lo máximo que tapa. */
export const MINIMO_MS = 600
export const TOPE_MS = 4000

/** ¿Ya se puede quitar? `ahora`: ms desde que empezó la página. */
export function seQuita(ahora: number, cargando: boolean): boolean {
  if (ahora >= TOPE_MS) return true
  return ahora >= MINIMO_MS && !cargando
}
