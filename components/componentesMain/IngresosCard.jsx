import { Pressable, Text } from 'react-native'
import { useRouter } from 'expo-router'

import { useSaldo } from '../../hooks/useSaldo.js'

const IngresosCard = () => {
  const router = useRouter()
  const { ingresosMensuales } = useSaldo()

  return (
    <Pressable
      onPress={() => router.push('/ingresos')}
      accessibilityRole="button"
      accessibilityLabel="Consultar y gestionar ingresos recurrentes"
      className="flex-1 rounded-2xl bg-white p-4 dark:bg-slate-700"
    >
      <Text className="text-sm text-gray-500 dark:text-gray-400">Ingresos</Text>

      <Text className="mt-2 text-xl font-bold text-green-600">
        {ingresosMensuales.toFixed(2)} €
      </Text>

      <Text className="mt-1 text-xs text-gray-400">
        Ingresos recurrentes activos
      </Text>
    </Pressable>
  )
}

export default IngresosCard
