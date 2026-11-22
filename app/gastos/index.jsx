import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { useState } from 'react'
import { useRouter, Stack } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import { useSaldo } from '../../hooks/useSaldo.js'
import {
  crearGastoRecurrente,
  actualizarGastoRecurrente,
  desactivarGastoRecurrente,
  consultarHistorialGastoRecurrente,
} from '../../src/services/gastoRecurrenteService.js'

const Gastos = () => {
  const router = useRouter()

  const {
    gastosRecurrentes,
    gastosMensuales,
    sobres,
    loading,
    error,
    actualizarResumen,
  } = useSaldo()

  const [modalVisible, setModalVisible] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [desactivandoId, setDesactivandoId] = useState(null)

  const [gastoEditando, setGastoEditando] = useState(null)

  const [nombre, setNombre] = useState('')
  const [importe, setImporte] = useState('')
  const [diaMes, setDiaMes] = useState('1')
  const [sobreId, setSobreId] = useState('')

  // Estado del historial.
  const [historialVisible, setHistorialVisible] = useState(false)
  const [gastoHistorial, setGastoHistorial] = useState(null)
  const [historial, setHistorial] = useState([])
  const [historialLoading, setHistorialLoading] = useState(false)
  const [historialError, setHistorialError] = useState(null)

  const limpiarFormulario = () => {
    setNombre('')
    setImporte('')
    setDiaMes('1')
    setSobreId('')
    setGastoEditando(null)
  }

  const abrirNuevoGasto = () => {
    limpiarFormulario()

    if (sobres.length > 0) {
      setSobreId(String(sobres[0].id))
    }

    setModalVisible(true)
  }

  const abrirEdicion = (gasto) => {
    setGastoEditando(gasto)
    setNombre(gasto.nombre)
    setImporte(String(gasto.importe))
    setDiaMes(String(gasto.diaMes))
    setSobreId(String(gasto.sobreId))
    setModalVisible(true)
  }

  const cerrarModal = () => {
    if (guardando) return

    setModalVisible(false)
    limpiarFormulario()
  }

  const guardarGasto = async () => {
    const nombreLimpio = nombre.trim()
    const importeNormalizado = importe.trim().replace(',', '.')
    const importeNumerico = Number(importeNormalizado)
    const diaNumerico = Number(diaMes)
    const sobreNumerico = Number(sobreId)

    if (!nombreLimpio) {
      Alert.alert('Campo obligatorio', 'Introduce el nombre del gasto.')
      return
    }

    if (nombreLimpio.length > 100) {
      Alert.alert(
        'Nombre demasiado largo',
        'El nombre no puede superar los 100 caracteres.',
      )
      return
    }

    if (
      !importeNormalizado ||
      !Number.isFinite(importeNumerico) ||
      importeNumerico <= 0
    ) {
      Alert.alert('Importe no válido', 'Introduce un importe superior a cero.')
      return
    }

    if (!/^\d+([.,]\d{1,2})?$/.test(importe.trim())) {
      Alert.alert(
        'Importe no válido',
        'El importe puede tener como máximo dos decimales.',
      )
      return
    }

    if (!Number.isInteger(diaNumerico) || diaNumerico < 1 || diaNumerico > 31) {
      Alert.alert(
        'Día no válido',
        'El día de ejecución debe estar entre 1 y 31.',
      )
      return
    }

    if (
      !Number.isInteger(sobreNumerico) ||
      !sobres.some((sobre) => sobre.id === sobreNumerico)
    ) {
      Alert.alert('Sobre no válido', 'Selecciona un sobre para este gasto.')
      return
    }

    const datosGasto = {
      nombre: nombreLimpio,
      importe: importeNumerico,
      diaMes: diaNumerico,
      sobreId: sobreNumerico,
    }

    try {
      setGuardando(true)

      if (gastoEditando) {
        await actualizarGastoRecurrente(gastoEditando.id, datosGasto)
      } else {
        await crearGastoRecurrente(datosGasto)
      }

      setModalVisible(false)
      limpiarFormulario()

      await actualizarResumen()

      Alert.alert(
        'Operación completada',
        gastoEditando
          ? 'El gasto recurrente se ha actualizado correctamente.'
          : 'El gasto recurrente se ha creado correctamente.',
      )
    } catch (err) {
      Alert.alert(
        'No se pudo guardar',
        err.message || 'Ha ocurrido un error al guardar el gasto.',
      )
    } finally {
      setGuardando(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Eliminación lógica del gasto recurrente.
  // ---------------------------------------------------------------------------

  const confirmarEliminacion = (gasto) => {
    Alert.alert(
      'Eliminar gasto recurrente',
      `¿Quieres eliminar "${gasto.nombre}"?\n\nDejará de generar nuevas ejecuciones, pero las obligaciones que ya estén pendientes se conservarán.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => ejecutarEliminacion(gasto),
        },
      ],
    )
  }

  const ejecutarEliminacion = async (gasto) => {
    try {
      setDesactivandoId(gasto.id)

      await desactivarGastoRecurrente(gasto.id)
      await actualizarResumen()

      Alert.alert(
        'Gasto eliminado',
        'El gasto recurrente se ha eliminado correctamente. Las obligaciones que ya estaban pendientes se conservan.',
      )
    } catch (err) {
      Alert.alert(
        'No se pudo eliminar',
        err.message || 'Ha ocurrido un error al eliminar el gasto.',
      )
    } finally {
      setDesactivandoId(null)
    }
  }

  // ---------------------------------------------------------------------------
  // Historial de ejecuciones.
  // ---------------------------------------------------------------------------

  const abrirHistorial = async (gasto) => {
    setGastoHistorial(gasto)
    setHistorial([])
    setHistorialError(null)
    setHistorialVisible(true)
    setHistorialLoading(true)

    try {
      const resultado = await consultarHistorialGastoRecurrente(gasto.id)

      setHistorial(Array.isArray(resultado) ? resultado : [])
    } catch (err) {
      setHistorialError(
        err.message || 'No se pudo cargar el historial de este gasto.',
      )
    } finally {
      setHistorialLoading(false)
    }
  }

  const cerrarHistorial = () => {
    if (historialLoading) return

    setHistorialVisible(false)
    setGastoHistorial(null)
    setHistorial([])
    setHistorialError(null)
  }

  // Agrupa los intentos que pertenecen a una misma ejecución.
  // El orden de los intentos recibido del backend se conserva.
  const agruparHistorial = () => {
    const grupos = new Map()

    historial.forEach((intento) => {
      const clave = intento.ejecucionId

      if (!grupos.has(clave)) {
        grupos.set(clave, {
          ejecucionId: clave,
          nombre: intento.nombre,
          importe: intento.importe,
          periodo: intento.periodo,
          fechaProgramada: intento.fechaProgramada,
          intentos: [],
        })
      }

      grupos.get(clave).intentos.push(intento)
    })

    return Array.from(grupos.values())
  }

  const formatoImporte = (valor) =>
    Number(valor).toLocaleString('es-ES', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' €'

  const formatearPeriodo = (periodo) => {
    if (!periodo) return 'No disponible'

    const partes = periodo.split('-')

    if (partes.length !== 3) return periodo

    return `${partes[1]}/${partes[0]}`
  }

  const formatearFecha = (fecha) => {
    if (!fecha) return 'No disponible'

    return fecha.replace('T', ' ').slice(0, 16)
  }

  const formatearResultado = (resultado) => {
    if (!resultado) return 'No disponible'

    return String(resultado)
      .replaceAll('_', ' ')
      .toLowerCase()
      .replace(/^./, (letra) => letra.toUpperCase())
  }

  const gruposHistorial = agruparHistorial()

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <SafeAreaView className="flex-1 bg-gray-100 dark:bg-slate-900">
        <ScrollView
          contentContainerClassName="gap-4 px-6 pt-3 pb-8"
          keyboardShouldPersistTaps="handled"
        >
          {/* Cabecera */}
          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Volver"
              className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-slate-800"
            >
              <Ionicons name="arrow-back" size={22} color="#64748b" />
            </Pressable>

            <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
              Gastos recurrentes
            </Text>

            <View className="h-10 w-10" />
          </View>

          {/* Resumen */}
          <View className="rounded-2xl bg-white p-5 dark:bg-slate-800">
            <Text className="text-xs font-medium uppercase text-slate-500 dark:text-slate-400">
              Total mensual activo
            </Text>

            <Text className="mt-2 text-3xl font-bold text-red-600 dark:text-red-400">
              {formatoImporte(gastosMensuales)}
            </Text>

            <Text className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Suma de los gastos recurrentes activos
            </Text>
          </View>

          {/* Botón de alta */}
          <Pressable
            onPress={abrirNuevoGasto}
            disabled={sobres.length === 0}
            accessibilityRole="button"
            className={`flex-row items-center justify-center gap-2 rounded-2xl py-4 ${
              sobres.length === 0
                ? 'bg-slate-400 dark:bg-slate-600'
                : 'bg-indigo-600 dark:bg-indigo-600'
            }`}
          >
            <Ionicons name="add-circle-outline" size={22} color="white" />
            <Text className="font-semibold text-white">
              Nuevo gasto recurrente
            </Text>
          </Pressable>

          {sobres.length === 0 && (
            <Text className="text-center text-sm text-slate-500 dark:text-slate-400">
              Necesitas tener al menos un sobre para crear un gasto recurrente.
            </Text>
          )}

          {/* Error de carga */}
          {!!error && (
            <View className="rounded-2xl bg-white p-5 dark:bg-slate-800">
              <Text className="text-sm text-red-600 dark:text-red-400">
                {error}
              </Text>

              <Pressable
                onPress={actualizarResumen}
                disabled={loading}
                className="mt-3 self-start rounded-xl bg-indigo-600 px-4 py-2 dark:bg-indigo-600"
              >
                <Text className="font-semibold text-white">Reintentar</Text>
              </Pressable>
            </View>
          )}

          {/* Listado */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              Mis gastos
            </Text>

            {loading && gastosRecurrentes.length === 0 ? (
              <View className="items-center rounded-2xl bg-white p-8 dark:bg-slate-800">
                <ActivityIndicator size="large" color="#0f766e" />
                <Text className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Cargando gastos...
                </Text>
              </View>
            ) : gastosRecurrentes.length === 0 ? (
              <View className="items-center rounded-2xl bg-white px-5 py-8 dark:bg-slate-800">
                <Ionicons name="receipt-outline" size={36} color="#94a3b8" />

                <Text className="mt-3 text-base font-semibold text-slate-800 dark:text-slate-100">
                  Todavía no tienes gastos recurrentes
                </Text>

                <Text className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
                  Añade un gasto para empezar a gestionarlo desde aquí.
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {gastosRecurrentes.map((gasto) => {
                  const eliminando = desactivandoId === gasto.id

                  return (
                    <View
                      key={gasto.id}
                      className="rounded-2xl bg-white p-4 dark:bg-slate-800"
                    >
                      <View className="flex-row items-start justify-between">
                        <View className="flex-1 pr-3">
                          <Text className="text-base font-semibold text-slate-900 dark:text-slate-50">
                            {gasto.nombre}
                          </Text>

                          <Text className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {gasto.sobreNombre || 'Sobre sin nombre'}
                          </Text>

                          <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Se ejecuta el día {gasto.diaMes}
                          </Text>
                        </View>

                        <Text className="text-lg font-bold text-red-600 dark:text-red-400">
                          {formatoImporte(gasto.importe)}
                        </Text>
                      </View>

                      <View className="mt-4 gap-3">
                        <View className="rounded-full bg-green-100 px-3 py-1 dark:bg-green-900/30">
                          <Text className="text-xs font-medium text-green-700 dark:text-green-400">
                            Activo
                          </Text>
                        </View>

                        <View className="flex-row flex-wrap gap-2">
                          <Pressable
                            onPress={() => abrirHistorial(gasto)}
                            disabled={
                              historialLoading || desactivandoId !== null
                            }
                            accessibilityRole="button"
                            accessibilityLabel={`Ver historial de ${gasto.nombre}`}
                            className="rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-700"
                          >
                            <Text className="font-semibold text-slate-700 dark:text-slate-200">
                              Historial
                            </Text>
                          </Pressable>

                          <Pressable
                            onPress={() => abrirEdicion(gasto)}
                            disabled={desactivandoId !== null}
                            accessibilityRole="button"
                            accessibilityLabel={`Editar ${gasto.nombre}`}
                            className="rounded-xl bg-slate-100 px-4 py-2 dark:bg-slate-700"
                          >
                            <Text className="font-semibold text-slate-700 dark:text-slate-200">
                              Editar
                            </Text>
                          </Pressable>

                          <Pressable
                            onPress={() => confirmarEliminacion(gasto)}
                            disabled={desactivandoId !== null}
                            accessibilityRole="button"
                            accessibilityLabel={`Eliminar ${gasto.nombre}`}
                            className="rounded-xl bg-red-50 px-4 py-2 dark:bg-red-950/40"
                          >
                            {eliminando ? (
                              <ActivityIndicator size="small" color="#dc2626" />
                            ) : (
                              <Text className="font-semibold text-red-700 dark:text-red-400">
                                Eliminar
                              </Text>
                            )}
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  )
                })}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Modal de creación y edición */}
        <Modal
          visible={modalVisible}
          transparent
          animationType="slide"
          onRequestClose={cerrarModal}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1 justify-end bg-black/50"
          >
            <View className="max-h-[90%] rounded-t-3xl bg-white dark:bg-slate-800">
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerClassName="p-6"
              >
                <View className="mb-5 flex-row items-center justify-between">
                  <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    {gastoEditando ? 'Editar gasto' : 'Nuevo gasto'}
                  </Text>

                  <Pressable
                    onPress={cerrarModal}
                    disabled={guardando}
                    accessibilityRole="button"
                    accessibilityLabel="Cerrar"
                  >
                    <Ionicons name="close" size={26} color="#94a3b8" />
                  </Pressable>
                </View>

                {/* Nombre */}
                <Text className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Nombre
                </Text>

                <TextInput
                  value={nombre}
                  onChangeText={setNombre}
                  placeholder="Ej. Alquiler, Internet..."
                  placeholderTextColor="#94a3b8"
                  maxLength={100}
                  editable={!guardando}
                  className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />

                {/* Importe */}
                <Text className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Importe mensual (€)
                </Text>

                <TextInput
                  value={importe}
                  onChangeText={setImporte}
                  placeholder="0,00"
                  placeholderTextColor="#94a3b8"
                  keyboardType="decimal-pad"
                  editable={!guardando}
                  className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />

                {/* Día */}
                <Text className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Día de ejecución
                </Text>

                <TextInput
                  value={diaMes}
                  onChangeText={setDiaMes}
                  placeholder="1 - 31"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  maxLength={2}
                  editable={!guardando}
                  className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />

                {/* Sobre */}
                <Text className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Sobre asociado
                </Text>

                <View className="mb-5 gap-2">
                  {sobres.map((sobre) => {
                    const seleccionado = sobreId === String(sobre.id)

                    return (
                      <Pressable
                        key={sobre.id}
                        onPress={() => setSobreId(String(sobre.id))}
                        disabled={guardando || sobre.activo === false}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: seleccionado }}
                        className={`flex-row items-center justify-between rounded-xl border p-3 ${
                          seleccionado
                            ? 'border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/30'
                            : 'border-slate-200 bg-slate-50 dark:border-slate-600 dark:bg-slate-700'
                        }`}
                      >
                        <View className="flex-1">
                          <Text className="font-medium text-slate-800 dark:text-white">
                            {sobre.nombre}
                          </Text>

                          {sobre.activo === false && (
                            <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              Sobre desactivado
                            </Text>
                          )}
                        </View>

                        <Ionicons
                          name={
                            seleccionado
                              ? 'radio-button-on'
                              : 'radio-button-off'
                          }
                          size={21}
                          color={seleccionado ? '#4f46e5' : '#94a3b8'}
                        />
                      </Pressable>
                    )
                  })}
                </View>

                {/* Botones */}
                <View className="mt-2 flex-row gap-3">
                  <Pressable
                    onPress={cerrarModal}
                    disabled={guardando}
                    className="flex-1 items-center rounded-xl border border-slate-300 py-3 dark:border-slate-600"
                  >
                    <Text className="font-semibold text-slate-700 dark:text-slate-200">
                      Cancelar
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={guardarGasto}
                    disabled={guardando}
                    className="flex-1 flex-row items-center justify-center rounded-xl bg-indigo-600 py-3 dark:bg-indigo-600"
                  >
                    {guardando ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text className="font-semibold text-white">
                        {gastoEditando ? 'Guardar cambios' : 'Crear gasto'}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Modal del historial */}
        <Modal
          visible={historialVisible}
          transparent
          animationType="slide"
          onRequestClose={cerrarHistorial}
        >
          <View className="flex-1 justify-end bg-black/50">
            <View className="max-h-[85%] rounded-t-3xl bg-white dark:bg-slate-800">
              <View className="flex-row items-center justify-between border-b border-slate-100 p-6 dark:border-slate-700">
                <View className="flex-1 pr-4">
                  <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    Historial
                  </Text>

                  <Text
                    className="mt-1 text-sm text-slate-500 dark:text-slate-400"
                    numberOfLines={1}
                  >
                    {gastoHistorial?.nombre}
                  </Text>
                </View>

                <Pressable
                  onPress={cerrarHistorial}
                  disabled={historialLoading}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar historial"
                  className="h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700"
                >
                  <Ionicons name="close" size={22} color="#64748b" />
                </Pressable>
              </View>

              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerClassName="gap-4 p-6"
              >
                {historialLoading ? (
                  <View className="items-center py-10">
                    <ActivityIndicator size="large" color="#0f766e" />
                    <Text className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                      Cargando historial...
                    </Text>
                  </View>
                ) : historialError ? (
                  <View className="rounded-2xl bg-red-50 p-4 dark:bg-red-950/30">
                    <Text className="text-sm text-red-700 dark:text-red-300">
                      {historialError}
                    </Text>
                  </View>
                ) : gruposHistorial.length === 0 ? (
                  <View className="items-center rounded-2xl bg-slate-50 px-5 py-8 dark:bg-slate-700">
                    <Ionicons name="time-outline" size={36} color="#94a3b8" />

                    <Text className="mt-3 text-center text-sm text-slate-600 dark:text-slate-300">
                      No hay intentos registrados para este gasto recurrente.
                    </Text>
                  </View>
                ) : (
                  gruposHistorial.map((ejecucion) => (
                    <View
                      key={ejecucion.ejecucionId}
                      className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-700"
                    >
                      {/* Datos de la ejecución */}
                      <View className="flex-row items-start justify-between">
                        <View className="flex-1 pr-3">
                          <Text className="text-base font-semibold text-slate-900 dark:text-slate-50">
                            {ejecucion.nombre}
                          </Text>

                          <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Periodo: {formatearPeriodo(ejecucion.periodo)}
                          </Text>

                          <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Fecha programada:{' '}
                            {ejecucion.fechaProgramada || 'No disponible'}
                          </Text>
                        </View>

                        <Text className="text-base font-bold text-red-600 dark:text-red-400">
                          {formatoImporte(ejecucion.importe)}
                        </Text>
                      </View>

                      {/* Intentos de esta ejecución */}
                      <View className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-600">
                        <Text className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                          Intentos ({ejecucion.intentos.length})
                        </Text>

                        <View className="gap-3">
                          {ejecucion.intentos.map((intento, indice) => (
                            <View
                              key={intento.id}
                              className="rounded-xl bg-white p-3 dark:bg-slate-800"
                            >
                              <View className="flex-row items-center justify-between">
                                <Text className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                  Intento {indice + 1}
                                </Text>

                                <Text className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                  {formatearResultado(intento.resultado)}
                                </Text>
                              </View>

                              <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                Fecha: {formatearFecha(intento.fechaIntento)}
                              </Text>

                              {!!intento.error && (
                                <Text className="mt-2 text-xs text-red-600 dark:text-red-400">
                                  {intento.error}
                                </Text>
                              )}
                            </View>
                          ))}
                        </View>
                      </View>
                    </View>
                  ))
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </>
  )
}

export default Gastos
