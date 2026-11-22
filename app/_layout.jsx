import '../global.css'
import 'react-native-url-polyfill/auto'

import { Stack } from 'expo-router'
import { useColorScheme } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { NavigationBar } from 'expo-navigation-bar'

import { UserProvider } from '../context/UserContext.jsx'
import { SaldoProvider } from '../context/SaldoContext.jsx'
import { Colors } from '../src/constants/Colors'

export default function RootLayout() {
  const colorScheme = useColorScheme()
  const theme = Colors[colorScheme] ?? Colors.light

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <NavigationBar style="auto" />

      <UserProvider>
        <SaldoProvider>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />

            <Stack.Screen name="(auth)" options={{ headerShown: false }} />

            <Stack.Screen name="(app)" options={{ headerShown: false }} />

            <Stack.Screen
              name="configuracion-inicial"
              options={{ headerShown: false }}
            />
          </Stack>
        </SaldoProvider>
      </UserProvider>
    </SafeAreaProvider>
  )
}
