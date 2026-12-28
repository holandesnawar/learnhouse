import { Metadata } from 'next'
import { OrgProvider } from '@components/Contexts/OrgContext'
import OrgLanguageSync from '@components/Contexts/OrgLanguageSync'
import NextTopLoader from 'nextjs-toploader'
import Toast from '@components/Objects/StyledElements/Toast/Toast'
import '@styles/globals.css'
import Footer from '@components/Footer/Footer'
import LlamadaFlotante from '@components/Objects/LlamadaFlotante/LlamadaFlotante'
import AvisosEnLaApp from '@components/Objects/App/AvisosEnLaApp'
import NativoApp from '@components/Objects/App/NativoApp'
import NavegarAlMomento from '@components/Objects/Menus/NavegarAlMomento'
import RecordarCuenta from '@components/Objects/App/RecordarCuenta'
import { getOrganizationContextInfo } from '@services/organizations/orgs'
import { iconosEscuela } from '@/lib/brand'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgslug: string }>
}): Promise<Metadata> {
  const { orgslug } = await params
  try {
    const org = await getOrganizationContextInfo(orgslug, {
      revalidate: 86400,
      tags: ['organizations'],
    })
    return { icons: iconosEscuela(org) }
  } catch {}
  return { icons: iconosEscuela() }
}

export default async function RootLayout(props: {
  children: React.ReactNode
  params: Promise<{ orgslug: string }>
}) {
  const params = await props.params

  return (
    <div>
      <OrgProvider orgslug={params.orgslug}>
        <OrgLanguageSync />
        <NextTopLoader color="#2e2e2e" initialPosition={0.3} height={4} easing={'ease'} speed={500} showSpinner={false} />
        <Toast />
        {props.children}
        {/* La clase sigue en una esquina al salir de la sala (10/12/2026). */}
        <LlamadaFlotante />
        <NavegarAlMomento />
        <AvisosEnLaApp />
        <NativoApp />
        <RecordarCuenta />
        <Footer />
      </OrgProvider>
    </div>
  )
}
