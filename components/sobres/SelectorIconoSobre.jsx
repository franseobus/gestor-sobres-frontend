import { View, Text, Pressable } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'

import { ICONOS_SOBRES } from '../../src/constants/sobres.js'

const SelectorIconoSobre = ({ value, onChange, color = 'indigo' }) => {
  return (
    <View>
      <Text className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
        Icono del sobre
      </Text>

      <View className="flex-row flex-wrap gap-3">
        {ICONOS_SOBRES.map((item) => {
          const seleccionado = value === item.id

          return (
            <Pressable
              key={item.id}
              onPress={() => onChange(item.id)}
              className={`h-14 w-14 items-center justify-center rounded-xl border ${
                seleccionado
                  ? 'border-indigo-500 bg-indigo-100 dark:bg-indigo-900'
                  : 'border-gray-200 bg-gray-50 dark:border-slate-600 dark:bg-slate-800'
              }`}
            >
              <Ionicons
                name={item.icono}
                size={24}
                color={seleccionado ? '#6366f1' : '#6b7280'}
              />
            </Pressable>
          )
        })}
      </View>

      <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        Selecciona el icono que mejor represente tu sobre.
      </Text>
    </View>
  )
}

export default SelectorIconoSobre
