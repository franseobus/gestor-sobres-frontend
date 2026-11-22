import { useRouter } from 'expo-router'
import { useUser } from '../../hooks/useUser'
import { useEffect } from 'react'
import ThemedLoader from '../../components/ThemedLoader.jsx'

const UserOnly = ({ children }) => {
  const { user, authChecked } = useUser()
  const router = useRouter()

  useEffect(() => {
    if (authChecked && user === null) {
      router.replace('/AuthScreen')
    }
  }, [user, authChecked, router])

  if (!authChecked || !user) {
    return <ThemedLoader />
  }

  return children
}

export default UserOnly
