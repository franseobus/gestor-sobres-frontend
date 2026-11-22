import { Redirect } from 'expo-router'
import { useUser } from '../hooks/useUser.js'
import ThemedLoader from '../components/ThemedLoader.jsx'

export default function Index() {
  const { user, authChecked } = useUser()

  if (!authChecked) {
    return <ThemedLoader />
  }

  if (!user) {
    return <Redirect href="/AuthScreen" />
  }

  if (user.configuracionInicialCompletada === false) {
    return <Redirect href="/configuracion-inicial" />
  }

  return <Redirect href="/Dashboard" />
}
