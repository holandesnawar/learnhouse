'use client';
import NawarSidebar from '@components/Dashboard/Menus/NawarSidebar';
import NawarMobileMenu from '@components/Dashboard/Menus/NawarMobileMenu';
import { OrgSidebar } from '@components/Objects/Menus/OrgSidebar'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { useOrg } from '@components/Contexts/OrgContext'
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
    return (
        <SessionGate>
            <AdminAuthorization authorizationMode="page">
                <CommandPaletteProvider>
                    <Marco>{children}</Marco>
                </CommandPaletteProvider>
            </AdminAuthorization>
        </SessionGate>
    )
}

function Marco({ children }: { children: React.ReactNode }) {
    const org = useOrg() as any
    const { isCloser, isAdmin } = useAdminStatus()
    if (isCloser && !isAdmin) return <MarcoCloser>{children}</MarcoCloser>
    return (
        <div className="contenido-app flex min-h-[100dvh] pt-14 bg-white">
            <OrgSidebar orgslug={org?.slug || ''} />
            {/* min-w-0: lo ancho (el tablero de Matrículas) se desplaza dentro de su
                marco. Sin `isolate`: las fichas y ventanas del panel van por encima
                de la barra de arriba. */}
            <div className="contenido-panel flex-1 min-w-0 flex flex-col">
                <div id="tira-panel" />
                {children}
            </div>
        </div>
    )
}

function MarcoCloser({ children }: { children: React.ReactNode }) {
    const isMobile = useMediaQuery('(max-width: 1024px)')
    return (
        <>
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
        </>
    )
}

export default ClientAdminLayout
