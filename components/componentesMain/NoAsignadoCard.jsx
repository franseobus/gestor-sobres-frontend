import { useState } from 'react'
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Modal,
  ScrollView,
} from 'react-native'

import { useSaldo } from '../../hooks/useSaldo.js'
import FormularioSobre from '../sobres/FormularioSobre.jsx'

const NoAsignadoCard = () => {
  const { saldoSinAsignar, loading, error } = useSaldo()

  const [modalVisible, setModalVisible] = useState(false)

  const saldoText =
    saldoSinAsignar !== null
      ? saldoSinAsignar.toLocaleString('es-ES', {
          style: 'currency',
          currency: 'EUR',
        })
      : ''

  const cerrarModal = () => {
    setModalVisible(false)
  }

  return (
    <>
      <View className="rounded-2xl bg-white p-4 dark:bg-slate-700">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-4">
            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Disponible sin asignar
            </Text>

            <Text className="mt-1 text-xs text-gray-400">
              Listo para distribuir este mes
            </Text>

            {loading && saldoSinAsignar === null ? (
              <ActivityIndicator className="mt-3" />
            ) : error && saldoSinAsignar === null ? (
              <Text className="mt-2 text-sm text-red-600 dark:text-red-400">
                {error}
              </Text>
            ) : (
              <Text className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                {saldoText}
              </Text>
            )}

            {error && saldoSinAsignar !== null && (
              <Text className="mt-2 text-xs text-red-600 dark:text-red-400">
                No se pudo actualizar el saldo.
              </Text>
            )}
          </View>

          <Pressable
            onPress={() => setModalVisible(true)}
            className="rounded-xl bg-indigo-500 px-4 py-3"
          >
            <Text className="font-semibold text-white">+ Añadir sobre</Text>
          </Pressable>
        </View>
      </View>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={cerrarModal}
      >
        <View className="flex-1 bg-gray-100 dark:bg-slate-900">
          <ScrollView
            contentContainerClassName="p-5"
            keyboardShouldPersistTaps="handled"
          >
            <FormularioSobre onCreado={cerrarModal} onCancelar={cerrarModal} />
          </ScrollView>
        </View>
      </Modal>
    </>
  )
}

export default NoAsignadoCard
