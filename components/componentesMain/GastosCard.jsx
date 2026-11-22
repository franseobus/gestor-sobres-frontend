import { Pressable, Text } from 'react-native'
import { useRouter } from 'expo-router'

import { useSaldo } from '../../hooks/useSaldo.js'

const GastosCard = () => {
  const router = useRouter()
  const { gastosMensuales } = useSaldo()

  return (
    <Pressable
      onPress={() => router.push('/gastos')}
      accessibilityRole="button"
      accessibilityLabel="Consultar y gestionar gastos recurrentes"
      className="flex-1 rounded-2xl bg-white p-4 dark:bg-slate-700"
    >
      <Text className="text-sm text-gray-500 dark:text-gray-400">Gastos</Text>

      <Text className="mt-2 text-xl font-bold text-red-500">
        {gastosMensuales.toFixed(2)} €
      </Text>

      <Text className="mt-1 text-xs text-gray-400">
        Gastos recurrentes activos
      </Text>
    </Pressable>
  )
}

export default GastosCard
