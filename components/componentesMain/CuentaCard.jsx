import { View, Text, Pressable } from 'react-native'

const CuentaCard = ({ cuenta }) => {
  return (
    <Pressable className="rounded-2xl bg-white p-4 dark:bg-slate-800">
      {/* Cabecera de la cuenta */}
      <View className="flex-row items-center justify-between">
        <View className="flex-1 flex-row items-center">
          {/* Icono */}
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-teal-100 dark:bg-teal-900">
            <Text className="text-lg text-teal-700 dark:text-teal-400">€</Text>
          </View>

          {/* Banco */}
          <View className="flex-1">
            <Text className="font-semibold text-slate-900 dark:text-slate-50">
              {cuenta.bank}
            </Text>

            <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {cuenta.type}
            </Text>
          </View>
        </View>

        {/* Saldo */}
        <View className="items-end">
          <Text className="text-lg font-bold text-slate-900 dark:text-slate-50">
            {cuenta.balance.toLocaleString('es-ES', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{' '}
            €
          </Text>

          <View className="mt-1 flex-row items-center">
            <View className="mr-1 h-2 w-2 rounded-full bg-green-600 dark:bg-green-400" />

            <Text className="text-xs text-green-600 dark:text-green-400">
              {cuenta.status}
            </Text>
          </View>
        </View>
      </View>

      {/* Separador */}
      <View className="my-4 h-px bg-slate-200 dark:bg-slate-700" />

      {/* Información */}
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xs text-slate-500 dark:text-slate-400">
            Cuenta ···· {cuenta.number}
          </Text>

          <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {cuenta.lastSync}
          </Text>
        </View>

        <View className="items-end">
          <Text className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {cuenta.assigned} sobres
          </Text>
        </View>
      </View>

      {/* Categorías */}
      <View className="mt-4 flex-row items-center justify-between">
        <Text
          className="flex-1 text-xs text-slate-500 dark:text-slate-400"
          numberOfLines={1}
        >
          {cuenta.category}
        </Text>

        <Text className="ml-3 text-slate-500 dark:text-slate-400">→</Text>
      </View>
    </Pressable>
  )
}

export default CuentaCard
