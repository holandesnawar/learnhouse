import { redirect } from 'next/navigation'

// En single tenancy las direcciones van SIN el slug de la escuela: con
// `/<slug>/account/general` salía un 404 (19/12/2026, la flecha de la app
// desde una página de Mi cuenta).
const AccountPage = async () => {
  redirect('/account/general')
}

export default AccountPage
