import { View, Text, ActivityIndicator } from 'react-native'

import { useSaldo } from '../../hooks/useSaldo.js'

const BalanceCard = () => {
  const { saldoTotal, loading, error } = useSaldo()

  const totalText =
    saldoTotal !== null
      ? saldoTotal.toLocaleString('es-ES', {
          style: 'currency',
          currency: 'EUR',
        })
      : ''

  return (
    <View className="rounded-2xl bg-white p-4 dark:bg-slate-700">
      <View>
        <Text className="text-sm text-gray-500 dark:text-gray-400">
          Saldo total en tus cuentas
        </Text>

        {loading && saldoTotal === null ? (
          <ActivityIndicator className="mt-3" />
        ) : error && saldoTotal === null ? (
          <Text className="mt-2 text-sm text-red-600 dark:text-red-400">
            {error}
          </Text>
        ) : (
          <Text className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            {totalText}
          </Text>
        )}
      </View>

      {!loading && !error && saldoTotal !== null && (
        <Text className="mt-3 text-xs text-gray-400">Saldo actualizado</Text>
      )}

      {error && saldoTotal !== null && (
        <Text className="mt-2 text-xs text-red-600 dark:text-red-400">
          No se pudo actualizar el saldo.
        </Text>
      )}
    </View>
  )
}

export default BalanceCard
