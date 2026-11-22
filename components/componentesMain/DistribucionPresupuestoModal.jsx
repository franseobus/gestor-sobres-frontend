import { Modal, Pressable, Text, View } from 'react-native'

export default function DistribucionPresupuestoModal({
  visible,
  type,
  amount,
  sobres,
  unassignedMoney,
  onClose,
}) {
  const title =
    type === 'increase' ? 'Aumentar presupuesto' : 'Redistribuir presupuesto'

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/40">
        <View className="rounded-t-3xl bg-white p-6 dark:bg-slate-800">
          {/* Cabecera */}
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
                {title}
              </Text>

              <Text className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Selecciona de dónde quieres obtener el dinero
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700"
            >
              <Text className="text-lg text-slate-600 dark:text-slate-300">
                ×
              </Text>
            </Pressable>
          </View>

          {/* Cantidad */}
          <View className="mt-5 rounded-xl bg-slate-100 p-4 dark:bg-slate-700">
            <Text className="text-xs font-medium uppercase text-slate-500 dark:text-slate-400">
              Diferencia
            </Text>

            <Text className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
              {amount.toLocaleString('es-ES', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              €
            </Text>
          </View>

          {/* Dinero no asignado */}
          {unassignedMoney > 0 && (
            <Pressable className="mt-4 flex-row items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <View>
                <Text className="font-medium text-slate-900 dark:text-slate-50">
                  Dinero no asignado
                </Text>

                <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Disponible: {unassignedMoney.toFixed(2)} €
                </Text>
              </View>

              <Text className="text-indigo-600 dark:text-indigo-400">
                + Añadir
              </Text>
            </Pressable>
          )}

          {/* Otros sobres */}
          <Text className="mt-5 mb-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
            Otros sobres
          </Text>

          <View className="gap-2">
            {sobres.map((sobre) => (
              <Pressable
                key={sobre.id}
                className="flex-row items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700"
              >
                <View>
                  <Text className="font-medium text-slate-900 dark:text-slate-50">
                    {sobre.name}
                  </Text>

                  <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Disponible: {(sobre.budget - sobre.spent).toFixed(2)} €
                  </Text>
                </View>

                <Text className="text-indigo-600 dark:text-indigo-400">
                  + Añadir
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Botones */}
          <View className="mt-6 flex-row gap-3">
            <Pressable
              onPress={onClose}
              className="flex-1 items-center rounded-xl border border-slate-200 py-4 dark:border-slate-700"
            >
              <Text className="font-semibold text-slate-700 dark:text-slate-300">
                Cancelar
              </Text>
            </Pressable>

            <Pressable className="flex-1 items-center rounded-xl bg-indigo-600 py-4 dark:bg-indigo-500">
              <Text className="font-semibold text-white">Confirmar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}
