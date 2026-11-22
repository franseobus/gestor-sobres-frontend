import { Stack } from 'expo-router'
import GuestOnly from '../../components/auth/GuestOnly.jsx'

export default function AuthLayout() {
  return (
    <GuestOnly>
      <Stack screenOptions={{ headerShown: false }} />
    </GuestOnly>
  )
}
