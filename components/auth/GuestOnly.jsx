import { Redirect } from 'expo-router'

import { useUser } from '../../hooks/useUser.js'
import ThemedLoader from '../ThemedLoader.jsx'

export default function GuestOnly({ children }) {
  const { user, authChecked } = useUser()

  // Esperamos a comprobar si existe una sesión.
  if (!authChecked) {
    return <ThemedLoader />
  }

  // Si no hay sesión, permitimos acceder a login y registro.
  if (!user) {
    return children
  }

  // Usuario autenticado con configuración pendiente.
  if (user.configuracionInicialCompletada === false) {
    return <Redirect href="/configuracion-inicial" />
  }

  // Usuario autenticado con configuración completada.
  return <Redirect href="/Dashboard" />
}
