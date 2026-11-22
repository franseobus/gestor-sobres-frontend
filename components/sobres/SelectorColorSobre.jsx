import { View, Text, Pressable } from 'react-native'

const COLORES = {
  indigo: {
    fondo: 'bg-indigo-500',
    seleccionado: 'border-indigo-600',
  },
  emerald: {
    fondo: 'bg-emerald-500',
    seleccionado: 'border-emerald-600',
  },
  violet: {
    fondo: 'bg-violet-500',
    seleccionado: 'border-violet-600',
  },
  amber: {
    fondo: 'bg-amber-500',
    seleccionado: 'border-amber-600',
  },
  sky: {
    fondo: 'bg-sky-500',
    seleccionado: 'border-sky-600',
  },
  rose: {
    fondo: 'bg-rose-500',
    seleccionado: 'border-rose-600',
  },
  orange: {
    fondo: 'bg-orange-500',
    seleccionado: 'border-orange-600',
  },
  teal: {
    fondo: 'bg-teal-500',
    seleccionado: 'border-teal-600',
  },
}

const SelectorColorSobre = ({ value, onChange }) => {
  return (
    <View>
      <Text className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
        Color del sobre
      </Text>

      <View className="flex-row flex-wrap gap-4">
        {Object.entries(COLORES).map(([id, estilos]) => {
          const seleccionado = value === id

          return (
            <Pressable
              key={id}
              onPress={() => onChange(id)}
              className={`h-10 w-10 items-center justify-center rounded-full border-2 ${
                seleccionado ? estilos.seleccionado : 'border-transparent'
              }`}
            >
              <View className={`h-7 w-7 rounded-full ${estilos.fondo}`} />
            </Pressable>
          )
        })}
      </View>

      <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        Elige un color para identificar tu sobre.
      </Text>
    </View>
  )
}

export default SelectorColorSobre
