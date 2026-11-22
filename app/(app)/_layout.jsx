import { Stack } from 'expo-router'
import UserOnly from '../../components/auth/UserOnly.jsx'

export default function AppLayout() {
  return (
    <UserOnly>
      <Stack screenOptions={{ headerShown: false }} />
    </UserOnly>
  )
}
