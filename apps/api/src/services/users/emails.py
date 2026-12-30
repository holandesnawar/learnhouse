import html
import logging
import re
from datetime import datetime
from typing import List, Optional
from urllib.parse import quote

from pydantic import EmailStr
from src.db.organizations import OrganizationRead
from src.db.users import UserRead
from src.services.email.textos import parrafos, texto as txt
from src.services.email.translations import t
from src.services.email.utils import send_email

logger = logging.getLogger(__name__)


# Inline SVG logo (LearnHouse icon mark + wordmark, scaled down)
LOGO_SVG = """<svg width="140" height="20" viewBox="0 0 1488 218" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M152 37C152 56.96 148.07 76.73 140.43 95.17C132.79 113.61 121.6 130.37 107.48 144.48C93.37 158.6 76.61 169.79 58.17 177.43C39.73 185.07 19.96 189 0 189V115.94C10.37 115.94 20.63 113.9 30.21 109.93C39.79 105.96 48.49 100.15 55.82 92.82C63.15 85.49 68.97 76.79 72.93 67.21C76.9 57.63 78.94 47.37 78.94 37H152Z" fill="black"/>
<path d="M304 189C284.04 189 264.27 185.07 245.83 177.43C227.39 169.79 210.63 158.6 196.52 144.48C182.4 130.37 171.21 113.61 163.57 95.17C155.93 76.73 152 56.96 152 37H225.06C225.06 47.37 227.1 57.63 231.07 67.21C235.03 76.79 240.85 85.49 248.18 92.82C255.51 100.15 264.21 105.96 273.79 109.93C283.37 113.9 293.63 115.94 304 115.94V189Z" fill="black"/>
<path d="M397.2 27.36V191H358.14V27.36H397.2ZM465.94 193.32C453.1 193.32 442.03 190.79 432.7 185.73C423.44 180.61 416.3 173.34 411.29 163.91C406.34 154.43 403.86 143.17 403.86 130.12C403.86 117.44 406.36 106.36 411.37 96.88C416.38 87.34 423.44 79.94 432.54 74.66C441.65 69.34 452.39 66.67 464.75 66.67C473.48 66.67 481.47 68.03 488.72 70.75C495.96 73.47 502.22 77.49 507.49 82.81C512.77 88.14 516.87 94.72 519.8 102.55C522.73 110.33 524.19 119.25 524.19 129.32V139.07H417.52V116.37H487.84C487.78 112.22 486.8 108.52 484.88 105.27C482.96 102.02 480.33 99.49 476.97 97.68C473.67 95.81 469.86 94.88 465.54 94.88C461.18 94.88 457.26 95.87 453.8 97.84C450.34 99.75 447.59 102.39 445.57 105.75C443.55 109.05 442.48 112.8 442.37 117.01V140.1C442.37 145.11 443.36 149.5 445.33 153.29C447.3 157.02 450.1 159.92 453.72 162C457.34 164.07 461.66 165.11 466.66 165.11C470.13 165.11 473.27 164.63 476.09 163.67C478.91 162.72 481.34 161.3 483.36 159.44C485.39 157.58 486.9 155.28 487.92 152.57L523.79 153.61C522.3 161.65 519.02 168.65 513.96 174.62C508.96 180.53 502.38 185.14 494.23 188.44C486.08 191.69 476.65 193.32 465.94 193.32ZM565.24 193.08C557.41 193.08 550.46 191.77 544.39 189.16C538.37 186.5 533.6 182.5 530.09 177.18C526.62 171.8 524.89 165.06 524.89 156.96C524.89 150.14 526.09 144.39 528.49 139.7C530.89 135.02 534.19 131.21 538.4 128.28C542.6 125.35 547.45 123.14 552.94 121.65C558.42 120.1 564.28 119.06 570.52 118.53C577.5 117.89 583.11 117.22 587.38 116.53C591.64 115.79 594.73 114.75 596.64 113.42C598.62 112.03 599.6 110.09 599.6 107.58V107.18C599.6 103.08 598.19 99.91 595.37 97.68C592.54 95.44 588.73 94.32 583.94 94.32C578.77 94.32 574.62 95.44 571.48 97.68C568.33 99.91 566.34 103 565.48 106.95L529.45 105.67C530.51 98.21 533.26 91.55 537.68 85.69C542.15 79.78 548.28 75.14 556.06 71.79C563.88 68.38 573.29 66.67 584.26 66.67C592.09 66.67 599.31 67.61 605.91 69.47C612.52 71.28 618.27 73.95 623.17 77.46C628.07 80.92 631.85 85.19 634.52 90.25C637.23 95.31 638.59 101.08 638.59 107.58V191H601.84V173.9H600.88C598.7 178.06 595.9 181.57 592.49 184.45C589.13 187.32 585.16 189.48 580.58 190.92C576.06 192.36 570.94 193.08 565.24 193.08ZM577.31 167.51C581.52 167.51 585.3 166.66 588.65 164.95C592.06 163.25 594.78 160.9 596.8 157.92C598.83 154.88 599.84 151.37 599.84 147.37V135.71C598.72 136.3 597.36 136.83 595.76 137.31C594.22 137.79 592.52 138.24 590.65 138.66C588.79 139.09 586.87 139.46 584.9 139.78C582.93 140.1 581.04 140.4 579.23 140.66C575.55 141.25 572.41 142.15 569.8 143.38C567.24 144.6 565.27 146.2 563.88 148.17C562.55 150.09 561.89 152.38 561.89 155.05C561.89 159.09 563.33 162.18 566.2 164.31C569.13 166.44 572.83 167.51 577.31 167.51ZM648.98 191V68.27H686.94V90.64H688.21C690.45 82.55 694.1 76.53 699.16 72.59C704.22 68.59 710.11 66.59 716.82 66.59C718.63 66.59 720.49 66.73 722.41 66.99C724.33 67.21 726.11 67.55 727.76 68.03V101.99C725.9 101.35 723.45 100.85 720.41 100.47C717.43 100.1 714.77 99.91 712.42 99.91C707.79 99.91 703.61 100.95 699.88 103.03C696.2 105.05 693.3 107.9 691.17 111.58C689.09 115.2 688.05 119.46 688.05 124.36V191H648.98ZM769.26 121.01V191H730.18V68.27H767.34V90.8H768.7C771.41 83.29 776.05 77.41 782.6 73.15C789.15 68.83 796.96 66.67 806.01 66.67C814.64 66.67 822.12 68.62 828.46 72.51C834.85 76.34 839.81 81.72 843.32 88.65C846.89 95.52 848.65 103.56 848.6 112.78V191H809.53V120.45C809.58 113.63 807.85 108.3 804.33 104.47C800.87 100.63 796.05 98.71 789.87 98.71C785.77 98.71 782.15 99.62 779 101.43C775.91 103.19 773.52 105.72 771.81 109.02C770.16 112.33 769.31 116.32 769.26 121.01ZM898.36 121.01V191H859.29V27.36H897.08V90.8H898.44C901.21 83.24 905.74 77.33 912.02 73.07C918.36 68.81 926.11 66.67 935.27 66.67C943.9 66.67 951.41 68.59 957.8 72.43C964.2 76.21 969.15 81.56 972.67 88.49C976.23 95.41 977.99 103.51 977.94 112.78V191H938.87V120.45C938.92 113.63 937.22 108.3 933.75 104.47C930.29 100.63 925.42 98.71 919.13 98.71C915.03 98.71 911.41 99.62 908.27 101.43C905.18 103.19 902.75 105.72 901 109.02C899.29 112.33 898.41 116.32 898.36 121.01ZM1046.12 193.32C1033.23 193.32 1022.15 190.68 1012.88 185.41C1003.66 180.08 996.55 172.68 991.55 163.2C986.59 153.66 984.12 142.61 984.12 130.04C984.12 117.41 986.59 106.36 991.55 96.88C996.55 87.34 1003.66 79.94 1012.88 74.66C1022.15 69.34 1033.23 66.67 1046.12 66.67C1059.01 66.67 1070.06 69.34 1079.28 74.66C1088.54 79.94 1095.66 87.34 1100.61 96.88C1105.62 106.36 1108.12 117.41 1108.12 130.04C1108.12 142.61 1105.62 153.66 1100.61 163.2C1095.66 172.68 1088.54 180.08 1079.28 185.41C1070.06 190.68 1059.01 193.32 1046.12 193.32ZM1046.36 163.83C1051.04 163.83 1055.01 162.4 1058.26 159.52C1061.51 156.64 1063.99 152.65 1065.69 147.53C1067.45 142.42 1068.33 136.51 1068.33 129.8C1068.33 122.98 1067.45 117.01 1065.69 111.9C1063.99 106.78 1061.51 102.79 1058.26 99.91C1055.01 97.04 1051.04 95.6 1046.36 95.6C1041.51 95.6 1037.41 97.04 1034.05 99.91C1030.75 102.79 1028.22 106.78 1026.46 111.9C1024.76 117.01 1023.91 122.98 1023.91 129.8C1023.91 136.51 1024.76 142.42 1026.46 147.53C1028.22 152.65 1030.75 156.64 1034.05 159.52C1037.41 162.4 1041.51 163.83 1046.36 163.83ZM1193.82 138.03V68.27H1232.81V191H1195.57V168.15H1194.3C1191.58 175.66 1186.95 181.63 1180.39 186.05C1173.9 190.41 1166.04 192.6 1156.82 192.6C1148.46 192.6 1141.11 190.68 1134.77 186.85C1128.43 183.01 1123.5 177.66 1119.99 170.79C1116.47 163.86 1114.69 155.76 1114.64 146.5V68.27H1153.71V138.83C1153.76 145.48 1155.52 150.73 1158.98 154.57C1162.44 158.4 1167.16 160.32 1173.12 160.32C1177.01 160.32 1180.5 159.47 1183.59 157.76C1186.73 156 1189.21 153.47 1191.02 150.17C1192.88 146.82 1193.82 142.77 1193.82 138.03ZM1351.32 105.75L1315.45 106.71C1315.08 104.15 1314.06 101.88 1312.41 99.91C1310.76 97.89 1308.6 96.32 1305.94 95.2C1303.33 94.03 1300.29 93.44 1296.83 93.44C1292.3 93.44 1288.44 94.35 1285.25 96.16C1282.1 97.97 1280.56 100.42 1280.61 103.51C1280.56 105.91 1281.52 107.98 1283.49 109.74C1285.51 111.5 1289.11 112.91 1294.28 113.98L1317.93 118.45C1330.18 120.79 1339.29 124.68 1345.25 130.12C1351.27 135.55 1354.31 142.74 1354.36 151.69C1354.31 160.1 1351.8 167.43 1346.85 173.66C1341.95 179.89 1335.24 184.74 1326.71 188.2C1318.19 191.61 1308.44 193.32 1297.47 193.32C1279.95 193.32 1266.12 189.72 1256 182.53C1245.94 175.29 1240.18 165.59 1238.74 153.45L1277.34 152.49C1278.19 156.96 1280.4 160.37 1283.97 162.72C1287.54 165.06 1292.09 166.23 1297.63 166.23C1302.64 166.23 1306.71 165.3 1309.86 163.43C1313 161.57 1314.6 159.09 1314.65 156C1314.6 153.23 1313.37 151.02 1310.97 149.37C1308.58 147.67 1304.82 146.34 1299.71 145.38L1278.3 141.3C1265.99 139.07 1256.83 134.94 1250.81 128.92C1244.79 122.85 1241.81 115.12 1241.86 105.75C1241.81 97.54 1243.99 90.54 1248.41 84.73C1252.83 78.87 1259.12 74.4 1267.27 71.31C1275.42 68.22 1285.03 66.67 1296.11 66.67C1312.73 66.67 1325.84 70.16 1335.42 77.14C1345.01 84.07 1350.31 93.6 1351.32 105.75ZM1417.47 193.32C1404.63 193.32 1393.55 190.79 1384.23 185.73C1374.96 180.61 1367.82 173.34 1362.81 163.91C1357.86 154.43 1355.38 143.17 1355.38 130.12C1355.38 117.44 1357.89 106.36 1362.89 96.88C1367.9 87.34 1374.96 79.94 1384.07 74.66C1393.18 69.34 1403.91 66.67 1416.27 66.67C1425 66.67 1432.99 68.03 1440.24 70.75C1447.48 73.47 1453.74 77.49 1459.01 82.81C1464.29 88.14 1468.39 94.72 1471.32 102.55C1474.25 110.33 1475.71 119.25 1475.71 129.32V139.07H1369.05V116.37H1439.36C1439.3 112.22 1438.32 108.52 1436.4 105.27C1434.48 102.02 1431.85 99.49 1428.49 97.68C1425.19 95.81 1421.38 94.88 1417.07 94.88C1412.7 94.88 1408.78 95.87 1405.32 97.84C1401.86 99.75 1399.11 102.39 1397.09 105.75C1395.07 109.05 1394 112.8 1393.89 117.01V140.1C1393.89 145.11 1394.88 149.5 1396.85 153.29C1398.82 157.02 1401.62 159.92 1405.24 162C1408.86 164.07 1413.18 165.11 1418.18 165.11C1421.65 165.11 1424.79 164.63 1427.61 163.67C1430.44 162.72 1432.86 161.3 1434.88 159.44C1436.91 157.58 1438.43 155.28 1439.44 152.57L1475.31 153.61C1473.82 161.65 1470.55 168.65 1465.49 174.62C1460.48 180.53 1453.9 185.14 1445.75 188.44C1437.6 191.69 1428.17 193.32 1417.47 193.32Z" fill="black"/>
</svg>"""

def _school_url() -> str:
    """
    La dirección de la escuela, de la configuración.

    **Es el único sitio del que sale en el backend.** Antes estaba escrita a
    mano aquí y en `payments.py`, y el día del cambio de dominio hubo que ir a
    buscarlas.

    ⚠️ Manda `LEARNHOUSE_FRONTEND_DOMAIN`, no `LEARNHOUSE_DOMAIN`. Todo lo que
    se construye con esto son enlaces a páginas que sirve la WEB
    (`/auth/crear-cuenta`, `/login`, el logo del pie), no a la API. Son dos
    variables distintas y aquí valen cosas distintas: el `.nl` viejo sigue
    apuntando a propósito al mismo contenedor, así que si `LEARNHOUSE_DOMAIN`
    se quedó con él, los correos mandaban al alumno al dominio antiguo. Pasó de
    verdad: alguien que acababa de pagar recibía el enlace para crear su
    contraseña apuntando a `academia.holandesnawar.nl`.

    El valor del final es solo la red de seguridad por si no hubiera ninguna
    de las dos.
    """
    try:
        from config.config import get_learnhouse_config

        hosting = get_learnhouse_config().hosting_config
        frontend = (getattr(hosting, "frontend_domain", "") or "").strip()
        api = (getattr(hosting, "domain", "") or "").strip()

        # `frontend_domain` trae "localhost:3000" por defecto cuando no se
        # configura, así que ese valor no puede ganarle a un dominio de verdad.
        elegido = frontend
        if (not elegido or elegido.lower().startswith("localhost")) and api:
            elegido = api

        if elegido:
            esquema = "http" if elegido.lower().startswith("localhost") else "https"
            return f"{esquema}://{elegido}".rstrip("/")
    except Exception:  # noqa: BLE001
        pass
    return "https://app.holandesnawar.com"


ACADEMY_URL = _school_url()

# La FORMACIÓN, no el índice `/courses`.
#
# `/courses` es el listado genérico de LearnHouse y la escuela lo esconde: el
# alumno tiene un solo camino y un índice con dos fichas le hace dudar de cuál
# es el suyo. Hoy esa dirección redirige aquí igualmente, pero un correo que
# manda a una redirección es un correo que se rompe el día que la redirección
# cambie.
RUTA_FORMACION_URL = f"{ACADEMY_URL}/course/8a1d1fab-ffbb-44ef-8f21-04ef63676d6e"
SUPPORT_EMAIL = "info@holandesnawar.com"
TERMS_URL = "https://www.holandesnawar.com/terminos-y-condiciones"
PRIVACY_URL = "https://www.holandesnawar.com/politica-de-privacidad"
# Las imágenes de la marca en los correos (logo nuevo, 22/12/2026).
#
# Son PNG porque Gmail no pinta ni SVG ni WebP, están al doble de tamaño y las
# sirve la propia escuela (`apps/web/public/nawar-correo-*.png`, que saca
# `apps/web/scripts/generar-marca.cjs`). Antes venían de CloudFront, el almacén
# de systeme.io, con el logo antiguo dibujado dentro.
#
# - En modo oscuro el correo cambia los colores de alrededor, pero no los de una
#   imagen: el banner lleva su azul dentro, y el del pie es el logo
#   sin fondo con borde blanco (kit de la marca, 06-bordes): sobre blanco el borde
#   no se ve y sobre oscuro es lo que deja leer las letras marino.
# - Si la escuela está reiniciándose justo al abrir el correo, sale el texto
#   «Holandés Nawar» (`alt`) hasta que vuelva; Gmail además guarda su copia.
# - ⚠️ No borrar ni renombrar esos archivos: los correos ya enviados los siguen
#   pidiendo. Un dibujo nuevo va con otro nombre (…-2.png).
# - El banner (27/12/2026) es el que hizo el usuario, el MISMO de sus correos de
#   systeme.io, y va en todos, también en las cartas, con 10 px de redondez: van
#   dibujados en la imagen (Outlook no entiende `border-radius`) y en el estilo,
#   para que en el móvil, más estrecho, sigan siendo 10.
BANNER_URL = f"{ACADEMY_URL}/nawar-correo-banner-2.png"
BANNER_HTML = (
    f'<img src="{BANNER_URL}" alt="Holandés Nawar" width="600" '
    f'style="display: block; width: 100%; max-width: 600px; height: auto; border: 0; border-radius: 10px;" />'
)
# El del pie de todos los correos.
LOGO_URL = f"{ACADEMY_URL}/nawar-correo-pie-2.png"
FOOTER_LOGO_HTML = (
    f'<img src="{LOGO_URL}" alt="Holandés Nawar" width="156" '
    f'style="display: block; width: 156px; height: auto; border: 0;" />'
)


#: El azul de los botones y de la firma: el marino del logo (27/12/2026, «debe ser
#: oscuro en modo claro y oscuro»). Gmail en modo oscuro aclara los colores planos
#: pero no toca un degradado: por eso va también como `background-image`.
MARINO = "#1d0084"

#: Gmail del iPhone, además, oscurece el texto blanco del botón. Estas dos capas
#: solo las entiende Gmail (`u + .cuerpo`) y lo devuelven a blanco sin tocar nada
#: en los demás.
ESTILO_GMAIL = """
        u + .cuerpo .gm-a { background: #000; mix-blend-mode: screen; }
        u + .cuerpo .gm-b { background: #000; mix-blend-mode: difference; }"""


def _botones(cuerpo: str) -> str:
    """Mete el texto de cada botón principal (`brand-btn`) en las dos capas."""
    return re.sub(
        r'(<a [^>]*class="brand-btn"[^>]*>)(.*?)(</a>)',
        lambda m: f'{m[1]}<span class="gm-a" style="display: inline-block;"><span class="gm-b" '
        f'style="display: inline-block; color: #ffffff;">{m[2].strip()}</span></span>{m[3]}',
        cuerpo,
        flags=re.S,
    )


# Shared email styles matching the platform's design system
STYLES = {
    "body": "margin: 0; padding: 0; background-color: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;",
    "wrapper": "padding: 48px 24px;",
    "container": "max-width: 480px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e5e5;",
    "header": "padding: 48px 48px 0 48px; text-align: center;",
    "content": "padding: 36px 48px 48px 48px; text-align: center;",
    "h1": "margin: 0 0 12px 0; font-size: 22px; font-weight: 900; color: #000000; letter-spacing: -0.02em; line-height: 1.3;",
    "p": "margin: 0 0 20px 0; font-size: 14px; color: rgba(0,0,0,0.78); font-weight: 500; line-height: 1.7;",
    "button": f"display: inline-block; padding: 14px 32px; background-color: {MARINO}; background-image: linear-gradient({MARINO}, {MARINO}); color: #ffffff; text-decoration: none; border-radius: 10px; font-size: 14px; font-weight: 700; line-height: 1;",
    "link_text": "margin: 24px 0 0 0; font-size: 11px; color: rgba(0,0,0,0.2); word-break: break-all; font-weight: 500; line-height: 1.6;",
    "divider": "margin: 28px 0; border: none; border-top: 1px solid #f0f0f0;",
    "footer": "padding: 0 48px 40px 48px; text-align: center;",
    "footer_text": "margin: 0; font-size: 12px; color: rgba(0,0,0,0.2); font-weight: 500; line-height: 1.6;",
    "code": "display: inline-block; padding: 14px 28px; background-color: #fafafa; border: 1px solid #e5e5e5; border-radius: 10px; font-size: 28px; font-weight: 900; letter-spacing: 0.12em; color: #000000; font-family: monospace;",
}


def _company_footer() -> str:
    """Quiet white-on-white footer: sign-off, logo, copyright + legal.

    Same surface as the body — no brand-coloured block, no socials. Just a
    friendly signature, the brand mark and the typical small print, all aligned
    to the left to match the rest of the message.
    """
    year = datetime.now().year
    return f"""
                    <tr>
                        <td style="padding: 8px 20px 12px 20px; text-align: left; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
                            <p style="margin: 0 0 2px 0; font-size: 14px; color: rgba(0,0,0,0.78); line-height: 1.6;">Un saludo,</p>
                            <p style="margin: 0 0 18px 0; font-size: 15px; font-weight: 800; color: {MARINO} !important; line-height: 1.4;">El equipo de Nawar</p>
                            {FOOTER_LOGO_HTML}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 24px 20px 32px 20px;">
                            <hr style="border: none; border-top: 1px solid #DDE6F5; margin: 0 0 16px 0;" />
                            <p style="margin: 0; font-size: 11px; color: rgba(0,0,0,0.4); line-height: 1.7; text-align: left;">
                                © {year} Holandés Nawar
                                <span style="margin: 0 6px; color: rgba(0,0,0,0.2);">·</span>
                                <a href="{TERMS_URL}" style="color: rgba(0,0,0,0.4); text-decoration: none;">Términos</a>
                                <span style="margin: 0 6px; color: rgba(0,0,0,0.2);">·</span>
                                <a href="{PRIVACY_URL}" style="color: rgba(0,0,0,0.4); text-decoration: none;">Privacidad</a>
                            </p>
                        </td>
                    </tr>"""


def _email_layout(title: str, body_content: str, footer_note: str = "") -> str:
    """Single-surface Nawar layout: banner glued to the top, then everything
    typeset on white and aligned to the left — message, sign-off, logo, copyright.
    No nested cards, no brand-coloured blocks, no social row.
    """
    note_block = ""
    if footer_note:
        note_block = f"""
                    <tr>
                        <td style="padding: 0 20px 8px 20px;">
                            <p style="margin: 0; font-size: 12px; color: rgba(0,0,0,0.55); line-height: 1.6; text-align: left;">
                                {footer_note}
                            </p>
                        </td>
                    </tr>"""

    return f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">
    <title>{title}</title>
    <style>
        body {{ margin: 0; padding: 0; background-color: #ffffff; }}
        a {{ text-decoration: none; }}{ESTILO_GMAIL}
    </style>
</head>
<body class="cuerpo" style="margin: 0; padding: 0; background-color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color: #ffffff;">
        <tr>
            <td align="center" style="padding: 0;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width: 600px; width: 100%;">
                    <tr>
                        <td style="padding: 12px 12px 0 12px; font-size: 0; line-height: 0;">
                            {BANNER_HTML}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 32px 20px 28px 20px; text-align: left;">
                            {_botones(body_content)}
                        </td>
                    </tr>{note_block}{_company_footer()}
                </table>
            </td>
        </tr>
    </table>
</body>
</html>"""


#: La letra de las cartas: Inter donde el correo la carga (Apple Mail, el
#: correo del iPhone) y la del sistema donde no (Gmail no carga ninguna).
FUENTE_CARTA = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
ESTILO_CARTA_P = "margin: 0 0 18px 0; font-size: 16px; line-height: 1.65; color: #1f2430; font-weight: 400;"


def _carta_layout(title: str, body_content: str) -> str:
    """Un correo que firma una persona (27/10/2026: el de Rida al reservar).

    Distinto de `_email_layout` a propósito ("la letra chica… en el móvil como
    doble fondo"). El banner es el mismo de todos (27/12/2026); hasta entonces
    llevaba una franja lisa más baja.
    - **Letra de 16 px** (los demás llevan 14) y menos aire arriba.
    - **Sin fondo propio**: con el blanco puesto, Gmail en modo oscuro lo
      convierte en un gris que no es el suyo y sale una caja dentro de otra.
      Sin fondo, el texto va sobre el del propio correo. Para Apple Mail, que
      con `color-scheme` no oscurece nada solo, va la regla de modo oscuro.
    - Sin «El equipo de Nawar» ni logo al pie: lo firma la persona.
    """
    year = datetime.now().year
    return f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">
    <title>{title}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap" rel="stylesheet">
    <style>
        body {{ margin: 0; padding: 0; }}
        a {{ text-decoration: none; }}{ESTILO_GMAIL}
        @media (prefers-color-scheme: dark) {{
            .carta p {{ color: #e6e8ef !important; }}
            .carta p.carta-rotulo {{ color: #9aa3b5 !important; }}
            .carta a.carta-enlace {{ color: #7db9ff !important; }}
            .carta-pie p, .carta-pie a {{ color: #9aa3b5 !important; }}
        }}
    </style>
</head>
<body class="cuerpo" style="margin: 0; padding: 0; font-family: {FUENTE_CARTA};">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr>
            <td align="center" style="padding: 12px 12px 0 12px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width: 600px; width: 100%;">
                    <tr>
                        <td style="font-size: 0; line-height: 0;">
                            {BANNER_HTML}
                        </td>
                    </tr>
                    <tr>
                        <td class="carta" style="padding: 28px 20px 8px 20px; text-align: left; font-family: {FUENTE_CARTA};">
                            {_botones(body_content)}
                        </td>
                    </tr>
                    <tr>
                        <td class="carta-pie" style="padding: 8px 20px 28px 20px;">
                            <p style="margin: 0; font-size: 11px; color: #8a90a0; line-height: 1.7; text-align: left; font-family: {FUENTE_CARTA};">
                                © {year} Holandés Nawar
                                <span style="margin: 0 6px;">·</span>
                                <a href="{TERMS_URL}" style="color: #8a90a0; text-decoration: none;">Términos</a>
                                <span style="margin: 0 6px;">·</span>
                                <a href="{PRIVACY_URL}" style="color: #8a90a0; text-decoration: none;">Privacidad</a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>"""


def send_account_creation_email(
    user: UserRead,
    email: EmailStr,
    lang: str = "en",
    preview: bool = False,
):
    safe_username = html.escape(user.username)

    heading = t(lang, "account_creation.heading", username=safe_username)
    body_text = t(lang, "account_creation.body")
    cta = t(lang, "account_creation.cta")
    academy_link = (
        f'<a href="{ACADEMY_URL}/consultas" '
        'style="color: rgba(0,0,0,0.35); text-decoration: underline;">'
        f'{t(lang, "academy_link_text")}</a>'
    )

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        <p style="{STYLES['p']}">
            {body_text}
        </p>
        <a href="{ACADEMY_URL}" class="brand-btn" style="{STYLES['button']}">
            {cta}
        </a>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=t(lang, "account_creation.subject", username=safe_username),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note=t(lang, "account_creation.footer", academy_link=academy_link),
        ),
    )


def send_password_reset_email(
    generated_reset_code: str,
    user: UserRead,
    organization: OrganizationRead,
    email: EmailStr,
    base_url: str,
    lang: str = "en",
    preview: bool = False,
):
    safe_username = html.escape(user.username)
    safe_code = html.escape(generated_reset_code)
    safe_email = quote(str(email), safe='')
    safe_code_param = quote(generated_reset_code, safe='')
    reset_url = f"{base_url}/auth/reset?email={safe_email}&amp;resetCode={safe_code_param}"

    heading = t(lang, "password_reset.heading")
    body_text = t(lang, "password_reset.body", username=safe_username)
    cta = t(lang, "password_reset.cta")

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        <p style="{STYLES['p']}">
            {body_text}
        </p>
        <div style="margin: 28px 0;">
            <span style="{STYLES['code']}">{safe_code}</span>
        </div>
        <a href="{reset_url}" class="brand-btn" style="{STYLES['button']}">
            {cta}
        </a>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=t(lang, "password_reset.subject"),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note=t(lang, "password_reset.footer_org"),
        ),
    )


def send_password_reset_email_platform(
    generated_reset_code: str,
    user: UserRead,
    email: EmailStr,
    base_url: str,
    lang: str = "en",
    preview: bool = False,
):
    safe_username = html.escape(user.username)
    safe_code = html.escape(generated_reset_code)
    safe_email = quote(str(email), safe='')
    safe_code_param = quote(generated_reset_code, safe='')
    # Misma pega que el de bienvenida: `/reset-password` cae en un redirect a
    # /login. La ruta que existe es `/auth/reset`.
    reset_url = f"{base_url}/auth/reset?email={safe_email}&amp;resetCode={safe_code_param}"

    heading = t(lang, "password_reset.heading")
    body_text = t(lang, "password_reset.body", username=safe_username)
    cta = t(lang, "password_reset.cta")

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        <p style="{STYLES['p']}">
            {body_text}
        </p>
        <div style="margin: 28px 0;">
            <span style="{STYLES['code']}">{safe_code}</span>
        </div>
        <a href="{reset_url}" class="brand-btn" style="{STYLES['button']}">
            {cta}
        </a>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=t(lang, "password_reset.subject"),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note=t(lang, "password_reset.footer_platform"),
        ),
    )


def send_invitation_email(
    email: EmailStr,
    org_name: str,
    inviter_username: str,
    signup_url: str,
    invite_code: Optional[str] = None,
    lang: str = "en",
    preview: bool = False,
):
    safe_org_name = html.escape(org_name)
    safe_inviter = html.escape(inviter_username)

    code_section = ""
    if invite_code:
        safe_code = html.escape(invite_code)
        code_hint = t(lang, "invitation.code_hint")
        code_section = f"""
        <div style="margin: 28px 0;">
            <span style="{STYLES['code']}">{safe_code}</span>
        </div>
        <p style="{STYLES['p']}">
            {code_hint}
        </p>"""
    else:
        code_section = f"""
        <p style="{STYLES['p']}">
            {t(lang, "invitation.no_code_hint")}
        </p>"""

    heading = t(lang, "invitation.heading")
    intro = t(lang, "invitation.intro", inviter=safe_inviter, org_name=safe_org_name)
    cta = t(lang, "invitation.cta", org_name=safe_org_name)

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        <p style="{STYLES['p']}">
            {intro}
        </p>
        {code_section}
        <a href="{signup_url}" class="brand-btn" style="{STYLES['button']}">
            {cta}
        </a>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=t(lang, "invitation.subject", org_name=safe_org_name),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note=t(lang, "invitation.footer", inviter=safe_inviter),
        ),
    )


def send_role_changed_email(
    email: EmailStr,
    username: str,
    org_name: str,
    new_role_name: str,
    lang: str = "en",
    preview: bool = False,
):
    """
    Send an email notifying a user that their role has changed in an organization.
    """
    safe_username = html.escape(username)
    safe_org_name = html.escape(org_name)
    safe_role_name = html.escape(new_role_name)

    heading = t(lang, "role_changed.heading")
    body_1 = t(
        lang, "role_changed.body_1",
        username=safe_username, org_name=safe_org_name, role=safe_role_name,
    )
    body_2 = t(lang, "role_changed.body_2")

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        <p style="{STYLES['p']}">
            {body_1}
        </p>
        <p style="{STYLES['p']}">
            {body_2}
        </p>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=t(lang, "role_changed.subject", org_name=safe_org_name),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note=t(lang, "role_changed.footer", org_name=safe_org_name),
        ),
    )


def send_email_verification_email(
    token: str,
    user: UserRead,
    organization: OrganizationRead | None,
    email: EmailStr,
    base_url: str,
    lang: str = "en",
    preview: bool = False,
):
    """
    Send email verification email with verification link.

    Args:
        token: Verification token
        user: User receiving the email
        organization: Organization context (can be None for no-org signups)
        email: Email address to send to
        base_url: Base URL for constructing the verification link
        lang: ISO 639-1 language code for email content (defaults to 'en')

    Returns:
        Boolean indicating if email was sent successfully
    """
    safe_username = html.escape(user.username)
    safe_token = quote(token, safe='')
    safe_user_uuid = quote(user.user_uuid, safe='')
    org_uuid = organization.org_uuid if organization else "none"
    safe_org_uuid = quote(org_uuid, safe='')
    verification_url = f"{base_url}/verify-email?token={safe_token}&amp;user={safe_user_uuid}&amp;org={safe_org_uuid}"

    heading = t(lang, "email_verification.heading")
    body_text = t(lang, "email_verification.body", username=safe_username)
    cta = t(lang, "email_verification.cta")
    copy_paste = t(lang, "email_verification.copy_paste")

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        <p style="{STYLES['p']}">
            {body_text}
        </p>
        <a href="{verification_url}" class="brand-btn" style="{STYLES['button']}">
            {cta}
        </a>
        <p style="{STYLES['link_text']}">
            {copy_paste}<br />{verification_url}
        </p>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=t(lang, "email_verification.subject"),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note=t(lang, "email_verification.footer"),
        ),
    )


# ============================================================================
# Automation emails (intern) — sample/test versions used until each automation
# is wired to real product events. All Spanish, all share the same _email_layout.
# ============================================================================


def send_payment_welcome_email(
    email: EmailStr,
    name: str,
    reset_code: str,
    base_url: str,
    preview: bool = False,
):
    """Trigger after Stripe confirms the payment: welcome + "set your password"
    in a single email so the student lands in the academy with one click."""
    safe_email = quote(str(email), safe='')
    safe_code_param = quote(reset_code, safe='')
    # OJO: la ruta es `/auth/crear-cuenta`. Sin el `/auth/`, el enlace cae en un
    # redirect a /login que se come el código, y el alumno que ACABA DE PAGAR no
    # puede crear su contraseña. Comprobado en producción: `/crear-cuenta`
    # devuelve 307 → /login.
    reset_url = f"{base_url}/auth/crear-cuenta?email={safe_email}&amp;resetCode={safe_code_param}"

    # "Welkom" en vez de "Bienvenido": en español habría que elegir género y la
    # mitad de los alumnos son alumnas. Es además la primera palabra de
    # neerlandés que se llevan, y la dice la escuela, no un formulario.
    nombre_saludo = (name or "").strip()
    # Sin coma: "Welkom Rida" es un saludo, "Welkom, Rida" es una frase que
    # empieza. El asunto de abajo lleva exactamente lo mismo.
    heading = f"Welkom {html.escape(nombre_saludo)}" if nombre_saludo else "Welkom a Holandés Nawar"
    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        <p style="{STYLES['p']}">
            Tu compra está confirmada. Ya tienes acceso a la formación A0-A1
            y a toda la escuela.
        </p>
        <p style="{STYLES['p']}">
            Para entrar la primera vez, crea tu contraseña pulsando el botón.
            El enlace vale durante 15 días.
        </p>
        <a href="{reset_url}" class="brand-btn" style="{STYLES['button']}">
            Crear mi contraseña y empezar
        </a>
        <div style="height: 32px; line-height: 32px;">&nbsp;</div>
        <p style="margin: 0; font-size: 14px; color: rgba(0,0,0,0.78); font-weight: 500; line-height: 1.7;">
            Nada más entrar verás <strong>«Primeros pasos»</strong>, con las tres
            cosas que conviene hacer el primer día. No lleva ni diez minutos.
        </p>
    """

    return send_email(
        dry_run=preview,
        to=email,
        # Solo "Welkom" y el nombre. El "crea tu contraseña" sobra en el
        # asunto: es lo que hay que hacer dentro, no de lo que va el correo, y
        # alargarlo hace que en el móvil se corte justo por el nombre — que es
        # lo único que consigue que lo abran.
        subject=(f"Welkom {nombre_saludo}" if nombre_saludo else "Welkom a Holandés Nawar"),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note="Recibes este correo porque acabas de comprar la formación. "
                        "Si no fuiste tú, contesta a este correo y lo miramos.",
        ),
    )


ESTILO_RESUMEN_ROTULO = "margin: 26px 0 6px 0; font-size: 13px; line-height: 1.4; color: #5b6478; font-weight: 600;"
ESTILO_RESUMEN_LINEA = "margin: 0 0 8px 0; font-size: 16px; line-height: 1.6; color: #1f2430; font-weight: 400;"
ESTILO_RESUMEN_ENLACE = "color: #025dc7; font-weight: 600; text-decoration: underline;"


def _resumen_enlace(texto: str, url: str) -> str:
    if not url:
        return ""
    return f' <a href="{html.escape(url, quote=True)}" class="carta-enlace" style="{ESTILO_RESUMEN_ENLACE}">{html.escape(texto)}</a>'


def cuerpo_del_resumen(resumen: dict, hoy=None) -> str:
    """Las partes del resumen semanal, en HTML. Solo salen las que traen algo.
    Todo lo que viene de la escuela (temas, nombres de clases) va escapado."""
    from src.services.notifications.resumen_semanal import cuando_cae, dia_corto

    def rotulo(texto: str) -> str:
        return f'<p class="carta-rotulo" style="{ESTILO_RESUMEN_ROTULO}">{html.escape(texto)}</p>'

    def linea(contenido: str) -> str:
        return f'<p style="{ESTILO_RESUMEN_LINEA}">{contenido}</p>'

    partes: list[str] = []

    clases = resumen.get("clases") or []
    if clases:
        partes.append(rotulo("En directo esta semana"))
        for c in clases:
            cuando = cuando_cae(c.get("fecha") or "", hoy) if hoy else f"el {dia_corto(c.get('fecha') or '')}"
            hora = f" a las {html.escape(c['hora'])}" if c.get("hora") else ""
            tema = f" Tema: {html.escape(c['tema'])}." if c.get("tema") else ""
            palabra = html.escape(c.get("palabra") or "clase")
            partes.append(
                linea(
                    f"<strong>{html.escape(c.get('curso') or '')}</strong>: tienes {palabra} {html.escape(cuando)}{hora}.{tema}"
                    + _resumen_enlace("Ver la " + (c.get("palabra") or "clase"), c.get("url") or "")
                )
            )

    f = resumen.get("formacion")
    if f:
        toca = f.get("toca") or {}
        partes.append(rotulo("Tu formación"))
        partes.append(linea(html.escape(f.get("texto") or "")))
        if toca.get("clase"):
            antes = "Dejaste a medias" if toca.get("a_medias") else "Te toca"
            modulo = f" ({html.escape(toca['modulo'])})" if toca.get("modulo") else ""
            partes.append(linea(f"{antes}: <strong>{html.escape(toca['clase'])}</strong>{modulo}."))
        if f.get("url"):
            partes.append(
                f'<p style="margin: 14px 0 6px 0;"><a href="{html.escape(f["url"], quote=True)}" class="brand-btn" '
                f'style="{STYLES["button"]}">{html.escape(txt("weekly_digest", "boton"))}</a></p>'
            )

    tareas = resumen.get("tareas") or []
    corregidas = resumen.get("corregidas") or []
    if tareas or corregidas:
        partes.append(rotulo("Tu tarea"))
        for c in corregidas:
            de = f" de «{html.escape(c['tema'])}»" if c.get("tema") else ""
            quien = f"{html.escape(c['por'])} ha corregido tu tarea{de}." if c.get("por") else f"Tu tarea{de} ya está corregida."
            partes.append(linea(quien + _resumen_enlace("Ver la corrección", c.get("url") or "")))
        for t in tareas:
            de = f" de «{html.escape(t['tema'])}»" if t.get("tema") else ""
            hasta = f" Tienes hasta el {html.escape(t['hasta'])}." if t.get("hasta") else ""
            partes.append(linea(f"Te queda por entregar la tarea{de}.{hasta}" + _resumen_enlace("Hacer la tarea", t.get("url") or "")))

    lectura = resumen.get("lectura")
    if lectura and lectura.get("titulo"):
        partes.append(rotulo("Lectura de la semana"))
        partes.append(linea(f"«{html.escape(lectura['titulo'])}»." + _resumen_enlace("Leerla", lectura.get("url") or "")))

    return "\n".join(partes)


def send_weekly_digest_email(
    email: EmailStr,
    name: str = "alumno/a",
    resumen: Optional[dict] = None,
    baja_url: str = "",
    hoy=None,
    preview: bool = False,
):
    """El resumen semanal del alumno (lunes por la mañana).

    `resumen` es lo que arma `services/notifications/resumen_semanal.py` con
    los datos de ESE alumno: sus clases en directo de la semana, cómo va en la
    formación y qué le toca, su tarea y la lectura. Sin él, un ejemplo creíble
    (para el catálogo de correos). `baja_url`: su enlace para no recibirlo más.
    Es una carta: letra grande, sin banner, y se contesta a info@.
    """
    if resumen is None:
        from src.services.notifications.resumen_semanal import resumen_de_ejemplo

        resumen = resumen_de_ejemplo(hoy)
    nombre = name if name and name != "alumno/a" else (resumen.get("nombre") or "alumno/a")
    heading = txt("weekly_digest", "titulo", nombre=html.escape(nombre))
    pie = html.escape(txt("weekly_digest", "pie"))
    baja = (
        f' <a href="{html.escape(baja_url, quote=True)}" style="color: #8a90a0; text-decoration: underline;">No quiero recibir este resumen</a>.'
        if baja_url
        else ""
    )

    body_content = "\n".join(
        p
        for p in [
            f'<p style="margin: 0 0 12px 0; font-size: 21px; line-height: 1.3; color: #0a1656; font-weight: 600;">{heading}</p>',
            parrafos(txt("weekly_digest", "cuerpo", nombre=nombre), ESTILO_CARTA_P.replace("0 0 18px 0", "0 0 4px 0")),
            cuerpo_del_resumen(resumen, hoy),
            '<div style="height: 26px; line-height: 26px; font-size: 0;">&nbsp;</div>',
            parrafos(txt("weekly_digest", "cierre", nombre=nombre), ESTILO_CARTA_P),
            f'<p class="carta-rotulo" style="margin: 8px 0 0 0; font-size: 12px; line-height: 1.6; color: #8a90a0;">{pie}{baja}</p>',
        ]
        if p
    )

    return send_email(
        dry_run=preview,
        to=email,
        subject=txt("weekly_digest", "asunto", nombre=nombre),
        body=_carta_layout(title=heading, body_content=body_content),
        reply_to=SUPPORT_EMAIL,
    )


# ⚠️ Los títulos (`titulo`) se montan con variables que YA vienen escapadas
# (`safe_nombre`, `safe_module`…), así que **no se vuelven a escapar**. Hacerlo
# convertía un módulo llamado "Familie & vrienden" en "Familie &amp; vrienden"
# a la vista del alumno: el `&` se escapaba dos veces y la segunda se quedaba
# escrita. Los textos sueltos que NO pasan por una variable —los botones— sí
# se escapan, porque ahí el texto llega tal cual del panel.
def send_module_unlocked_email(
    email: EmailStr,
    name: str = "alumno/a",
    module_name: str = "Module 2 — Familie & vrienden",
    lesson_count: int = 11,
    preview: bool = False,
):
    """Notificación: el alumno acaba de desbloquear un nuevo módulo."""
    safe_name = html.escape(name)
    safe_module = html.escape(module_name)
    vars_ = {"nombre": safe_name, "modulo": safe_module, "lecciones": lesson_count}
    heading = txt("module_unlocked", "titulo", **vars_)
    # ⚠️ Al CUERPO las variables van SIN escapar: parrafos() escapa el texto
    # entero después de rellenarlo. Pasarle las safe_ era escaparlas dos veces
    # y "Familie & vrienden" salía como "Familie &amp; vrienden" a la vista del
    # alumno (se vio en el panel el 21/09). El título sí lleva las safe_,
    # porque va directo al <h1>. Vale para todos los cuerpos de este archivo.

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        {parrafos(txt("module_unlocked", "cuerpo", nombre=name, modulo=module_name, lecciones=lesson_count), STYLES['p'])}
        <a href="{RUTA_FORMACION_URL}" class="brand-btn" style="{STYLES['button']}">
            {html.escape(txt("module_unlocked", "boton"))}
        </a>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=txt("module_unlocked", "asunto", nombre=name, modulo=module_name, lecciones=lesson_count),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note=txt("module_unlocked", "pie"),
        ),
    )


def send_announcement_email(
    email: EmailStr,
    name: str = "alumno/a",
    title: str = "Nueva quedada online el jueves",
    excerpt: str = "El jueves a las 19h tenemos sesión de conversación en grupo. Te esperamos.",
    url: str = "",
    preview: bool = False,
):
    """Anuncio nuevo publicado en la escuela."""
    safe_name = html.escape(name)
    safe_title = html.escape(title)
    safe_excerpt = html.escape(excerpt)
    heading = "Nuevo anuncio en la escuela"

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        <p style="{STYLES['p']}">
            Hola {safe_name}, tenemos algo nuevo que contarte:
        </p>
        <div style="border-left: 3px solid #4da3ff; padding: 4px 0 4px 14px; margin: 0 0 22px 0;">
            <p style="margin: 0 0 6px 0; font-size: 15px; font-weight: 800; color: #1D0084; line-height: 1.4;">
                {safe_title}
            </p>
            <p style="margin: 0; font-size: 14px; color: rgba(0,0,0,0.78); line-height: 1.6;">
                {safe_excerpt}
            </p>
        </div>
        <div style="margin: 6px 0 30px 0;">
            <a href="{url or ACADEMY_URL}" class="brand-btn" style="{STYLES['button']}">
                Ver los detalles
            </a>
        </div>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=f"Anuncio: {title}",
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note="Recibes los anuncios importantes para no perderte nada.",
        ),
    )


def send_consulta_answered_email(
    email: EmailStr,
    name: str = "alumno/a",
    question_excerpt: str = "¿Cuándo uso 'de' y cuándo 'het' en holandés?",
    link: str | None = None,
    preview: bool = False,
):
    """Notificación: el equipo respondió una consulta del alumno.

    ``link`` is the deep-link the CTA points to. When omitted (test
    endpoint, legacy caller) we fall back to the generic /consultas page
    on the academy. When the consultas Supabase webhook calls us with a
    specific consulta id we honour that link so the student lands on the
    answer directly.
    """
    safe_name = html.escape(name)
    safe_question = html.escape(question_excerpt)
    heading = txt("consulta_answered", "titulo", nombre=safe_name)
    target_link = link if link else f"{ACADEMY_URL}/consultas"

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        {parrafos(txt("consulta_answered", "cuerpo", nombre=name), STYLES['p'])}
        <div style="border-left: 3px solid #DDE6F5; padding: 4px 0 4px 14px; margin: 0 0 22px 0;">
            <p style="margin: 0; font-size: 14px; color: rgba(0,0,0,0.65); line-height: 1.6; font-style: italic;">
                "{safe_question}"
            </p>
        </div>
        {parrafos(txt("consulta_answered", "cierre"), STYLES['p'])}
        <a href="{target_link}" class="brand-btn" style="{STYLES['button']}">
            {html.escape(txt("consulta_answered", "boton"))}
        </a>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=txt("consulta_answered", "asunto", nombre=name),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note="Recibes esto cuando contestamos a una consulta que abriste.",
        ),
    )


def send_new_direct_message_email(
    email: EmailStr,
    name: str = "alumno/a",
    preview: bool = False,
):
    """Aviso de que el equipo le ha escrito por mensaje directo.

    A propósito NO cuenta lo que dice el mensaje: el correo solo avisa y el
    contenido se lee dentro de la escuela. Así ni se filtra una conversación
    privada por el correo ni se le quita la razón de entrar.
    """
    safe_name = html.escape(name)
    heading = txt("new_direct_message", "titulo", nombre=safe_name)

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        {parrafos(txt("new_direct_message", "cuerpo", nombre=name), STYLES['p'])}
        <a href="{ACADEMY_URL}/mensajes" class="brand-btn" style="{STYLES['button']}">
            {html.escape(txt("new_direct_message", "boton"))}
        </a>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=txt("new_direct_message", "asunto", nombre=name),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note=txt("new_direct_message", "pie"),
        ),
    )


def send_recordatorio_alumno_email(
    email: EmailStr,
    asunto: str = "Ana, esta semana no has entrado a la escuela",
    texto: str = "Hola Ana:\n\nEsta semana no has entrado a la escuela. Recuerda que *cada día suma*.",
    seguir_url: str = "",
    victoria_url: str = "",
    consulta_url: str = "",
    botones: Optional[dict] = None,
    preview: bool = False,
):
    """Recordatorio a un alumno que lleva días sin entrar. Lo manda el equipo A
    MANO desde Panel → Alumnos → Progreso (`services/panel/recordatorio.py`).

    El texto llega ya rellenado y en plano: `parrafos()` lo escapa entero, así
    que lo que se teclee en el panel no puede meter etiquetas.
    """
    from src.services.panel.recordatorio import colocar_botones

    b = {"seguir": "Seguir donde lo dejé", "victoria": "Compartir una victoria", "consulta": "Hacer una consulta"}
    b.update({k: v for k, v in (botones or {}).items() if isinstance(v, str) and v.strip()})
    urls = {
        "seguir": seguir_url or RUTA_FORMACION_URL,
        "victoria": victoria_url or ACADEMY_URL,
        "consulta": consulta_url or ACADEMY_URL,
    }
    secundario = (
        "display: inline-block; padding: 12px 22px; background-color: #ffffff; "
        "color: #025dc7; text-decoration: none; border-radius: 10px; border: 1.5px solid #cfe3ff; "
        "font-size: 14px; font-weight: 700; line-height: 1;"
    )
    # Cada botón justo debajo de la frase que lo explica (ver colocar_botones).
    partes = []
    for tipo, valor in colocar_botones(texto):
        if tipo == "texto":
            partes.append(parrafos(valor, STYLES["p"]))
        else:
            estilo = STYLES["button"] if valor == "seguir" else secundario
            clase = ' class="brand-btn"' if valor == "seguir" else ""
            partes.append(
                f'<div style="margin: 0 0 26px 0;"><a href="{html.escape(urls[valor])}"{clase} style="{estilo}">'
                f"{html.escape(b[valor])}</a></div>"
            )
    body_content = f"""
        <h1 style="{STYLES['h1']}">{html.escape(asunto)}</h1>
        <div style="text-align: left;">
            {''.join(partes)}
        </div>
    """
    return send_email(
        dry_run=preview,
        to=email,
        subject=asunto,
        body=_email_layout(title=asunto, body_content=body_content),
    )


def _carta_con_botones(texto: str, botones: Optional[list] = None) -> list[str]:
    """El texto de una carta (escapado) con sus botones, en trozos de HTML.

    `botones` = [(marca, texto, url)]. Cada uno va donde el texto lleve su
    marca en una línea sola («[boton]»); el que no tenga sitio, al final."""
    marcas = {m: (t, u) for m, t, u in (botones or []) if t and u}
    secundario = (
        "display: inline-block; padding: 12px 22px; background-color: #ffffff; "
        "color: #025dc7; text-decoration: none; border-radius: 10px; border: 1.5px solid #cfe3ff; "
        "font-size: 15px; font-weight: 700; line-height: 1;"
    )
    principal = STYLES["button"].replace("font-size: 14px", "font-size: 15px")

    def boton(marca: str, primero: bool) -> str:
        t, u = marcas[marca]
        estilo = principal if primero else secundario
        clase = ' class="brand-btn"' if primero else ""
        return (
            f'<div style="margin: 4px 0 26px 0;"><a href="{html.escape(u)}"{clase} style="{estilo}">'
            f"{html.escape(t)}</a></div>"
        )

    partes: list[str] = []
    puestos: list[str] = []
    bloque: list[str] = []
    for linea in (texto or "").split("\n"):
        m = linea.strip()
        if m.startswith("[") and m.endswith("]") and m[1:-1] in marcas and m[1:-1] not in puestos:
            partes.append(parrafos("\n".join(bloque), ESTILO_CARTA_P))
            bloque = []
            partes.append(boton(m[1:-1], not puestos))
            puestos.append(m[1:-1])
        else:
            bloque.append(linea)
    partes.append(parrafos("\n".join(bloque), ESTILO_CARTA_P))
    for marca in marcas:
        if marca not in puestos:
            partes.append(boton(marca, not puestos))
            puestos.append(marca)
    return partes


def send_correo_reserva_email(
    email: EmailStr,
    asunto: str = "Un mensaje de Rida antes de tu llamada",
    texto: str = "¡Hola, Ana!\n\nSoy Rida Nawar, el fundador de Holandés Nawar.",
    preview: bool = False,
    botones: Optional[list] = None,
):
    """El correo de Rida a quien acaba de reservar una llamada (27/10/2026).
    Sale solo, una vez por persona, cuando Calendly avisa de la reserva
    (`services/contactos/correo_reserva.py`).

    Es una carta (`_carta_layout`): letra de 16 px y
    sin «El equipo de Nawar» al pie, porque la firma Rida dentro del texto. El
    texto llega ya rellenado y en plano: `parrafos()` lo escapa entero. Si la
    persona contesta, la respuesta va a info@ (no al noreply del remitente).
    """
    return send_email(
        dry_run=preview,
        to=email,
        subject=asunto,
        body=_carta_layout(title=asunto, body_content="".join(_carta_con_botones(texto, botones))),
        reply_to=SUPPORT_EMAIL,
    )


def send_carta_ebook_email(
    email: EmailStr,
    asunto: str,
    texto: str,
    botones: Optional[list] = None,
    baja_url: str = "",
    preview: bool = False,
    por_que: str = "Te escribimos porque compraste el ebook de Holandés Nawar.",
    baja_texto: str = "No quiero recibir más correos de esta campaña",
):
    """Los correos del ebook de Black Friday (28/10/2026): la entrega del PDF
    y la campaña que le sigue (`services/ebook/ebook.py`). Cartas de Rida,
    como la de la reserva (`_carta_layout`).

    `botones` = [(marca, texto, url)]. El texto pone cada botón donde lleve su
    marca en una línea sola («[descarga]», «[boton]»); el que no tenga sitio
    va al final. Con `baja_url`, una línea para darse de baja al pie: la
    campaña es publicidad y la ley pide poder salir con un clic. `por_que`
    dice por qué le escribimos: a quien solo desbloqueó la oferta no se le
    puede decir que compró (29/10).
    """
    partes = _carta_con_botones(texto, botones)
    if baja_url:
        partes.append(
            '<p style="margin: 8px 0 0 0; font-size: 12px; line-height: 1.6; color: #8a90a0;">'
            f"{html.escape(por_que)} "
            f'<a href="{html.escape(baja_url)}" style="color: #8a90a0; text-decoration: underline;">'
            f"{html.escape(baja_texto)}</a>.</p>"
        )
    return send_email(
        dry_run=preview,
        to=email,
        subject=asunto,
        body=_carta_layout(title=asunto, body_content="\n".join(p for p in partes if p)),
        reply_to=SUPPORT_EMAIL,
    )


def send_llamada_pedida_email(
    email: EmailStr,
    llamada: dict,
    preview: bool = False,
):
    """Aviso AL EQUIPO (no al alumno): alguien ha terminado la cualificación
    de /agendar. Lleva sus datos y todas sus respuestas, para poder llamarle
    desde el móvil sin abrir el panel. El botón lleva a Panel → Llamadas.

    No está en el catálogo de correos automáticos del panel a propósito:
    aquel es la lista de lo que recibe el alumno.
    """
    nombre = html.escape(llamada.get("name") or llamada.get("email") or "Alguien")
    correo = html.escape(llamada.get("email") or "")
    telefono = html.escape(llamada.get("phone") or "")
    apto = bool(llamada.get("apto"))
    puntos = int(llamada.get("puntuacion") or 0)
    motivo = (llamada.get("motivo_fuera") or "").strip()
    encaja = (
        "Encaja: se le ofrece la llamada"
        if apto
        else f"No encaja por ahora: {html.escape(motivo)}. Se le mandó a la guía"
        if motivo
        else "No encaja por ahora: se le mandó a la guía"
    )
    color = "#0E9F6E" if apto else "#8A6A2A"

    filas = "".join(
        f"""
        <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #f0f0f0; font-size: 13px; color: rgba(0,0,0,0.55); vertical-align: top; width: 45%;">{html.escape(str(r.get('pregunta', '')))}</td>
            <td style="padding: 8px 0 8px 12px; border-bottom: 1px solid #f0f0f0; font-size: 13px; color: #000; font-weight: 600; vertical-align: top;">{html.escape(str(r.get('respuesta', '')))}</td>
        </tr>"""
        for r in (llamada.get("respuestas") or [])
    )
    tel_num = "".join(ch for ch in (llamada.get("phone") or "") if ch.isdigit())
    wa = f"https://wa.me/{tel_num}" if tel_num else ""
    vino_de = llamada.get("vino_de") or ""
    vio_precio = "ya vio el precio" if llamada.get("vio_precio") else "sin rastro de haber visto el precio"

    body_content = f"""
        <h1 style="{STYLES['h1']}">{nombre} ha pedido una llamada</h1>
        <p style="margin: 0 0 6px 0; font-size: 14px; font-weight: 700; color: {color};">{encaja} · {puntos} puntos</p>
        <p style="{STYLES['p']}">
            {correo}{' · ' + telefono if telefono else ''}<br>
            <span style="color: rgba(0,0,0,0.55);">{('Vino de ' + html.escape(vino_de) + ' · ') if vino_de else ''}{vio_precio}</span>
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" style="width: 100%; text-align: left; margin: 0 0 24px 0;">{filas}</table>
        <a href="{ACADEMY_URL}/dash/estadisticas?tab=llamadas" class="brand-btn" style="{STYLES['button']}">Ver en el panel</a>
        {f'<p style="margin: 16px 0 0 0; font-size: 13px;"><a href="{wa}" style="color: #025dc7; font-weight: 600;">Escribirle por WhatsApp</a></p>' if wa else ''}
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=f"Llamada pedida: {llamada.get('name') or llamada.get('email') or 'alguien'}"
        + (" · encaja" if apto else " · no encaja"),
        body=_email_layout(
            title=f"{nombre} ha pedido una llamada",
            body_content=body_content,
            footer_note="Recibes esto porque eres administrador de la escuela y alguien terminó el formulario de agendar llamada.",
        ),
    )


def _llamada_datos(d: dict) -> tuple[str, str, str]:
    """Nombre, línea de contacto y botón de WhatsApp de una llamada."""
    nombre = html.escape(d.get("nombre") or d.get("email") or "Alguien")
    contacto = " · ".join(html.escape(x) for x in (d.get("email") or "", d.get("telefono") or "") if x)
    tel_num = "".join(ch for ch in (d.get("telefono") or "") if ch.isdigit())
    wa = (
        f'<p style="margin: 16px 0 0 0; font-size: 13px;"><a href="https://wa.me/{tel_num}" style="color: #025dc7; font-weight: 600;">Escribirle por WhatsApp</a></p>'
        if tel_num
        else ""
    )
    return nombre, contacto, wa


def send_llamada_agendada_email(email: EmailStr, datos: dict, preview: bool = False):
    """Aviso AL EQUIPO (22/10/2026): alguien ha reservado una llamada. Le llega
    a quien reparte las llamadas entre los closers (o a los administradores si
    no hay nadie puesto), para que diga en el panel quién la atiende.

    datos: nombre, email, telefono, cuando ("jue 23 oct · 18:00", o vacío si
    aún no se sabe: la web avisa de la reserva sin la hora). Con `closer`
    (31/10, Calendly Teams): Calendly ya se la dio a ese closer por turnos; el
    aviso es solo para estar al tanto, sin nada que repartir."""
    nombre, contacto, wa = _llamada_datos(datos)
    cuando = html.escape(datos.get("cuando") or "")
    closer = html.escape(str(datos.get("closer") or "").strip().split(" ")[0])
    if closer:
        que_hacer = (
            f'<p style="{STYLES["p"]}">La lleva <strong>{closer}</strong>: Calendly se la ha dado por turnos y ya '
            "le ha llegado a su correo y a su calendario. No tienes que hacer nada.</p>"
        )
        boton = f'<a href="{ACADEMY_URL}/dash/estadisticas?tab=matriculas&mesa=ventas" class="brand-btn" style="{STYLES["button"]}">Ver en Ventas</a>'
        pie = "Recibes esto para estar al tanto de las llamadas que se reservan."
    else:
        que_hacer = f'<p style="{STYLES["p"]}">Está en <strong>Por asignar</strong>: dile en el panel quién la atiende.</p>'
        boton = f'<a href="{ACADEMY_URL}/dash/estadisticas?tab=matriculas&mesa=ventas" class="brand-btn" style="{STYLES["button"]}">Repartirla</a>'
        pie = "Recibes esto porque repartes las llamadas entre los closers de la escuela."
    body_content = f"""
        <h1 style="{STYLES['h1']}">{nombre} ha reservado una llamada</h1>
        <p style="{STYLES['p']}">
            {('<strong>' + cuando + '</strong><br>') if cuando else ''}{contacto}
        </p>
        {que_hacer}
        {boton}
        {wa}
    """
    return send_email(
        dry_run=preview,
        to=email,
        subject=f"Llamada nueva: {datos.get('nombre') or datos.get('email') or 'alguien'}"
        + (f" · {datos.get('cuando')}" if datos.get("cuando") else "")
        + (f" · la lleva {str(datos.get('closer') or '').strip().split(' ')[0]}" if closer else ""),
        body=_email_layout(
            title=f"{nombre} ha reservado una llamada",
            body_content=body_content,
            footer_note=pie,
        ),
    )


def send_llamada_asignada_email(email: EmailStr, datos: dict, preview: bool = False):
    """Aviso AL CLOSER (22/10/2026): le han pasado una llamada. datos: nombre,
    email, telefono, cuando, por (quién se la ha pasado), enlace (para entrar a
    la videollamada, si se sabe). Con `vuelve` (28/10): alguien que ya llevaba
    ha reservado otra llamada (tras un No show, o agendada desde el panel).
    Con `lead` (31/10): le han pasado una matrícula de Leads, aún sin llamada:
    hay que llamarla, no entrar a una videollamada. Con `calendly` (04/11):
    Calendly le dio la llamada por turnos; la escuela le avisa también, porque
    el aviso de Calendly va al correo de SU cuenta de Calendly, que puede no
    ser el suyo (la de Diego es la cuenta del administrador)."""
    nombre, contacto, wa = _llamada_datos(datos)
    cuando = html.escape(datos.get("cuando") or "")
    por = html.escape(datos.get("por") or "")
    vuelve = bool(datos.get("vuelve"))
    lead = bool(datos.get("lead")) and not vuelve
    calendly = bool(datos.get("calendly")) and not vuelve and not lead
    # Cambio de hora (12/11): Calendly crea una reunión nueva con otro enlace y
    # el del correo de antes deja de valer.
    cambio = bool(datos.get("cambio")) and not lead
    if cambio:
        vuelve = calendly = False
    if cambio:
        titulo = "Ha cambiado la hora de una llamada"
    elif lead:
        titulo = "Te han pasado una matrícula"
    elif calendly:
        titulo = "Te ha tocado una llamada"
    else:
        titulo = "Ha reservado una llamada contigo" if vuelve else "Te han pasado una llamada"
    enlace = datos.get("enlace") or ""
    entrar = (
f'<p style="margin: 16px 0 0 0; font-size: 13px;"><a href="{html.escape(enlace)}" style="color: #025dc7; font-weight: 600;">{"Enlace NUEVO de la videollamada" if datos.get("cambio") else "Enlace de la videollamada"}</a></p>'
        if enlace.startswith("http") and not lead
        else ""
    )
    if cambio:
        quien = (
            '<p style="' + STYLES['p'] + '">La hora nueva es la de arriba. <strong>El enlace de antes ya no vale</strong>: '
            + (
                "entra con el de abajo."
                if enlace.startswith("http")
                else "el nuevo aún no ha llegado de Calendly. Míralo en Llamadas, en la tarjeta de la hora nueva."
            )
            + "</p>"
        )
    elif vuelve:
        quien = '<p style="' + STYLES['p'] + '">Ya la llevabas tú, así que no pasa por «Por asignar».</p>'
    elif lead:
        quien = (
            '<p style="' + STYLES['p'] + '">'
            + (f"Te la ha pasado {por}. " if por else "")
            + "Aún no tiene llamada: está en Leads con tu nombre. Llámala o escríbele cuanto antes.</p>"
        )
    elif calendly:
        quien = (
            '<p style="' + STYLES['p'] + '">Te la ha dado Calendly por turnos: ya está en tu calendario'
            " y en Matrículas → Ventas con tu nombre.</p>"
        )
    else:
        quien = ('<p style="' + STYLES['p'] + '">Te la ha pasado ' + por + '.</p>') if por else ''
    mesa = "leads" if lead else "ventas"
    body_content = f"""
        <h1 style="{STYLES['h1']}">{titulo}</h1>
        <p style="{STYLES['p']}">
            <strong>{nombre}</strong>{(' · ' + cuando) if cuando and not lead else ''}<br>
            {contacto}
        </p>
        {quien}
        <a href="{ACADEMY_URL}/dash/estadisticas?tab=matriculas&mesa={mesa}" class="brand-btn" style="{STYLES['button']}">Ver su ficha</a>
        {entrar}
        {wa}
    """
    asunto = (
        "Ha cambiado la hora de una llamada" if cambio
        else "Te han pasado una matrícula" if lead
        else "Ha reservado llamada contigo" if vuelve
        else "Te ha tocado una llamada" if calendly
        else "Te han pasado una llamada"
    )
    return send_email(
        dry_run=preview,
        to=email,
        subject=f"{asunto}: {datos.get('nombre') or datos.get('email') or 'alguien'}"
        + (f" · {datos.get('cuando')}" if datos.get("cuando") and not lead else ""),
        body=_email_layout(
            title=titulo,
            body_content=body_content,
            footer_note="Recibes esto porque eres closer de la escuela.",
        ),
    )


def send_plazo_fallido_email(
    email: EmailStr,
    plan: dict,
    preview: bool = False,
):
    """Aviso AL EQUIPO: no entró un cobro de un plan de pagos propio (3
    plazos, ver services/payments/plazos.py). Uno por factura, no uno por
    cada reintento de Stripe. El acceso NO se quita solo: lo decide el equipo.
    """
    nombre = html.escape(plan.get("nombre") or plan.get("email") or "Alguien")
    correo = html.escape(plan.get("email") or "")
    telefono = html.escape(plan.get("telefono") or "")
    fallo = html.escape(plan.get("fallo") or "No se pudo cobrar un pago del plan.")
    pagado = f"{int(plan.get('pagado_cents') or 0) / 100:.2f}".replace(".", ",")
    total = f"{int(plan.get('total_cents') or 0) / 100:.2f}".replace(".", ",")
    tel_num = "".join(ch for ch in (plan.get("telefono") or "") if ch.isdigit())
    wa = f"https://wa.me/{tel_num}" if tel_num else ""

    # Con la regla de los plazos sin pagar encendida (pausa.py) llega
    # `dias_pausa`; apagada, la frase de siempre.
    dias_pausa = int(plan.get("dias_pausa") or 0)
    acceso_txt = (
        f"Sigue teniendo acceso a la escuela. Si no paga, a los {dias_pausa} días su acceso a la formación y a las clases quedará en pausa solo (Panel → Dinero → Pagos a plazos)."
        if dias_pausa > 0
        else "Sigue teniendo acceso a la escuela: si hay que quitárselo, es en Panel → Alumnos → Usuarios."
    )
    body_content = f"""
        <h1 style="{STYLES['h1']}">Un pago a plazos no ha entrado</h1>
        <p style="{STYLES['p']}"><strong>{nombre}</strong><br>{correo}{' · ' + telefono if telefono else ''}</p>
        <p style="{STYLES['p']}">{fallo}</p>
        <p style="{STYLES['p']}">Lleva pagados {pagado} € de {total} € ({int(plan.get('cuotas_pagadas') or 0)} de {int(plan.get('cuotas') or 0)} pagos). {acceso_txt}</p>
        <p style="{STYLES['p']}">{'A la alumna o alumno le ha llegado un correo con un botón para pagar esta cuota.' if plan.get('alumno_avisado') else 'No se le ha podido mandar el correo para pagar esta cuota: escríbele.'}</p>
        <a href="{ACADEMY_URL}/dash/estadisticas?tab=plazos" class="brand-btn" style="{STYLES['button']}">Ver en el panel</a>
        {f'<p style="margin: 16px 0 0 0; font-size: 13px;"><a href="{wa}" style="color: #025dc7; font-weight: 600;">Escribirle por WhatsApp</a></p>' if wa else ''}
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=f"Pago a plazos sin cobrar: {plan.get('nombre') or plan.get('email') or 'alguien'}",
        body=_email_layout(
            title="Un pago a plazos no ha entrado",
            body_content=body_content,
            footer_note="Recibes esto porque eres administrador de la escuela.",
        ),
    )


def send_cambio_closer_email(email: EmailStr, datos: dict, preview: bool = False):
    """Aviso A LOS ADMINISTRADORES (19/12/2026): alguien del equipo ha cambiado
    el closer de un lead que ya tenía uno, con el motivo que escribió. Así el
    administrador sabe qué pasa y, si el motivo no tiene sentido, le escribe.
    datos: nombre, email (del lead), antes, despues, por, motivo."""
    nombre = html.escape(datos.get("nombre") or datos.get("email") or "Un lead")
    correo = html.escape(datos.get("email") or "")
    antes = html.escape(datos.get("antes") or "nadie")
    despues = html.escape(datos.get("despues") or "nadie (vuelve a «Por asignar»)")
    por = html.escape(datos.get("por") or "Alguien del equipo")
    motivo = html.escape((datos.get("motivo") or "").strip()) or "<em>No ha escrito ningún motivo.</em>"
    body_content = f"""
        <h1 style="{STYLES['h1']}">Cambio de closer</h1>
        <p style="{STYLES['p']}"><strong>{nombre}</strong><br>{correo}</p>
        <p style="{STYLES['p']}"><strong>{por}</strong> ha pasado este lead de <strong>{antes}</strong> a <strong>{despues}</strong>.</p>
        <p style="{STYLES['p']}">Motivo:</p>
        <p style="{STYLES['p']} padding: 12px 16px; background: #F0F5FF; border-radius: 10px;">{motivo}</p>
        <a href="{ACADEMY_URL}/dash/estadisticas?tab=matriculas" class="brand-btn" style="{STYLES['button']}">Ver en Matrículas</a>
    """
    return send_email(
        dry_run=preview,
        to=email,
        subject=f"Cambio de closer: {datos.get('nombre') or datos.get('email') or 'un lead'} ({datos.get('antes') or 'nadie'} → {datos.get('despues') or 'nadie'})",
        body=_email_layout(
            title="Cambio de closer",
            body_content=body_content,
            footer_note="Recibes esto porque eres administrador de la escuela.",
        ),
    )


def send_plazo_fallido_alumno_email(
    email: EmailStr,
    datos: dict,
    preview: bool = False,
):
    """Aviso AL ALUMNO: no entró un cobro de su plan de pagos (20/10/2026, "si
    alguien no se le hizo la domiciliación bancaria, que le llegue un mail").
    Uno por factura, a la vez que el del equipo. Lleva el botón a la página de
    Stripe de ESA factura (`hosted_invoice_url`), donde puede pagarla con otra
    tarjeta (y los métodos que tenga activados la cuenta de Stripe); si se
    paga ahí, el plan sigue solo."""
    nombre = html.escape((datos.get("nombre") or "").split(" ")[0] or "")
    numero = int(datos.get("numero") or 0)
    cuotas = int(datos.get("cuotas") or 0)
    importe = f"{int(datos.get('importe_cents') or 0) / 100:.2f}".replace(".", ",").replace(",00", "")
    reintento = html.escape(datos.get("reintento") or "")
    pagar_url = html.escape(datos.get("pagar_url") or "", quote=True)

    boton = (
        f'<a href="{pagar_url}" class="brand-btn" style="{STYLES["button"]}">Pagar este pago ahora</a>'
        if pagar_url
        else ""
    )
    # La regla de los plazos sin pagar (23/11/2026, services/payments/pausa.py):
    # SOLO si está encendida llega `dias_pausa` y el correo dice cuántos días
    # hay. Apagada (como nace), la frase es la de siempre.
    dias_pausa = int(datos.get("dias_pausa") or 0)
    sigue = (
        f"De momento sigues teniendo acceso a la escuela. Si el pago sigue pendiente dentro de {dias_pausa} días, "
        "tu acceso a la formación y a las clases quedará en pausa hasta que se ponga al día; en cuanto pagues, vuelve solo."
        if dias_pausa > 0
        else "De momento sigues teniendo acceso a la escuela."
    )
    body_content = f"""
        <h1 style="{STYLES['h1']}">No hemos podido cobrar tu pago</h1>
        <p style="{STYLES['p']}">Hola{(' ' + nombre) if nombre else ''},</p>
        <p style="{STYLES['p']}">Hemos intentado cobrar el pago {numero} de {cuotas} de tu Formación Nawar A0-A1 ({importe} €) y no ha entrado. Suele pasar si la tarjeta ha caducado, si ese día no había saldo o si el banco ha devuelto la domiciliación.</p>
        {f'<p style="{STYLES["p"]}">Lo volveremos a intentar el {reintento}. Si prefieres solucionarlo ya, puedes pagarlo ahora, por ejemplo con otra tarjeta:</p>' if reintento and pagar_url else ''}
        {f'<p style="{STYLES["p"]}">Puedes pagarlo ahora, por ejemplo con otra tarjeta:</p>' if pagar_url and not reintento else ''}
        {boton}
        <p style="{STYLES['p']}; margin-top: 24px;">{sigue} Si ya lo has solucionado, ignora este correo. Si tienes cualquier duda, escríbenos a info@holandesnawar.com.</p>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=f"No hemos podido cobrar tu pago {numero} de {cuotas}",
        body=_email_layout(
            title="No hemos podido cobrar tu pago",
            body_content=body_content,
        ),
    )


def send_recordatorio_cobro_email(
    email: EmailStr,
    datos: dict,
    preview: bool = False,
):
    """AL ALUMNO: recordatorio de una cuota del plan a plazos que sigue sin
    pagar (03/12/2026, services/payments/avisos_cobro.py). Dos tonos:
    `paso` 2 (a los 3 días, cercano) y `paso` 3 (a los 7 días, último aviso,
    más firme). Con `pausa_el` (la regla de los plazos sin pagar encendida)
    dice el día en que su acceso queda en pausa."""
    from datetime import date as _date

    paso = int(datos.get("paso") or 2)
    nombre = html.escape((datos.get("nombre") or "").split(" ")[0] or "")
    numero = int(datos.get("numero") or 0)
    cuotas = int(datos.get("cuotas") or 0)
    importe = f"{int(datos.get('importe_cents') or 0) / 100:.2f}".replace(".", ",").replace(",00", "")
    pagar_url = html.escape(datos.get("pagar_url") or "", quote=True)
    cual = f"el pago {numero} de {cuotas}" if numero and cuotas else "un pago"
    pausa_el = ""
    try:
        if datos.get("pausa_el"):
            d = _date.fromisoformat(str(datos["pausa_el"])[:10])
            dias = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
            meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
            pausa_el = f"{dias[d.weekday()]} {d.day} de {meses[d.month - 1]}"
    except (TypeError, ValueError):
        pausa_el = ""
    saludo = f'<p style="{STYLES["p"]}">Hola{(" " + nombre) if nombre else ""},</p>'
    boton = (
        f'<a href="{pagar_url}" class="brand-btn" style="{STYLES["button"]}">Pagar ahora</a>'
        if pagar_url
        else ""
    )
    sin_boton = (
        ""
        if pagar_url
        else f'<p style="{STYLES["p"]}">Contesta a este correo o escríbenos en Mensajes y te pasamos el enlace para pagarlo.</p>'
    )

    if paso >= 3:
        # 17/12/2026, a petición del usuario: último aviso de verdad, con plazo,
        # cierre del acceso y paso al incassobureau. Ojo con la ley neerlandesa
        # (art. 6:96 BW, Wet incassokosten): a un CONSUMIDOR solo se le pueden
        # reclamar gastos de cobro si se le da un plazo de 14 días desde el día
        # siguiente a recibir este aviso, y el aviso tiene que decir cuánto
        # serán esos gastos (15 % de la deuda, mínimo 40 €). Por eso son 14
        # días y no menos: con menos, esos gastos no se podrían cobrar.
        from datetime import timedelta as _td

        try:
            hoy = _date.fromisoformat(str(datos.get("hoy"))[:10]) if datos.get("hoy") else _date.today()
        except (TypeError, ValueError):
            hoy = _date.today()
        limite = hoy + _td(days=15)
        dias = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
        meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
        fecha = f"{dias[limite.weekday()]} {limite.day} de {meses[limite.month - 1]}"
        deuda = int(datos.get("importe_cents") or 0)
        gastos = max(4000, round(deuda * 0.15)) if deuda <= 250000 else round(deuda * 0.10)
        gastos_txt = f"{gastos / 100:.2f}".replace(".", ",").replace(",00", "")
        titulo = "Último aviso antes de pasar tu deuda a cobro"
        asunto = f"Último aviso: {cual} sigue sin pagar"
        cuerpo = f"""
        <h1 style="{STYLES['h1']}">{titulo}</h1>
        {saludo}
        <p style="{STYLES['p']}">Te hemos escrito varias veces porque {cual} de tu Formación Nawar A0-A1 ({importe} €) sigue sin pagar.</p>
        <p style="{STYLES['p']}"><strong>Este es el último aviso. Tienes 14 días, hasta el {fecha}, para pagarlo.</strong></p>
        <p style="{STYLES['p']}">Si para esa fecha el pago no ha entrado:</p>
        <ul style="{STYLES['p']}; padding-left: 20px;">
          <li style="margin-bottom: 8px;">Cerraremos tu acceso a la escuela: la formación, las clases en directo y la comunidad.</li>
          <li>Pasaremos la factura a una empresa de cobros (incassobureau), que te la reclamará con los gastos de cobro que marca la ley neerlandesa (en tu caso, {gastos_txt} €) y los intereses legales.</li>
        </ul>
        <p style="{STYLES['p']}">Para evitarlo, págalo ahora. Te lleva un minuto, con tarjeta o con iDEAL:</p>
        {boton}
        {sin_boton}
        <p style="{STYLES['p']}; margin-top: 24px;">Si ya lo has pagado, ignora este correo. Si quieres hablar de cómo pagarlo, contéstanos antes del {fecha}.</p>
        """
    else:
        titulo = "Tu pago sigue pendiente"
        asunto = f"Recordatorio: {cual} sigue pendiente"
        cuerpo = f"""
        <h1 style="{STYLES['h1']}">{titulo}</h1>
        {saludo}
        <p style="{STYLES['p']}">Hace unos días no pudimos cobrar {cual} de tu Formación Nawar A0-A1 ({importe} €) y todavía no ha entrado.</p>
        <p style="{STYLES['p']}">Puedes pagarlo ahora mismo, con otra tarjeta o con iDEAL. Es un minuto:</p>
        {boton}
        {sin_boton}
        <p style="{STYLES['p']}; margin-top: 24px;">Sigues teniendo acceso a la escuela con normalidad. Si ya lo has pagado, ignora este correo; y si hay algún problema, contéstanos y lo vemos.</p>
        """

    return send_email(
        dry_run=preview,
        to=email,
        subject=asunto,
        body=_email_layout(title=titulo, body_content=cuerpo),
    )


def send_acceso_en_pausa_alumno_email(
    email: EmailStr,
    datos: dict,
    preview: bool = False,
):
    """AL ALUMNO: su acceso a la formación y a las clases ha quedado en pausa
    por una cuota sin pagar (23/11/2026, la regla de los plazos sin pagar:
    services/payments/pausa.py). Solo sale con la regla ENCENDIDA y una vez por
    factura. Tono tranquilo: decir qué pasa, cómo se arregla y que vuelve solo."""
    nombre = html.escape((datos.get("nombre") or "").split(" ")[0] or "")
    numero = int(datos.get("numero") or 0)
    cuotas = int(datos.get("cuotas") or 0)
    importe = f"{int(datos.get('importe_cents') or 0) / 100:.2f}".replace(".", ",").replace(",00", "")
    pagar_url = html.escape(datos.get("pagar_url") or "", quote=True)
    cual = f"el pago {numero} de {cuotas}" if numero and cuotas else "un pago"

    boton = (
        f'<a href="{pagar_url}" class="brand-btn" style="{STYLES["button"]}">Pagar ahora</a>'
        if pagar_url
        else f'<a href="{ACADEMY_URL}" class="brand-btn" style="{STYLES["button"]}">Entrar a la escuela</a>'
    )
    body_content = f"""
        <h1 style="{STYLES['h1']}">Tu acceso está en pausa</h1>
        <p style="{STYLES['p']}">Hola{(' ' + nombre) if nombre else ''},</p>
        <p style="{STYLES['p']}">Sigue pendiente {cual} de tu Formación Nawar A0-A1 ({importe} €). Por eso tu acceso a la formación y a las clases en directo ha quedado en pausa.</p>
        <p style="{STYLES['p']}">No has perdido nada: tu avance, tus tareas y tu plaza siguen ahí. En cuanto el pago entre, el acceso vuelve solo, sin que tengas que escribirnos.</p>
        {boton}
        <p style="{STYLES['p']}; margin-top: 24px;">Puedes seguir entrando a la escuela, a la comunidad y a los mensajes. Si ya has pagado, entra y pulsa «Ya he pagado: comprobar». Y si hay algún problema con el pago, cuéntanoslo en Mensajes o en info@holandesnawar.com y lo vemos contigo.</p>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject="Tu acceso está en pausa: falta un pago",
        body=_email_layout(
            title="Tu acceso está en pausa",
            body_content=body_content,
        ),
    )


def send_acceso_cerrado_email(
    email: EmailStr,
    datos: dict,
    preview: bool = False,
):
    """AL ALUMNO: el equipo le ha parado el acceso a mano desde su ficha
    (17/12/2026, services/panel/acceso_cerrado.py). Solo si quien lo para marca
    «Avisarle por correo»."""
    nombre = html.escape((datos.get("nombre") or "").split(" ")[0] or "")
    motivo = html.escape((datos.get("motivo") or "").strip())
    linea_motivo = f'<p style="{STYLES["p"]}">Motivo: {motivo}</p>' if motivo else ""
    body_content = f"""
        <h1 style="{STYLES['h1']}">Tu acceso a la formación se ha cerrado</h1>
        <p style="{STYLES['p']}">Hola{(' ' + nombre) if nombre else ''},</p>
        <p style="{STYLES['p']}">Te escribimos para avisarte de que hemos cerrado tu acceso a la Formación Nawar A0-A1 y a las clases en directo.</p>
        {linea_motivo}
        <p style="{STYLES['p']}">Si crees que es un error o quieres hablarlo, contéstanos a este correo o escríbenos a info@holandesnawar.com.</p>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject="Tu acceso a la formación se ha cerrado",
        body=_email_layout(
            title="Tu acceso a la formación se ha cerrado",
            body_content=body_content,
        ),
    )


def send_cierre_curso_email(
    email: EmailStr,
    asunto: str,
    texto: str,
    botones: Optional[list] = None,
    preview: bool = False,
):
    """AL ALUMNO que termina sus 16 semanas (28/12/2026, services/panel/cierre.py).
    Una carta de Rida que la dirección lee y manda a mano: nunca sale sola."""
    return send_email(
        dry_run=preview,
        to=email,
        subject=asunto,
        body=_carta_layout(title=html.escape(asunto), body_content="".join(_carta_con_botones(texto, botones))),
        reply_to=SUPPORT_EMAIL,
    )


def send_acceso_en_pausa_email(
    email: EmailStr,
    datos: dict,
    preview: bool = False,
):
    """AL EQUIPO: a esta persona se le ha puesto el acceso en pausa por la
    regla de los plazos sin pagar (pausa.py). Una vez por factura."""
    nombre = html.escape(datos.get("nombre") or datos.get("email") or "Alguien")
    correo = html.escape(datos.get("email") or "")
    telefono = html.escape(datos.get("telefono") or "")
    numero = int(datos.get("numero") or 0)
    cuotas = int(datos.get("cuotas") or 0)
    dias = int(datos.get("dias") or 0)
    importe = f"{int(datos.get('importe_cents') or 0) / 100:.2f}".replace(".", ",").replace(",00", "")
    tel_num = "".join(ch for ch in (datos.get("telefono") or "") if ch.isdigit())
    wa = f"https://wa.me/{tel_num}" if tel_num else ""

    body_content = f"""
        <h1 style="{STYLES['h1']}">Acceso en pausa por un pago a plazos</h1>
        <p style="{STYLES['p']}"><strong>{nombre}</strong><br>{correo}{' · ' + telefono if telefono else ''}</p>
        <p style="{STYLES['p']}">Lleva más de {dias} días con el pago {numero} de {cuotas} sin pagar ({importe} €). Desde hoy no puede abrir la formación ni las clases en directo; la comunidad y los mensajes, sí. Le ha llegado un correo con el botón para pagar.</p>
        <p style="{STYLES['p']}">El acceso vuelve solo en cuanto pague. Si habéis acordado otra cosa, en Panel → Dinero → Pagos a plazos está «No pausar a esta persona».</p>
        <a href="{ACADEMY_URL}/dash/estadisticas?tab=plazos" class="brand-btn" style="{STYLES['button']}">Ver en el panel</a>
        {f'<p style="margin: 16px 0 0 0; font-size: 13px;"><a href="{wa}" style="color: #025dc7; font-weight: 600;">Escribirle por WhatsApp</a></p>' if wa else ''}
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=f"Acceso en pausa: {datos.get('nombre') or datos.get('email') or 'alguien'}",
        body=_email_layout(
            title="Acceso en pausa por un pago a plazos",
            body_content=body_content,
            footer_note="Recibes esto porque eres administrador de la escuela.",
        ),
    )


def send_certificate_ready_email(
    email: EmailStr,
    name: str = "alumno/a",
    certification_name: str = "Formación Neerlandés A0 → A1",
    certificate_url: str = f"{ACADEMY_URL}/trail",
    preview: bool = False,
):
    """El alumno ha terminado la formación: su certificado ya está disponible."""
    safe_name = html.escape(name)
    safe_cert = html.escape(certification_name)
    heading = txt("certificate_ready", "titulo", nombre=safe_name, certificado=safe_cert)

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        {parrafos(txt("certificate_ready", "cuerpo", nombre=name, certificado=certification_name), STYLES['p'])}
        <div style="margin: 6px 0 30px 0;">
            <a href="{certificate_url}" class="brand-btn" style="{STYLES['button']}">
                {html.escape(txt("certificate_ready", "boton"))}
            </a>
        </div>
        <p style="margin: 0; font-size: 14px; color: rgba(0,0,0,0.78); line-height: 1.7;">
            Lleva un <strong>código de verificación</strong> único. Sirve para que una
            empresa o un centro de estudios compruebe que es auténtico: con el enlace de
            verificación que lleva el certificado se abre una página con tu nombre y la
            fecha. Nadie puede fabricarse uno por su cuenta.
        </p>
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=txt("certificate_ready", "asunto", nombre=name, certificado=certification_name),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note=txt("certificate_ready", "pie"),
        ),
    )


def send_class_scheduled_email(
    email: EmailStr,
    name: str = "alumno/a",
    title: str = "Clase en vivo",
    when_text: str = "jueves 30 de julio · 19:00",
    join_url: str = "",
    event_url: str = "",
    preview: bool = False,
):
    """Horario de la clase semanal confirmado: cuándo es y por dónde se entra."""
    safe_name = html.escape(name)
    safe_title = html.escape(title)
    safe_when = html.escape(when_text)
    heading = txt("class_scheduled", "titulo", titulo=safe_title, cuando=safe_when)

    body_content = f"""
        <h1 style="{STYLES['h1']}">{heading}</h1>
        {parrafos(txt("class_scheduled", "cuerpo", nombre=name), STYLES['p'])}
        <div style="border-left: 3px solid #4da3ff; padding: 4px 0 4px 14px; margin: 0 0 22px 0;">
            <p style="margin: 0 0 6px 0; font-size: 15px; font-weight: 800; color: #1D0084; line-height: 1.4;">
                {safe_title}
            </p>
            <p style="margin: 0; font-size: 14px; color: rgba(0,0,0,0.78); line-height: 1.6;">
                {safe_when}
            </p>
        </div>
        <div style="margin: 6px 0 30px 0;">
            <a href="{join_url or event_url or ACADEMY_URL}" class="brand-btn" style="{STYLES['button']}">
                {"Entrar a la clase" if join_url else "Ver los detalles"}
            </a>
        </div>
        {parrafos(txt("class_scheduled", "cierre"), STYLES['p'])}
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=txt("class_scheduled", "asunto", titulo=title, cuando=when_text, nombre=name),
        body=_email_layout(
            title=heading,
            body_content=body_content,
            footer_note="Te avisamos cada vez que se confirma una clase en vivo.",
        ),
    )


# ── Novedades (avisos redactados desde el panel) ─────────────────────────────

# Etiquetas permitidas en el cuerpo del aviso y su estilo en línea. Los
# clientes de correo ignoran las hojas de estilo, así que cada etiqueta lleva
# el suyo pegado. Todo lo que no esté aquí se descarta.
_NEWS_TAG_STYLES = {
    # Un peldaño por debajo del asunto del correo, para que la jerarquía se
    # lea: asunto > título de sección > subtítulo.
    "h1": "margin: 28px 0 12px 0; font-size: 20px; font-weight: 900; color: #1D0084; line-height: 1.3; letter-spacing: -0.01em;",
    "h2": "margin: 26px 0 10px 0; font-size: 17px; font-weight: 800; color: #1D0084; line-height: 1.35;",
    "h3": "margin: 22px 0 8px 0; font-size: 15px; font-weight: 700; color: #1D0084; line-height: 1.4;",
    "p": "margin: 0 0 16px 0; font-size: 14px; color: rgba(0,0,0,0.78); font-weight: 500; line-height: 1.7;",
    "ul": "margin: 0 0 16px 0; padding-left: 20px;",
    "ol": "margin: 0 0 16px 0; padding-left: 20px;",
    "li": "margin: 0 0 7px 0; font-size: 14px; color: rgba(0,0,0,0.78); font-weight: 500; line-height: 1.7;",
    "strong": "font-weight: 800; color: #0a1656;",
    "b": "font-weight: 800; color: #0a1656;",
    "em": "font-style: italic;",
    "i": "font-style: italic;",
    "u": "text-decoration: underline;",
    "a": "color: #025dc7; text-decoration: underline; font-weight: 700;",
    "img": "display: block; max-width: 100%; height: auto; border-radius: 12px; margin: 6px 0 20px 0;",
    "hr": "margin: 26px 0; border: none; border-top: 1px solid #f0f0f0;",
    "blockquote": (
        "margin: 0 0 18px 0; padding: 2px 0 2px 14px; border-left: 3px solid #4da3ff; "
        "font-size: 14px; color: rgba(0,0,0,0.70); line-height: 1.7;"
    ),
    "br": "",
}


def send_reunion_email(email: EmailStr, datos: dict, ics: str = "", preview: bool = False):
    """Las reuniones del equipo (28/12/2026, `services/equipo/reuniones.py`).
    `datos["que"]`: propuesta · mas-horas · recordatorio · confirmada · cambio ·
    cancelada · listos, aceptada y otra-hora (a quien la creó). Una propuesta de UNA hora se
    contesta con tres botones; ninguno contesta solo: abren la página."""
    que = datos.get("que") or ""
    titulo = html.escape(datos.get("titulo") or "Reunión")
    de = html.escape((datos.get("de") or "").strip()) or "El equipo"
    cuando = html.escape(datos.get("cuando") or "")
    lugar = (datos.get("lugar") or "").strip()
    url = html.escape(datos.get("url") or f"{ACADEMY_URL}/equipo?vista=reuniones")
    opciones = datos.get("opciones") or []
    votar = que in ("propuesta", "mas-horas", "recordatorio") and bool(opciones)
    # Una sola hora: se acepta o no, no se vota.
    una = opciones[0] if votar and len(opciones) == 1 else ""
    quien = html.escape(datos.get("quien") or "")
    cabecera, asunto = {
        "propuesta": (f"{de} te propone una reunión", f"{datos.get('de') or 'El equipo'} te propone una reunión: {una}" if una else f"¿Qué horas te van? {datos.get('titulo')}"),
        "mas-horas": (
            (f"{de} propone otra hora", f"{datos.get('de') or 'El equipo'} propone otra hora: {una}") if una
            else ("Han cambiado las horas propuestas", f"Horas nuevas: {datos.get('titulo')}")
        ),
        "otra-hora": (f"{quien} propone otra hora", f"{datos.get('quien')} propone otra hora: {datos.get('otra')}"),
        "confirmada": ("Reunión confirmada", f"Confirmada: {datos.get('titulo')} · {datos.get('cuando')}"),
        "aceptada": ("Han aceptado todos", f"Confirmada: {datos.get('titulo')} · {datos.get('cuando')}"),
        "cambio": ("Ha cambiado una reunión", f"Ha cambiado: {datos.get('titulo')} · {datos.get('cuando')}"),
        "cancelada": ("Reunión cancelada", f"Cancelada: {datos.get('titulo')}"),
        "listos": ("Ya han contestado todos", f"Elige la hora: {datos.get('titulo')}"),
        "recordatorio": (
            ("Falta tu respuesta", f"Falta tu respuesta: {datos.get('titulo')}") if votar
            else ("¿Vienes a la reunión?", f"¿Vienes? {datos.get('titulo')} · {datos.get('cuando')}")
        ),
    }.get(que, ("Reunión del equipo", str(datos.get("titulo") or "Reunión")))
    p = STYLES["p"]
    trozos = [f'<h1 style="{STYLES["h1"]}">{cabecera}</h1>', f'<p style="{p}"><strong>{titulo}</strong>']
    if cuando and que != "listos":
        trozos.append(f"<br>{cuando}")
    elif una:
        trozos.append(f'<br><span style="display: inline-block; text-transform: none;">{html.escape(una[:1].upper() + una[1:])}</span>')
    if lugar and que != "cancelada":
        corto = html.escape(lugar.replace("https://", "").replace("http://", ""))
        trozos.append(f'<br><a href="{html.escape(lugar)}" style="color: #025dc7;">{corto}</a>' if lugar.startswith("http") else f"<br>{html.escape(lugar)}")
    trozos.append("</p>")
    if datos.get("notas") and que in ("propuesta", "confirmada"):
        trozos.append(f'<p style="{p}">{html.escape(datos["notas"]).replace(chr(10), "<br>")}</p>')
    if una:
        boton = ""
        borde = "display: inline-block; margin: 0 8px 10px 0; padding: 11px 20px; border: 1px solid #C9CFE4; border-radius: 10px; font-size: 14px; font-weight: 600; color: #1d0084; text-decoration: none;"
        trozos.append(
            f'<p style="margin: 0 0 6px 0;"><a href="{url}&amp;a=si" class="brand-btn" style="{STYLES["button"]}">Acepto</a></p>'
            f'<p style="margin: 14px 0 0 0;"><a href="{url}&amp;a=no" style="{borde}">No puedo</a><a href="{url}&amp;a=otra" style="{borde}">Propongo otra hora</a></p>'
            f'<p style="margin: 8px 0 0 0; font-size: 13px; line-height: 1.6; color: #4b5563;">Es una propuesta: la confirmación llega cuando hayáis aceptado todos. La hora es de Países Bajos.</p>'
        )
    elif votar:
        horas = "".join(f'<li style="margin: 0 0 6px 0;">{html.escape(o)}</li>' for o in datos["opciones"])
        trozos.append(f'<p style="{p} margin-bottom: 8px;">Horas propuestas (de Países Bajos):</p><ul style="margin: 0 0 22px 0; padding-left: 20px; font-size: 14px; line-height: 1.6; color: #1f2430;">{horas}</ul>')
        boton = "Decir qué horas me van"
    elif que == "otra-hora":
        trozos.append(f'<p style="{p}">A {quien} no le va la hora propuesta. Le va: <strong>{html.escape(datos.get("otra") or "")}</strong>.</p>')
        boton = "Ver la reunión"
    elif que == "aceptada":
        trozos.append(f'<p style="{p}">La reunión queda confirmada. A todos les llega la confirmación.</p>')
        boton = "Ver la reunión"
    elif que == "listos" and datos.get("no_pueden"):
        trozos.append(f'<p style="{p}">No puede: {html.escape(", ".join(datos["no_pueden"]))}. Confírmala igual o propón otra hora.</p>')
        boton = "Ver la reunión"
    elif que == "listos":
        mejor = html.escape(datos.get("mejor") or "")
        trozos.append(f'<p style="{p}">{f"La hora que mejor les va: <strong>{mejor}</strong>. " if mejor else ""}Elígela y les llega a todos la confirmación.</p>')
        boton = "Elegir la hora"
    elif que == "cancelada":
        trozos.append(f'<p style="{p}">La ha cancelado {de}. No tienes que hacer nada.</p>')
        boton = ""
    else:
        boton = "Decir si voy"
    if boton:
        trozos.append(f'<a href="{url}" class="brand-btn" style="{STYLES["button"]}">{boton}</a>')
    if datos.get("google") and que in ("confirmada", "aceptada", "cambio"):
        trozos.append(f'<p style="margin: 18px 0 0 0; font-size: 13px;"><a href="{html.escape(datos["google"])}" style="color: #025dc7; font-weight: 600;">Añadir a Google Calendar</a></p>')
    return send_email(
        to=email,
        subject=asunto.strip(" ·")[:180],
        body=_email_layout(title=cabecera, body_content="".join(trozos), footer_note="Te llega porque te han invitado a una reunión del equipo de Holandés Nawar."),
        dry_run=preview,
        reply_to="info@holandesnawar.com",
        adjuntos=[{"nombre": "reunion.ics", "tipo": f"text/calendar; charset=utf-8; method={'CANCEL' if que == 'cancelada' else 'PUBLISH'}", "texto": ics}] if ics else None,
    )


def sanitize_news_html(raw: str) -> str:
    """
    Deja pasar solo las etiquetas de la lista y les mete el estilo en línea.

    Sirve para dos cosas: que el correo se vea igual en Gmail y en Outlook, y
    que nada raro del editor (scripts, estilos ajenos, iframes) acabe dentro de
    un email que mandamos a nuestros alumnos.
    """
    import re as _re
    from html.parser import HTMLParser

    class _Cleaner(HTMLParser):
        # Etiquetas cuyo CONTENIDO tampoco debe salir (si no, el texto de un
        # <script> pegado acabaría impreso en el correo).
        _SKIP_CONTENT = {"script", "style", "head", "title"}

        def __init__(self):
            super().__init__(convert_charrefs=True)
            self.out: List[str] = []
            self.skip = 0

        def handle_starttag(self, tag, attrs):
            if tag in self._SKIP_CONTENT:
                self.skip += 1
                return
            if tag not in _NEWS_TAG_STYLES:
                return
            style = _NEWS_TAG_STYLES[tag]
            attr_html = f' style="{style}"' if style else ""
            if tag == "a":
                href = dict(attrs).get("href", "")
                if not href.startswith(("http://", "https://", "mailto:")):
                    href = ACADEMY_URL
                attr_html += f' href="{html.escape(href, quote=True)}" target="_blank" rel="noopener noreferrer"'
            if tag == "img":
                src = dict(attrs).get("src", "")
                if not src.startswith(("http://", "https://")):
                    return  # nada de data: ni rutas relativas: no cargarían
                alt = dict(attrs).get("alt", "")
                attr_html += f' src="{html.escape(src, quote=True)}" alt="{html.escape(alt, quote=True)}"'
            self.out.append(f"<{tag}{attr_html}>")

        def handle_endtag(self, tag):
            if tag in self._SKIP_CONTENT:
                self.skip = max(0, self.skip - 1)
                return
            if tag in _NEWS_TAG_STYLES and tag not in ("img", "br", "hr"):
                self.out.append(f"</{tag}>")

        def handle_data(self, data):
            if self.skip:
                return
            self.out.append(html.escape(data))

    cleaner = _Cleaner()
    cleaner.feed(raw or "")
    cleaned = "".join(cleaner.out).strip()
    # Un texto pelado sin etiquetas sigue siendo válido: se envuelve en párrafo.
    if cleaned and not _re.match(r"^\s*<(h1|h2|h3|p|ul|ol|blockquote|img|hr)", cleaned):
        cleaned = f'<p style="{_NEWS_TAG_STYLES["p"]}">{cleaned}</p>'
    return cleaned


def send_news_email(
    email: EmailStr,
    name: str = "alumno/a",
    title: str = "Novedades de esta semana",
    body_html: str = "",
    cta_label: str = "",
    cta_url: str = "",
    preview: bool = False,
):
    """Aviso redactado desde el panel: título, cuerpo con formato y botón."""
    safe_name = html.escape(name)
    safe_title = html.escape(title)
    body = sanitize_news_html(body_html)

    cta = ""
    if cta_label.strip() and cta_url.strip():
        cta = f"""
        <div style="margin: 8px 0 30px 0;">
            <a href="{html.escape(cta_url, quote=True)}" class="brand-btn" style="{STYLES['button']}">
                {html.escape(cta_label)}
            </a>
        </div>
        """

    body_content = f"""
        <h1 style="{STYLES['h1']}">{safe_title}</h1>
        <p style="{STYLES['p']}">Hola {safe_name},</p>
        {body}
        {cta}
    """

    return send_email(
        dry_run=preview,
        to=email,
        subject=title,
        body=_email_layout(
            title=title,
            body_content=body_content,
            footer_note="Recibes este aviso porque estás matriculado en la formación.",
        ),
    )
