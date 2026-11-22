import { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { useUser } from '../hooks/useUser.js'
import { useSaldo } from '../hooks/useSaldo.js'
import { authenticatedApiRequest } from '../src/services/api.js'
import {
  consultarIngresosRecurrentes,
  crearIngresoRecurrente,
} from '../src/services/ingresoRecurrenteService.js'
import { crearSobre } from '../src/services/sobreService.js'

function convertirImporte(valor) {
  const normalizado = valor.trim().replace(',', '.')

  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) {
    return null
  }

  const importe = Number(normalizado)

  if (!Number.isFinite(importe) || importe <= 0) {
    return null
  }

  return importe
}

export default function ConfiguracionInicial() {
  const router = useRouter()

  const { user, authChecked, logout, refreshUser } = useUser()
  const { actualizarResumen } = useSaldo()

  const [paso, setPaso] = useState(1)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const [nombreIngreso, setNombreIngreso] = useState('')
  const [importeIngreso, setImporteIngreso] = useState('')
  const [totalIngresos, setTotalIngresos] = useState(0)

  const [nombreSobre, setNombreSobre] = useState('')
  const [presupuestoSobre, setPresupuestoSobre] = useState('')
  const [prioridad, setPrioridad] = useState(2)

  // Recuperar el progreso de la configuración inicial.
  useEffect(() => {
    if (!authChecked) return

    if (!user) {
      router.replace('/AuthScreen')
      return
    }

    if (user.configuracionInicialCompletada === true) {
      router.replace('/Dashboard')
      return
    }

    let activo = true

    async function cargarConfiguracion() {
      try {
        setError('')

        const [ingresos, sobres] = await Promise.all([
          consultarIngresosRecurrentes(),
          authenticatedApiRequest('/api/sobres'),
        ])

        if (!activo) return

        const ingresosActivos = ingresos.filter((ingreso) => ingreso.activo)

        const sobresActivos = sobres.filter((sobre) => sobre.activo)

        const total = ingresosActivos.reduce(
          (suma, ingreso) => suma + Number(ingreso.importe),
          0,
        )

        setTotalIngresos(total)

        if (ingresosActivos.length === 0) {
          setPaso(1)
        } else if (sobresActivos.length === 0) {
          setPaso(2)
        } else {
          setPaso(3)
        }
      } catch (err) {
        if (activo) {
          setError(
            err.message || 'No se pudo recuperar la configuración inicial.',
          )
        }
      } finally {
        if (activo) {
          setCargando(false)
        }
      }
    }

    cargarConfiguracion()

    return () => {
      activo = false
    }
  }, [authChecked, user, router])

  // Actualizar el resumen sin bloquear el asistente.
  function refrescarResumen() {
    try {
      Promise.resolve(actualizarResumen()).catch((err) => {
        console.warn('No se pudo actualizar el resumen:', err)
      })
    } catch (err) {
      console.warn('No se pudo actualizar el resumen:', err)
    }
  }

  // PASO 1: Crear el primer ingreso recurrente.
  async function crearPrimerIngreso() {
    if (guardando) return

    setError('')

    const nombre = nombreIngreso.trim()
    const importe = convertirImporte(importeIngreso)

    if (!nombre) {
      setError('Introduce el nombre del ingreso.')
      return
    }

    if (nombre.length > 100) {
      setError('El nombre no puede superar los 100 caracteres.')
      return
    }

    if (importe === null) {
      setError('Introduce un importe válido mayor que cero.')
      return
    }

    try {
      setGuardando(true)

      await crearIngresoRecurrente({
        nombre,
        importe,
      })

      const ingresos = await consultarIngresosRecurrentes()

      const total = ingresos
        .filter((ingreso) => ingreso.activo)
        .reduce((suma, ingreso) => suma + Number(ingreso.importe), 0)

      setTotalIngresos(total)
      setPaso(2)

      refrescarResumen()
    } catch (err) {
      setError(
        err.message ||
          'No se pudo completar la operación. Vuelve a entrar para comprobar si el ingreso se ha creado.',
      )
    } finally {
      setGuardando(false)
    }
  }

  // PASO 2: Crear el primer sobre.
  async function crearPrimerSobre() {
    if (guardando) return

    setError('')

    const nombre = nombreSobre.trim()
    const presupuesto = convertirImporte(presupuestoSobre)

    if (!nombre) {
      setError('Introduce el nombre del sobre.')
      return
    }

    if (nombre.length > 100) {
      setError('El nombre no puede superar los 100 caracteres.')
      return
    }

    if (presupuesto === null) {
      setError('Introduce un presupuesto válido mayor que cero.')
      return
    }

    if (presupuesto > totalIngresos) {
      setError(
        'El presupuesto no puede superar tus ingresos recurrentes activos.',
      )
      return
    }

    try {
      setGuardando(true)

      // El backend asigna automáticamente el presupuesto
      // disponible después de crear el sobre.
      await crearSobre({
        nombre,
        descripcion: '',
        icono: 'house',
        color: 'green',
        presupuestoMensual: presupuesto,
        prioridad,
      })

      setPaso(3)

      refrescarResumen()
    } catch (err) {
      setError(
        err.message ||
          'No se pudo completar la operación. Vuelve a entrar para comprobar si el sobre se ha creado.',
      )
    } finally {
      setGuardando(false)
    }
  }

  // PASO 3: Finalizar la configuración.
  async function finalizarConfiguracion() {
    if (guardando) return

    setError('')

    try {
      setGuardando(true)

      await authenticatedApiRequest('/api/usuarios/me/configuracion-inicial', {
        method: 'PATCH',
      })

      await refreshUser()

      router.replace('/Dashboard')
    } catch (err) {
      setError(err.message || 'No se pudo finalizar la configuración inicial.')
    } finally {
      setGuardando(false)
    }
  }

  // Cerrar sesión sin perder el progreso.
  async function cerrarSesion() {
    if (guardando) return

    try {
      await logout()
      router.replace('/AuthScreen')
    } catch (err) {
      setError('No se pudo cerrar la sesión.')
    }
  }

  if (cargando || !authChecked) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-100 dark:bg-slate-900">
        <ActivityIndicator size="large" color="#4f46e5" />

        <Text className="mt-4 text-gray-600 dark:text-slate-300">
          Preparando tu cuenta...
        </Text>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-100 dark:bg-slate-900">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-6 pt-6 pb-10"
          keyboardShouldPersistTaps="handled"
        >
          {/* Cabecera */}
          <View className="mb-8 flex-row items-center justify-between">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              Bienvenido
            </Text>

            <Pressable
              onPress={cerrarSesion}
              disabled={guardando}
              className="rounded-xl bg-gray-200 px-4 py-3 dark:bg-slate-800"
            >
              <Text className="font-semibold text-gray-700 dark:text-slate-200">
                Cerrar sesión
              </Text>
            </Pressable>
          </View>

          <Text className="mb-5 text-base text-gray-600 dark:text-slate-300">
            Vamos a preparar tu cuenta para que puedas empezar a organizar tus
            gastos.
          </Text>

          {/* Barra de progreso */}
          <View className="mb-8 flex-row gap-2">
            <View className="h-2 flex-1 rounded-full bg-indigo-600" />

            <View
              className={`h-2 flex-1 rounded-full ${
                paso >= 2 ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-slate-700'
              }`}
            />
          </View>

          {/* PASO 1: INGRESO RECURRENTE */}
          {paso === 1 && (
            <View>
              <Ionicons name="wallet-outline" size={48} color="#4f46e5" />

              <Text className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
                Tu primer ingreso recurrente
              </Text>

              <Text className="mt-3 mb-6 text-gray-600 dark:text-slate-300">
                Indica cuánto dinero recibes cada mes. Por ejemplo, tu nómina.
                Este ingreso se registrará inicialmente y después se procesará
                cada día 1.
              </Text>

              <Text className="mb-2 font-semibold text-gray-800 dark:text-white">
                Nombre del ingreso
              </Text>

              <TextInput
                value={nombreIngreso}
                onChangeText={setNombreIngreso}
                placeholder="Ej. Nómina"
                placeholderTextColor="#94a3b8"
                maxLength={100}
                editable={!guardando}
                className="mb-5 rounded-xl border border-gray-300 bg-white px-4 py-4 text-gray-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <Text className="mb-2 font-semibold text-gray-800 dark:text-white">
                Importe mensual (€)
              </Text>

              <TextInput
                value={importeIngreso}
                onChangeText={setImporteIngreso}
                placeholder="Ej. 1500,00"
                placeholderTextColor="#94a3b8"
                keyboardType="decimal-pad"
                editable={!guardando}
                className="mb-6 rounded-xl border border-gray-300 bg-white px-4 py-4 text-gray-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <Pressable
                onPress={crearPrimerIngreso}
                disabled={guardando}
                className={`items-center rounded-xl py-4 ${
                  guardando ? 'bg-indigo-400' : 'bg-indigo-600'
                }`}
              >
                <Text className="font-bold text-white">
                  {guardando ? 'Guardando ingreso...' : 'Guardar y continuar'}
                </Text>
              </Pressable>
            </View>
          )}

          {/* PASO 2: PRIMER SOBRE */}
          {paso === 2 && (
            <View>
              <Ionicons name="layers-outline" size={48} color="#4f46e5" />

              <Text className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
                Crea tu primer sobre
              </Text>

              <Text className="mt-3 mb-4 text-gray-600 dark:text-slate-300">
                Los sobres te ayudan a reservar un presupuesto para cada
                categoría de gastos.
              </Text>

              <View className="mb-6 rounded-xl bg-indigo-50 p-4 dark:bg-slate-800">
                <Text className="text-gray-600 dark:text-slate-300">
                  Ingresos recurrentes mensuales
                </Text>

                <Text className="mt-1 text-xl font-bold text-indigo-700 dark:text-indigo-300">
                  {totalIngresos.toFixed(2)} €
                </Text>
              </View>

              <Text className="mb-2 font-semibold text-gray-800 dark:text-white">
                Nombre del sobre
              </Text>

              <TextInput
                value={nombreSobre}
                onChangeText={setNombreSobre}
                placeholder="Ej. Alimentación"
                placeholderTextColor="#94a3b8"
                maxLength={100}
                editable={!guardando}
                className="mb-5 rounded-xl border border-gray-300 bg-white px-4 py-4 text-gray-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <Text className="mb-2 font-semibold text-gray-800 dark:text-white">
                Presupuesto mensual (€)
              </Text>

              <TextInput
                value={presupuestoSobre}
                onChangeText={setPresupuestoSobre}
                placeholder="Ej. 300,00"
                placeholderTextColor="#94a3b8"
                keyboardType="decimal-pad"
                editable={!guardando}
                className="mb-3 rounded-xl border border-gray-300 bg-white px-4 py-4 text-gray-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <Text className="mb-5 text-xs text-gray-500 dark:text-slate-400">
                El dinero disponible se asignará automáticamente al sobre, hasta
                alcanzar su presupuesto mensual.
              </Text>

              <Text className="mb-3 font-semibold text-gray-800 dark:text-white">
                Prioridad
              </Text>

              <View className="mb-6 flex-row gap-2">
                {[
                  { valor: 1, texto: 'Alta' },
                  { valor: 2, texto: 'Media' },
                  { valor: 3, texto: 'Baja' },
                ].map((opcion) => (
                  <Pressable
                    key={opcion.valor}
                    onPress={() => setPrioridad(opcion.valor)}
                    disabled={guardando}
                    className={`flex-1 items-center rounded-xl border py-3 ${
                      prioridad === opcion.valor
                        ? 'border-indigo-600 bg-indigo-100 dark:bg-indigo-950'
                        : 'border-gray-300 bg-white dark:border-slate-700 dark:bg-slate-800'
                    }`}
                  >
                    <Text
                      className={`font-semibold ${
                        prioridad === opcion.valor
                          ? 'text-indigo-700 dark:text-indigo-300'
                          : 'text-gray-700 dark:text-slate-200'
                      }`}
                    >
                      {opcion.texto}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={crearPrimerSobre}
                disabled={guardando}
                className={`items-center rounded-xl py-4 ${
                  guardando ? 'bg-indigo-400' : 'bg-indigo-600'
                }`}
              >
                <Text className="font-bold text-white">
                  {guardando ? 'Guardando sobre...' : 'Guardar y continuar'}
                </Text>
              </Pressable>
            </View>
          )}

          {/* PASO 3: FINALIZAR */}
          {paso === 3 && (
            <View className="items-center pt-8">
              <Ionicons name="checkmark-circle" size={76} color="#16a34a" />

              <Text className="mt-6 text-center text-2xl font-bold text-gray-900 dark:text-white">
                ¡Todo preparado!
              </Text>

              <Text className="mt-4 mb-8 text-center text-gray-600 dark:text-slate-300">
                Ya tienes un ingreso recurrente y tu primer sobre. Puedes
                empezar a gestionar tus finanzas.
              </Text>

              <Pressable
                onPress={finalizarConfiguracion}
                disabled={guardando}
                className={`w-full items-center rounded-xl py-4 ${
                  guardando ? 'bg-indigo-400' : 'bg-indigo-600'
                }`}
              >
                <Text className="font-bold text-white">
                  {guardando ? 'Finalizando...' : 'Ir al Dashboard'}
                </Text>
              </Pressable>
            </View>
          )}

          {/* Errores */}
          {error !== '' && (
            <View className="mt-5 rounded-xl bg-red-50 p-4 dark:bg-red-950">
              <Text className="text-red-700 dark:text-red-300">{error}</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
