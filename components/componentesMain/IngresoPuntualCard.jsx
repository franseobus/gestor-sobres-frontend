import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'

import { registrarMovimiento } from '../../src/services/movimientoService.js'
import { useSaldo } from '../../hooks/useSaldo.js'

function obtenerFechaActual() {
  const hoy = new Date()
  const anio = hoy.getFullYear()
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')

  return `${anio}-${mes}-${dia}`
}

function validarFecha(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false
  }

  const [anio, mes, dia] = fecha.split('-').map(Number)
  const fechaComprobacion = new Date(anio, mes - 1, dia)

  return (
    fechaComprobacion.getFullYear() === anio &&
    fechaComprobacion.getMonth() === mes - 1 &&
    fechaComprobacion.getDate() === dia
  )
}

const IngresoPuntualCard = () => {
  const { actualizarResumen } = useSaldo()

  const [modalVisible, setModalVisible] = useState(false)
  const [concepto, setConcepto] = useState('')
  const [importe, setImporte] = useState('')
  const [fecha, setFecha] = useState(obtenerFechaActual())
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const limpiarFormulario = () => {
    setConcepto('')
    setImporte('')
    setFecha(obtenerFechaActual())
    setError('')
  }

  const cerrarModal = () => {
    if (guardando) return

    setModalVisible(false)
    limpiarFormulario()
  }

  const guardarIngreso = async () => {
    const conceptoLimpio = concepto.trim()
    const importeNormalizado = importe.trim().replace(',', '.')

    if (!conceptoLimpio) {
      setError('Introduce el concepto del ingreso.')
      return
    }

    if (conceptoLimpio.length > 255) {
      setError('El concepto no puede superar los 255 caracteres.')
      return
    }

    if (!/^\d+(\.\d{1,2})?$/.test(importeNormalizado)) {
      setError('Introduce un importe válido con un máximo de dos decimales.')
      return
    }

    const importeNumerico = Number(importeNormalizado)

    if (!Number.isFinite(importeNumerico) || importeNumerico <= 0) {
      setError('El importe debe ser mayor que cero.')
      return
    }

    if (!validarFecha(fecha)) {
      setError('Introduce una fecha válida con formato AAAA-MM-DD.')
      return
    }

    try {
      setGuardando(true)
      setError('')

      await registrarMovimiento({
        concepto: conceptoLimpio,
        importe: importeNumerico,
        tipo: 'INGRESO',
        fecha,
        sobreId: null,
        coberturas: null,
      })

      await actualizarResumen()

      setModalVisible(false)
      limpiarFormulario()

      Alert.alert(
        'Ingreso registrado',
        'El ingreso puntual se ha registrado correctamente.',
      )
    } catch (err) {
      setError(err.message || 'No se pudo registrar el ingreso.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <Pressable
        onPress={() => setModalVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Registrar un ingreso puntual"
        className="flex-row items-center justify-center rounded-2xl bg-green-600 px-4 py-4"
      >
        <Text className="mr-2 text-lg font-bold text-white">+</Text>
        <Text className="font-semibold text-white">
          Registrar ingreso puntual
        </Text>
      </Pressable>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={cerrarModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 justify-center bg-black/50 px-5"
        >
          <View className="rounded-2xl bg-white p-5 dark:bg-slate-800">
            <Text className="mb-5 text-xl font-bold text-gray-900 dark:text-white">
              Nuevo ingreso puntual
            </Text>

            <Text className="mb-1 font-medium text-gray-700 dark:text-gray-200">
              Concepto
            </Text>
            <TextInput
              value={concepto}
              onChangeText={setConcepto}
              placeholder="Ej. Devolución de una compra"
              maxLength={255}
              editable={!guardando}
              className="mb-4 rounded-xl border border-gray-300 px-3 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              placeholderTextColor="#9ca3af"
            />

            <Text className="mb-1 font-medium text-gray-700 dark:text-gray-200">
              Importe (€)
            </Text>
            <TextInput
              value={importe}
              onChangeText={setImporte}
              placeholder="0,00"
              keyboardType="decimal-pad"
              editable={!guardando}
              className="mb-4 rounded-xl border border-gray-300 px-3 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              placeholderTextColor="#9ca3af"
            />

            <Text className="mb-1 font-medium text-gray-700 dark:text-gray-200">
              Fecha
            </Text>
            <TextInput
              value={fecha}
              onChangeText={setFecha}
              placeholder="AAAA-MM-DD"
              editable={!guardando}
              className="mb-4 rounded-xl border border-gray-300 px-3 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              placeholderTextColor="#9ca3af"
            />

            {error ? (
              <Text className="mb-4 text-sm text-red-500">{error}</Text>
            ) : null}

            <View className="flex-row gap-3">
              <Pressable
                onPress={cerrarModal}
                disabled={guardando}
                className="flex-1 items-center rounded-xl bg-gray-200 px-4 py-3 dark:bg-slate-600"
              >
                <Text className="font-semibold text-gray-800 dark:text-white">
                  Cancelar
                </Text>
              </Pressable>

              <Pressable
                onPress={guardarIngreso}
                disabled={guardando}
                className="flex-1 flex-row items-center justify-center rounded-xl bg-green-600 px-4 py-3"
              >
                {guardando ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="font-semibold text-white">Guardar</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  )
}

export default IngresoPuntualCard
