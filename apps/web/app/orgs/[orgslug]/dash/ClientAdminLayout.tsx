'use client';
import NawarSidebar from '@components/Dashboard/Menus/NawarSidebar';
import NawarMobileMenu from '@components/Dashboard/Menus/NawarMobileMenu';
import AdminAuthorization from '@components/Security/AdminAuthorization'
import { SessionGate } from '@components/Contexts/LHSessionContext'
import { CommandPaletteProvider } from '@components/Dashboard/CommandPalette/CommandPaletteContext'
import React from 'react'
import { useMediaQuery } from 'usehooks-ts';

/**
 * El marco del panel.
 *
 * Fuera, a propósito: la barra de onboarding de LearnHouse (la lista de
 * "crea tu primer curso, invita a alguien…"), su modal de bienvenida, el
 * aviso de plan gratuito y la paleta de comandos. Eran de un producto para
 * quien monta cursos, no de una escuela en marcha, y daban al panel un aire
 * de "app de IA" que no es el nuestro. El provider de la paleta se queda
 * montado porque alguna pantalla lo usa como contexto; sin el disparador no
 * se ve.
 */
function ClientAdminLayout({
    children,
}: {
    children: React.ReactNode
    params: any
}) {
    const isMobile = useMediaQuery('(max-width: 1024px)')

    return (
        <SessionGate>
            <AdminAuthorization authorizationMode="page">
                <CommandPaletteProvider>
                    {isMobile && <NawarMobileMenu />}
                    {/* En la app del iPhone la página llega hasta el borde: esta franja
                        tapa la hora y el contenido empieza debajo (24/12/2026). */}
                    <div className="franja-hora-app" aria-hidden />
                    <div className="panel-app flex flex-col lg:flex-row bg-white min-h-screen" style={{ ['--editor-barra-top' as any]: '0px' }}>
                        {!isMobile && <NawarSidebar />}
                        {/* min-w-0: sin él esta caja crecía hasta el ancho de lo más ancho de
                            dentro (el tablero de Matrículas) y la PÁGINA entera se desplazaba de
                            lado, barra lateral incluida. Con él, lo ancho se desplaza en su marco. */}
                        <div className="flex flex-col w-full min-w-0 relative isolate pb-24 lg:pb-0">
                            {children}
                        </div>
                    </div>
                </CommandPaletteProvider>
            </AdminAuthorization>
        </SessionGate>
    )
}

export default ClientAdminLayout
