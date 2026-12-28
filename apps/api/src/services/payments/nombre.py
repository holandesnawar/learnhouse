"""Cómo se llama la formación donde se paga (28/12/2026).

Lo pidió el usuario: «Formación Holandés Nawar Principiante», sin A0-A1. Sale en
la caja de pago, en Stripe, en Mollie y en la factura. Los identificadores
(`formacion-a0-a1`), los contratos y los correos de cobro no cambian.
"""

import logging

logger = logging.getLogger(__name__)

NOMBRE_FORMACION = "Formación Holandés Nawar Principiante"


def producto_al_dia(producto) -> None:
    """El nombre del producto de Stripe es el que enseña la caja: si aún lleva el
    de antes, se le pone el de ahora. En blando: si falla, se cobra igual.
    Hay que haber llamado antes a `_usar_stripe()`."""
    import stripe

    pid = producto if isinstance(producto, str) else getattr(producto, "id", "")
    if not pid:
        return
    try:
        if str(getattr(stripe.Product.retrieve(pid), "name", "") or "") != NOMBRE_FORMACION:
            stripe.Product.modify(pid, name=NOMBRE_FORMACION)
    except Exception as e:  # noqa: BLE001
        logger.warning("No se pudo poner el nombre al producto de Stripe: %s", type(e).__name__)
