import { View, Text } from 'react-native'
import { useUser } from '../../hooks/useUser.js'

const SaludoCard = () => {
  const { user } = useUser()

  return (
    <View>
      <Text className="text-2xl font-bold text-gray-900 dark:text-white">
        Hola de nuevo, {user?.nombre ?? 'usuario'}
      </Text>

      <Text className="mt-1 text-gray-500 dark:text-gray-400">
        Este es el resumen de tus finanzas
      </Text>
    </View>
  )
}

export default SaludoCard
