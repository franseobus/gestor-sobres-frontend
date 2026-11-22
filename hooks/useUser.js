import { useContext } from 'react'
import { UserContext } from '../context/UserContext.jsx'

export function useUser() {
  const context = useContext(UserContext)

  if (!context) {
    throw new Error('useUser debe ser utilizado dentro de un UserProvider')
  }

  return context
}
