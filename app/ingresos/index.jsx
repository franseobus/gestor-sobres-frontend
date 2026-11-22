import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter, Stack } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { useSaldo } from '../../hooks/useSaldo.js'

import {
  crearIngresoRecurrente,
  actualizarIngresoRecurrente,
  desactivarIngresoRecurrente,
} from '../../src/services/ingresoRecurrenteService.js'

const formatearImporte = (importe) => {
  return Number(importe).toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const aCentimos = (importe) => {
  return Math.round(Number(importe || 0) * 100)
}

const convertirAImporte = (valor) => {
  const numero = Number(String(valor).trim().replace(',', '.'))
  return Number.isFinite(numero) ? numero : 0
}

const Ingresos = () => {
  const router = useRouter()

  const {
    ingresosRecurrentes,
    ingresosMensuales,
    sobres,
    loading,
    error,
    actualizarResumen,
  } = useSaldo()

  // Modal de creación y edición.
  const [modalVisible, setModalVisible] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [ingresoSeleccionado, setIngresoSeleccionado] = useState(null)

  const [nombre, setNombre] = useState('')
  const [importe, setImporte] = useState('')
  const [reducciones, setReducciones] = useState({})

  // Modal de eliminación.
  const [modalDesactivarVisible, setModalDesactivarVisible] = useState(false)
  const [ingresoADesactivar, setIngresoADesactivar] = useState(null)
  const [reduccionesDesactivar, setReduccionesDesactivar] = useState({})
  const [guardandoDesactivacion, setGuardandoDesactivacion] = useState(false)

  const sobresActivos = sobres.filter((sobre) => sobre.activo !== false)

  // ---------------------------------------------------------------------------
  // Creación y edición
  // ---------------------------------------------------------------------------

  const abrirFormularioNuevo = () => {
    setIngresoSeleccionado(null)
    setNombre('')
    setImporte('')
    setReducciones({})
    setModalVisible(true)
  }

  const abrirFormularioEdicion = (ingreso) => {
    setIngresoSeleccionado(ingreso)
    setNombre(ingreso.nombre)
    setImporte(String(ingreso.importe))
    setReducciones({})
    setModalVisible(true)
  }

  const cerrarFormulario = () => {
    if (guardando) return

    setModalVisible(false)
    setIngresoSeleccionado(null)
    setNombre('')
    setImporte('')
    setReducciones({})
  }

  const calcularReduccionNecesaria = (importeNuevo) => {
    if (!ingresoSeleccionado) return 0

    const ingresosProyectados = ingresoSeleccionado.activo
      ? aCentimos(ingresosMensuales) -
        aCentimos(ingresoSeleccionado.importe) +
        aCentimos(importeNuevo)
      : aCentimos(ingresosMensuales)

    const presupuestoTotal = sobresActivos.reduce(
      (total, sobre) => total + aCentimos(sobre.presupuestoMensual),
      0,
    )

    return Math.max(0, presupuestoTotal - ingresosProyectados)
  }

  const importeNuevoValido =
    /^\d+([.,]\d{1,2})?$/.test(importe.trim()) && convertirAImporte(importe) > 0

  const reduccionNecesaria =
    ingresoSeleccionado && importeNuevoValido
      ? calcularReduccionNecesaria(convertirAImporte(importe))
      : 0

  const totalReducciones = sobresActivos.reduce((total, sobre) => {
    return total + aCentimos(convertirAImporte(reducciones[sobre.id] || '0'))
  }, 0)

  const actualizarReduccion = (sobreId, valor) => {
    setReducciones((actuales) => ({
      ...actuales,
      [sobreId]: valor,
    }))
  }

  const construirReducciones = () => {
    return sobresActivos
      .map((sobre) => ({
        sobreId: sobre.id,
        importe: convertirAImporte(reducciones[sobre.id] || '0'),
        presupuesto: Number(sobre.presupuestoMensual),
      }))
      .filter((reduccion) => reduccion.importe > 0)
  }

  const guardarIngreso = async () => {
    const nombreLimpio = nombre.trim()
    const importeNumerico = convertirAImporte(importe)

    if (!nombreLimpio) {
      Alert.alert('Campo obligatorio', 'Introduce el nombre del ingreso.')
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
      !Number.isFinite(importeNumerico) ||
      importeNumerico <= 0 ||
      !/^\d+([.,]\d{1,2})?$/.test(importe.trim())
    ) {
      Alert.alert(
        'Importe no válido',
        'Introduce un importe mayor que cero con un máximo de dos decimales.',
      )
      return
    }

    const datosIngreso = {
      nombre: nombreLimpio,
      importe: importeNumerico,
    }

    let reduccionesPresupuesto = []

    if (ingresoSeleccionado) {
      const reduccionNecesariaCentimos =
        calcularReduccionNecesaria(importeNumerico)

      const camposValidos = Object.values(reducciones).every((valor) => {
        const texto = String(valor).trim()

        return (
          texto === '' ||
          (/^\d+([.,]\d{1,2})?$/.test(texto) && convertirAImporte(texto) >= 0)
        )
      })

      if (!camposValidos) {
        Alert.alert(
          'Reducción no válida',
          'Introduce cantidades válidas con un máximo de dos decimales.',
        )
        return
      }

      const reduccionesSeleccionadas = construirReducciones()

      const superaPresupuesto = reduccionesSeleccionadas.some(
        (reduccion) => reduccion.importe > reduccion.presupuesto,
      )

      if (superaPresupuesto) {
        Alert.alert(
          'Reducción no válida',
          'No puedes reducir un sobre en una cantidad superior a su presupuesto mensual actual.',
        )
        return
      }

      const totalSeleccionado = reduccionesSeleccionadas.reduce(
        (total, reduccion) => total + aCentimos(reduccion.importe),
        0,
      )

      if (totalSeleccionado !== reduccionNecesariaCentimos) {
        const diferencia = Math.abs(
          reduccionNecesariaCentimos - totalSeleccionado,
        )

        Alert.alert(
          'Ajuste presupuestario incompleto',
          totalSeleccionado < reduccionNecesariaCentimos
            ? `Todavía tienes que reducir ${formatearImporte(diferencia / 100)} € en los sobres.`
            : `Has reducido ${formatearImporte(diferencia / 100)} € más de lo necesario.`,
        )
        return
      }

      reduccionesPresupuesto = reduccionesSeleccionadas.map(
        ({ sobreId, importe: importeReduccion }) => ({
          sobreId,
          importe: importeReduccion,
        }),
      )
    }

    try {
      setGuardando(true)

      if (ingresoSeleccionado) {
        await actualizarIngresoRecurrente(ingresoSeleccionado.id, {
          ...datosIngreso,
          reduccionesPresupuesto,
        })
      } else {
        await crearIngresoRecurrente(datosIngreso)
      }

      setModalVisible(false)
      setIngresoSeleccionado(null)
      setNombre('')
      setImporte('')
      setReducciones({})

      await actualizarResumen()

      Alert.alert(
        'Operación completada',
        ingresoSeleccionado
          ? 'El ingreso se ha actualizado correctamente.'
          : 'El ingreso se ha creado correctamente.',
      )
    } catch (err) {
      Alert.alert(
        'No se pudo guardar',
        err.message || 'Ha ocurrido un error al guardar el ingreso.',
      )
    } finally {
      setGuardando(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Eliminación de ingresos
  // ---------------------------------------------------------------------------

  const calcularReduccionDesactivacion = (ingreso) => {
    const ingresosProyectados =
      aCentimos(ingresosMensuales) - aCentimos(ingreso.importe)

    const presupuestoTotal = sobresActivos.reduce(
      (total, sobre) => total + aCentimos(sobre.presupuestoMensual),
      0,
    )

    return Math.max(0, presupuestoTotal - ingresosProyectados)
  }

  const abrirDesactivacion = (ingreso) => {
    setIngresoADesactivar(ingreso)
    setReduccionesDesactivar({})
    setModalDesactivarVisible(true)
  }

  const cerrarDesactivacion = () => {
    if (guardandoDesactivacion) return

    setModalDesactivarVisible(false)
    setIngresoADesactivar(null)
    setReduccionesDesactivar({})
  }

  const reduccionDesactivacionNecesaria = ingresoADesactivar
    ? calcularReduccionDesactivacion(ingresoADesactivar)
    : 0

  const totalReduccionesDesactivacion = sobresActivos.reduce(
    (total, sobre) =>
      total +
      aCentimos(convertirAImporte(reduccionesDesactivar[sobre.id] || '0')),
    0,
  )

  const actualizarReduccionDesactivacion = (sobreId, valor) => {
    setReduccionesDesactivar((actuales) => ({
      ...actuales,
      [sobreId]: valor,
    }))
  }

  const construirReduccionesDesactivacion = () => {
    return sobresActivos
      .map((sobre) => ({
        sobreId: sobre.id,
        importe: convertirAImporte(reduccionesDesactivar[sobre.id] || '0'),
        presupuesto: Number(sobre.presupuestoMensual),
      }))
      .filter((reduccion) => reduccion.importe > 0)
  }

  const confirmarDesactivacion = async () => {
    if (!ingresoADesactivar) return

    const camposValidos = Object.values(reduccionesDesactivar).every(
      (valor) => {
        const texto = String(valor).trim()

        return (
          texto === '' ||
          (/^\d+([.,]\d{1,2})?$/.test(texto) && convertirAImporte(texto) >= 0)
        )
      },
    )

    if (!camposValidos) {
      Alert.alert(
        'Reducción no válida',
        'Introduce cantidades válidas con un máximo de dos decimales.',
      )
      return
    }

    const reduccionesSeleccionadas = construirReduccionesDesactivacion()

    const superaPresupuesto = reduccionesSeleccionadas.some(
      (reduccion) => reduccion.importe > reduccion.presupuesto,
    )

    if (superaPresupuesto) {
      Alert.alert(
        'Reducción no válida',
        'No puedes reducir un sobre en una cantidad superior a su presupuesto mensual actual.',
      )
      return
    }

    const totalSeleccionado = reduccionesSeleccionadas.reduce(
      (total, reduccion) => total + aCentimos(reduccion.importe),
      0,
    )

    if (totalSeleccionado !== reduccionDesactivacionNecesaria) {
      const diferencia = Math.abs(
        reduccionDesactivacionNecesaria - totalSeleccionado,
      )

      Alert.alert(
        'Ajuste presupuestario incompleto',
        totalSeleccionado < reduccionDesactivacionNecesaria
          ? `Todavía tienes que reducir ${formatearImporte(diferencia / 100)} € en los sobres.`
          : `Has reducido ${formatearImporte(diferencia / 100)} € más de lo necesario.`,
      )
      return
    }

    const reduccionesPresupuesto = reduccionesSeleccionadas.map(
      ({ sobreId, importe: importeReduccion }) => ({
        sobreId,
        importe: importeReduccion,
      }),
    )

    try {
      setGuardandoDesactivacion(true)

      await desactivarIngresoRecurrente(ingresoADesactivar.id, {
        reduccionesPresupuesto,
      })

      setModalDesactivarVisible(false)
      setIngresoADesactivar(null)
      setReduccionesDesactivar({})

      await actualizarResumen()

      Alert.alert(
        'Ingreso eliminado',
        'El ingreso recurrente se ha eliminado correctamente. Dejará de aparecer en tus ingresos activos y no volverá a ejecutarse. Los saldos reales de tus sobres no se han modificado.',
      )
    } catch (err) {
      Alert.alert(
        'No se pudo eliminar',
        err.message || 'Ha ocurrido un error al eliminar el ingreso.',
      )
    } finally {
      setGuardandoDesactivacion(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Interfaz
  // ---------------------------------------------------------------------------

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <SafeAreaView className="flex-1 bg-gray-100 dark:bg-slate-900">
        <ScrollView
          contentContainerClassName="gap-4 px-6 pt-3 pb-8"
          keyboardShouldPersistTaps="handled"
        >
          {/* Cabecera unificada con detalle de sobre y gastos */}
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
              Ingresos recurrentes
            </Text>

            <View className="h-10 w-10" />
          </View>

          {/* Resumen */}
          <View className="rounded-2xl bg-white p-5 dark:bg-slate-800">
            <Text className="text-xs font-medium uppercase text-slate-500 dark:text-slate-400">
              Total mensual activo
            </Text>

            <Text className="mt-2 text-3xl font-bold text-green-600 dark:text-green-400">
              {formatearImporte(ingresosMensuales)} €
            </Text>

            <Text className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {
                ingresosRecurrentes.filter(
                  (ingreso) => ingreso.activo !== false,
                ).length
              }{' '}
              {ingresosRecurrentes.filter((ingreso) => ingreso.activo !== false)
                .length === 1
                ? 'ingreso recurrente activo'
                : 'ingresos recurrentes activos'}
            </Text>
          </View>

          {/* Acción principal */}
          <Pressable
            onPress={abrirFormularioNuevo}
            accessibilityRole="button"
            accessibilityLabel="Nuevo ingreso recurrente"
            className="flex-row items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-4"
          >
            <Ionicons name="add-circle-outline" size={22} color="white" />
            <Text className="font-semibold text-white">
              Nuevo ingreso recurrente
            </Text>
          </Pressable>

          {/* Listado */}
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              Mis ingresos
            </Text>

            <Pressable
              onPress={actualizarResumen}
              disabled={loading}
              accessibilityRole="button"
            >
              <Text className="text-sm font-semibold text-indigo-700 dark:text-indigo-400">
                Actualizar
              </Text>
            </Pressable>
          </View>

          {loading && ingresosRecurrentes.length === 0 ? (
            <View className="items-center rounded-2xl bg-white p-8 dark:bg-slate-800">
              <ActivityIndicator size="large" color="#0f766e" />
              <Text className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Cargando ingresos...
              </Text>
            </View>
          ) : error ? (
            <View className="rounded-2xl bg-white p-5 dark:bg-slate-800">
              <Text className="text-sm text-red-500">{error}</Text>

              <Pressable
                onPress={actualizarResumen}
                className="mt-3 self-start rounded-lg bg-indigo-600 px-4 py-2"
              >
                <Text className="font-semibold text-white">Reintentar</Text>
              </Pressable>
            </View>
          ) : ingresosRecurrentes.length === 0 ? (
            <View className="items-center rounded-2xl bg-white px-5 py-8 dark:bg-slate-800">
              <Text className="text-base font-semibold text-slate-800 dark:text-slate-100">
                Todavía no tienes ingresos
              </Text>

              <Text className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
                Añade tu primer ingreso recurrente para empezar a organizar tus
                finanzas.
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              {ingresosRecurrentes.map((ingreso) => (
                <View
                  key={ingreso.id}
                  className="rounded-2xl bg-white p-4 dark:bg-slate-800"
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-3">
                      <Text className="text-base font-semibold text-slate-900 dark:text-slate-50">
                        {ingreso.nombre}
                      </Text>

                      <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Se ejecuta el día {ingreso.diaMes}
                      </Text>
                    </View>

                    <Text className="text-lg font-bold text-green-600 dark:text-green-400">
                      {formatearImporte(ingreso.importe)} €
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
                        onPress={() => abrirFormularioEdicion(ingreso)}
                        accessibilityRole="button"
                        className="rounded-xl bg-slate-100 px-4 py-2 dark:bg-slate-700"
                      >
                        <Text className="font-semibold text-slate-700 dark:text-slate-200">
                          Editar
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => abrirDesactivacion(ingreso)}
                        accessibilityRole="button"
                        className="rounded-xl bg-red-50 px-4 py-2 dark:bg-red-950/40"
                      >
                        <Text className="font-semibold text-red-700 dark:text-red-400">
                          Eliminar
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Modal de creación y edición */}
        <Modal
          visible={modalVisible}
          transparent
          animationType="slide"
          onRequestClose={cerrarFormulario}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1 justify-end bg-black/50"
          >
            <View className="max-h-[90%] rounded-t-3xl bg-white dark:bg-slate-800">
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerClassName="p-6"
              >
                <View className="mb-5 flex-row items-center justify-between">
                  <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    {ingresoSeleccionado ? 'Editar ingreso' : 'Nuevo ingreso'}
                  </Text>

                  <Pressable
                    onPress={cerrarFormulario}
                    disabled={guardando}
                    accessibilityRole="button"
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
                  placeholder="Ej. Nómina"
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
                  placeholder="Ej. 2500.00"
                  placeholderTextColor="#94a3b8"
                  keyboardType="decimal-pad"
                  editable={!guardando}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />

                <Text className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Este ingreso se ejecutará automáticamente el día 1 de cada
                  mes.
                </Text>

                {/* Ajuste de presupuestos al editar */}
                {ingresoSeleccionado &&
                  importeNuevoValido &&
                  reduccionNecesaria > 0 && (
                    <View className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950/30">
                      <Text className="text-base font-bold text-amber-900 dark:text-amber-200">
                        Ajuste de presupuestos necesario
                      </Text>

                      <Text className="mt-2 text-sm text-amber-800 dark:text-amber-300">
                        Con este nuevo importe, los presupuestos mensuales
                        superan los ingresos recurrentes. Debes reducir en
                        total:
                      </Text>

                      <Text className="mt-2 text-2xl font-bold text-amber-900 dark:text-amber-200">
                        {formatearImporte(reduccionNecesaria / 100)} €
                      </Text>

                      <Text className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        Distribuye la reducción entre tus sobres
                      </Text>

                      {sobresActivos.map((sobre) => (
                        <View key={sobre.id} className="mt-4">
                          <Text className="mb-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                            {sobre.nombre}
                          </Text>

                          <Text className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                            Presupuesto actual:{' '}
                            {formatearImporte(sobre.presupuestoMensual)} €
                          </Text>

                          <TextInput
                            value={reducciones[sobre.id] ?? ''}
                            onChangeText={(valor) =>
                              actualizarReduccion(sobre.id, valor)
                            }
                            placeholder="0,00"
                            placeholderTextColor="#94a3b8"
                            keyboardType="decimal-pad"
                            editable={!guardando}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                          />
                        </View>
                      ))}

                      <View className="mt-5 border-t border-amber-200 pt-4 dark:border-amber-800">
                        <View className="flex-row justify-between">
                          <Text className="text-sm text-slate-700 dark:text-slate-200">
                            Total que has distribuido
                          </Text>

                          <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
                            {formatearImporte(totalReducciones / 100)} €
                          </Text>
                        </View>

                        <View className="mt-2 flex-row justify-between">
                          <Text className="text-sm text-slate-700 dark:text-slate-200">
                            Pendiente de distribuir
                          </Text>

                          <Text
                            className={`text-sm font-bold ${
                              totalReducciones === reduccionNecesaria
                                ? 'text-green-600'
                                : 'text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {formatearImporte(
                              Math.abs(reduccionNecesaria - totalReducciones) /
                                100,
                            )}{' '}
                            €
                          </Text>
                        </View>

                        {totalReducciones === reduccionNecesaria && (
                          <Text className="mt-3 text-sm font-semibold text-green-700 dark:text-green-400">
                            La distribución es correcta.
                          </Text>
                        )}
                      </View>

                      <Text className="mt-4 text-xs text-amber-800 dark:text-amber-300">
                        Solo se reducirá el presupuesto mensual. El saldo real
                        que ya tienes en cada sobre permanecerá intacto.
                      </Text>
                    </View>
                  )}

                {/* Botones */}
                <View className="mt-6 flex-row gap-3">
                  <Pressable
                    onPress={cerrarFormulario}
                    disabled={guardando}
                    className="flex-1 items-center rounded-xl border border-slate-300 py-3 dark:border-slate-600"
                  >
                    <Text className="font-semibold text-slate-700 dark:text-slate-200">
                      Cancelar
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={guardarIngreso}
                    disabled={guardando}
                    className="flex-1 flex-row items-center justify-center rounded-xl bg-indigo-600 py-3 dark:bg-indigo-600"
                  >
                    {guardando ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text className="font-semibold text-white">Guardar</Text>
                    )}
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Modal de eliminación */}
        <Modal
          visible={modalDesactivarVisible}
          transparent
          animationType="slide"
          onRequestClose={cerrarDesactivacion}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1 justify-end bg-black/50"
          >
            <View className="max-h-[90%] rounded-t-3xl bg-white dark:bg-slate-800">
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerClassName="p-6"
              >
                <View className="mb-5 flex-row items-center justify-between">
                  <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    Eliminar ingreso
                  </Text>

                  <Pressable
                    onPress={cerrarDesactivacion}
                    disabled={guardandoDesactivacion}
                    accessibilityRole="button"
                  >
                    <Ionicons name="close" size={26} color="#94a3b8" />
                  </Pressable>
                </View>

                {ingresoADesactivar && (
                  <>
                    <Text className="text-sm text-slate-600 dark:text-slate-300">
                      Vas a eliminar este ingreso recurrente de tus ingresos
                      activos:
                    </Text>

                    <View className="mt-3 rounded-xl bg-slate-100 p-4 dark:bg-slate-700">
                      <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
                        {ingresoADesactivar.nombre}
                      </Text>

                      <Text className="mt-1 text-lg font-bold text-green-600 dark:text-green-400">
                        {formatearImporte(ingresoADesactivar.importe)} € / mes
                      </Text>
                    </View>

                    {reduccionDesactivacionNecesaria > 0 ? (
                      <>
                        <View className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950/30">
                          <Text className="text-base font-bold text-amber-900 dark:text-amber-200">
                            Ajuste de presupuestos necesario
                          </Text>

                          <Text className="mt-2 text-sm text-amber-800 dark:text-amber-300">
                            Al eliminar este ingreso, los presupuestos mensuales
                            superarían los ingresos recurrentes restantes. Debes
                            reducir exactamente:
                          </Text>

                          <Text className="mt-2 text-2xl font-bold text-amber-900 dark:text-amber-200">
                            {formatearImporte(
                              reduccionDesactivacionNecesaria / 100,
                            )}{' '}
                            €
                          </Text>
                        </View>

                        <Text className="mt-5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                          Distribuye la reducción entre tus sobres activos
                        </Text>

                        {sobresActivos.map((sobre) => (
                          <View key={sobre.id} className="mt-4">
                            <Text className="mb-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                              {sobre.nombre}
                            </Text>

                            <Text className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                              Presupuesto actual:{' '}
                              {formatearImporte(sobre.presupuestoMensual)} €
                            </Text>

                            <TextInput
                              value={reduccionesDesactivar[sobre.id] ?? ''}
                              onChangeText={(valor) =>
                                actualizarReduccionDesactivacion(
                                  sobre.id,
                                  valor,
                                )
                              }
                              placeholder="0,00"
                              placeholderTextColor="#94a3b8"
                              keyboardType="decimal-pad"
                              editable={!guardandoDesactivacion}
                              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                            />
                          </View>
                        ))}

                        <View className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-700">
                          <View className="flex-row justify-between">
                            <Text className="text-sm text-slate-700 dark:text-slate-200">
                              Total distribuido
                            </Text>

                            <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
                              {formatearImporte(
                                totalReduccionesDesactivacion / 100,
                              )}{' '}
                              €
                            </Text>
                          </View>

                          <View className="mt-2 flex-row justify-between">
                            <Text className="text-sm text-slate-700 dark:text-slate-200">
                              Pendiente de distribuir
                            </Text>

                            <Text
                              className={`text-sm font-bold ${
                                totalReduccionesDesactivacion ===
                                reduccionDesactivacionNecesaria
                                  ? 'text-green-600'
                                  : 'text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              {formatearImporte(
                                Math.abs(
                                  reduccionDesactivacionNecesaria -
                                    totalReduccionesDesactivacion,
                                ) / 100,
                              )}{' '}
                              €
                            </Text>
                          </View>

                          {totalReduccionesDesactivacion ===
                            reduccionDesactivacionNecesaria && (
                            <Text className="mt-3 text-sm font-semibold text-green-700 dark:text-green-400">
                              La distribución es correcta.
                            </Text>
                          )}
                        </View>
                      </>
                    ) : (
                      <View className="mt-5 rounded-2xl border border-green-300 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/30">
                        <Text className="text-sm font-semibold text-green-800 dark:text-green-300">
                          No necesitas reducir ningún presupuesto mensual.
                        </Text>
                        <Text className="mt-2 text-sm text-green-700 dark:text-green-400">
                          Los presupuestos de tus sobres activos seguirán
                          estando dentro de los ingresos recurrentes restantes.
                        </Text>
                      </View>
                    )}

                    <View className="mt-5 rounded-xl bg-slate-100 p-4 dark:bg-slate-700">
                      <Text className="text-sm text-slate-700 dark:text-slate-200">
                        La operación solo modificará los presupuestos mensuales.
                        El dinero que ya tienes asignado a los sobres no se
                        retirará ni se modificará.
                      </Text>
                    </View>
                  </>
                )}

                <View className="mt-6 flex-row gap-3">
                  <Pressable
                    onPress={cerrarDesactivacion}
                    disabled={guardandoDesactivacion}
                    className="flex-1 items-center rounded-xl border border-slate-300 py-3 dark:border-slate-600"
                  >
                    <Text className="font-semibold text-slate-700 dark:text-slate-200">
                      Cancelar
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={confirmarDesactivacion}
                    disabled={guardandoDesactivacion}
                    className="flex-1 flex-row items-center justify-center rounded-xl bg-red-600 py-3"
                  >
                    {guardandoDesactivacion ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text className="font-semibold text-white">
                        Eliminar ingreso
                      </Text>
                    )}
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </>
  )
}

export default Ingresos
