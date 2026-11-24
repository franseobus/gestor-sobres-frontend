
import { useCallback, useState } from 'react'
import { ScrollView, View, Pressable, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, useRouter } from 'expo-router'

import { useUser } from '../../hooks/useUser.js'
import { contarNotificacionesNoLeidas } from '../../src/services/notificacionService.js'

import BalanceCard from '../../components/componentesMain/BalanceCard.jsx'
import NoAsignadoCard from '../../components/componentesMain/NoAsignadoCard.jsx'
import SaludoCard from '../../components/componentesMain/SaludoCard.jsx'
import IngresosCard from '../../components/componentesMain/IngresosCard.jsx'
import GastosCard from '../../components/componentesMain/GastosCard.jsx'
import IngresoPuntualCard from '../../components/componentesMain/IngresoPuntualCard.jsx'
import ResumenMensual from '../../components/componentesMain/ResumenMensual.jsx'
import ListaSobres from '../../components/sobres/ListaSobres.jsx'

const Dashboard = () => {
  const { logout } = useUser()
  const router = useRouter()

  const [noLeidas, setNoLeidas] = useState(0)

  // Actualiza el contador cada vez que el dashboard recupera el foco.
  useFocusEffect(
    useCallback(() => {
      let activo = true

      contarNotificacionesNoLeidas()
        .then((cantidad) => {
          if (activo) {
            setNoLeidas(Number(cantidad) || 0)
          }
        })
        .catch((error) => {
          console.error('Error al consultar notificaciones:', error)
        })

      return () => {
        activo = false
      }
    }, []),
  )

  return (
    <SafeAreaView className="flex-1 bg-gray-100 dark:bg-slate-900">
      <ScrollView
        contentContainerClassName="gap-4 px-6 pt-6 pb-8"
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center justify-end gap-3">
          <Pressable
            onPress={() => router.push('/notificaciones')}
            accessibilityRole="button"
            accessibilityLabel={
              noLeidas > 0
                ? `Notificaciones, ${noLeidas} sin leer`
                : 'Notificaciones'
            }
            className="relative rounded-lg bg-gray-200 px-4 py-2 dark:bg-slate-700"
          >
            <Text className="text-xl text-gray-700 dark:text-white">🔔</Text>

            {noLeidas > 0 && (
              <View className="absolute -right-2 -top-2 min-w-5 items-center justify-center rounded-full bg-red-600 px-1">
                <Text className="text-xs font-bold text-white">
                  {noLeidas > 99 ? '99+' : noLeidas}
                </Text>
              </View>
            )}
          </Pressable>

          <Pressable
            onPress={logout}
            accessibilityRole="button"
            className="rounded-lg bg-gray-200 px-4 py-2 dark:bg-slate-700"
          >
            <Text className="font-semibold text-gray-700 dark:text-white">
              Cerrar sesión
            </Text>
          </Pressable>
        </View>

        <SaludoCard />
        <BalanceCard />
        <NoAsignadoCard />

        <View className="flex-row gap-4">
          <IngresosCard />
          <GastosCard />
        </View>

        <IngresoPuntualCard />

        <ResumenMensual />

        <ListaSobres />
      </ScrollView>
    </SafeAreaView>
  )
}

export default Dashboard
