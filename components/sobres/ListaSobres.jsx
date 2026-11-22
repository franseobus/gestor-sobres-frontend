import { View, Text, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'

import { useSaldo } from '../../hooks/useSaldo.js'
import SobreCard from './SobreCard.jsx'

const ListaSobres = () => {
  const { sobres, loading, error } = useSaldo()
  const router = useRouter()

  const abrirSobre = (sobre) => {
    router.push(`/(app)/sobre/${sobre.id}`)
  }

  if (loading && sobres.length === 0) {
    return (
      <View className="items-center py-6">
        <ActivityIndicator />
      </View>
    )
  }

  if (error && sobres.length === 0) {
    return (
      <Text className="text-sm text-red-600 dark:text-red-400">
        No se pudieron cargar los sobres.
      </Text>
    )
  }

  if (sobres.length === 0) {
    return (
      <View className="rounded-2xl bg-white p-4 dark:bg-slate-700">
        <Text className="font-semibold text-gray-900 dark:text-white">
          Todavía no tienes sobres
        </Text>

        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Crea tu primer sobre para empezar a organizar tu presupuesto.
        </Text>
      </View>
    )
  }

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          Mis sobres
        </Text>

        <Text className="text-sm text-gray-500 dark:text-gray-400">
          {sobres.length} {sobres.length === 1 ? 'sobre' : 'sobres'}
        </Text>
      </View>

      <View className="gap-3">
        {sobres.map((sobre) => (
          <SobreCard key={sobre.id} sobre={sobre} onPress={abrirSobre} />
        ))}
      </View>
    </View>
  )
}

export default ListaSobres
