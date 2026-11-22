import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { useRouter, Stack } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import {
  consultarNotificaciones,
  contarNotificacionesNoLeidas,
  marcarNotificacionComoLeida,
} from '../../../src/services/notificacionService.js'

const Notificaciones = () => {
  const router = useRouter()

  const [notificaciones, setNotificaciones] = useState([])
  const [noLeidas, setNoLeidas] = useState(0)
  const [filtro, setFiltro] = useState('TODAS')

  const [loading, setLoading] = useState(true)
  const [actualizando, setActualizando] = useState(false)
  const [error, setError] = useState(null)
  const [marcandoId, setMarcandoId] = useState(null)

  const cargarNotificaciones = useCallback(async (refresco = false) => {
    try {
      if (refresco) {
        setActualizando(true)
      } else {
        setLoading(true)
      }

      setError(null)

      const [lista, cantidad] = await Promise.all([
        consultarNotificaciones(),
        contarNotificacionesNoLeidas(),
      ])

      setNotificaciones(Array.isArray(lista) ? lista : [])
      setNoLeidas(Number(cantidad) || 0)
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las notificaciones.')
    } finally {
      setLoading(false)
      setActualizando(false)
    }
  }, [])

  useEffect(() => {
    const cargarInicialmente = async () => {
      await cargarNotificaciones()
    }

    cargarInicialmente()
  }, [cargarNotificaciones])

  const notificacionesOrdenadas = useMemo(() => {
    return [...notificaciones].sort(
      (a, b) =>
        new Date(b.fechaCreacion).getTime() -
        new Date(a.fechaCreacion).getTime(),
    )
  }, [notificaciones])

  const notificacionesFiltradas = useMemo(() => {
    if (filtro === 'NO_LEIDAS') {
      return notificacionesOrdenadas.filter(
        (notificacion) => !notificacion.leida,
      )
    }

    return notificacionesOrdenadas
  }, [notificacionesOrdenadas, filtro])

  const marcarComoLeida = async (notificacion) => {
    if (notificacion.leida || marcandoId !== null) return

    try {
      setMarcandoId(notificacion.id)

      await marcarNotificacionComoLeida(notificacion.id)

      setNotificaciones((actuales) =>
        actuales.map((item) =>
          item.id === notificacion.id
            ? {
                ...item,
                leida: true,
                fechaLectura: new Date().toISOString(),
              }
            : item,
        ),
      )

      setNoLeidas((actual) => Math.max(0, actual - 1))
    } catch (err) {
      setError(err.message || 'No se pudo marcar la notificación como leída.')
    } finally {
      setMarcandoId(null)
    }
  }

  const formatoFecha = (fecha) => {
    if (!fecha) return 'Fecha no disponible'

    const fechaLocal = new Date(fecha)

    if (Number.isNaN(fechaLocal.getTime())) {
      return fecha
    }

    return fechaLocal.toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const obtenerIcono = (tipo) => {
    switch (tipo) {
      case 'GASTO_RECURRENTE_FALLIDO':
        return {
          nombre: 'alert-circle-outline',
          color: '#dc2626',
          fondo: 'bg-red-100 dark:bg-red-950/40',
        }

      case 'GASTO_RECURRENTE_RECUPERADO':
        return {
          nombre: 'checkmark-circle-outline',
          color: '#16a34a',
          fondo: 'bg-green-100 dark:bg-green-950/40',
        }

      default:
        return {
          nombre: 'notifications-outline',
          color: '#0f766e',
          fondo: 'bg-teal-100 dark:bg-teal-950/40',
        }
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <SafeAreaView className="flex-1 bg-gray-100 dark:bg-slate-900">
        <ScrollView
          contentContainerClassName="gap-4 px-6 pb-8"
          refreshControl={
            <RefreshControl
              refreshing={actualizando}
              onRefresh={() => cargarNotificaciones(true)}
              tintColor="#0f766e"
            />
          }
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
              Notificaciones
            </Text>

            <View className="h-10 w-10" />
          </View>

          {/* Resumen */}
          <View className="rounded-2xl bg-white p-5 dark:bg-slate-800">
            <Text className="text-xs font-medium uppercase text-slate-500 dark:text-slate-400">
              Notificaciones no leídas
            </Text>

            <View className="mt-2 flex-row items-center justify-between">
              <Text className="text-3xl font-bold text-slate-900 dark:text-slate-50">
                {noLeidas}
              </Text>

              <View className="h-12 w-12 items-center justify-center rounded-full bg-teal-100 dark:bg-teal-950/40">
                <Ionicons
                  name="notifications-outline"
                  size={25}
                  color="#0f766e"
                />
              </View>
            </View>

            <Text className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {noLeidas === 1
                ? 'Tienes una notificación pendiente de leer.'
                : 'Notificaciones pendientes de leer.'}
            </Text>
          </View>

          {/* Filtros */}
          <View className="flex-row rounded-xl bg-slate-200 p-1 dark:bg-slate-800">
            <Pressable
              onPress={() => setFiltro('TODAS')}
              className={`flex-1 items-center rounded-lg py-3 ${
                filtro === 'TODAS' ? 'bg-white dark:bg-slate-700' : ''
              }`}
            >
              <Text
                className={`font-semibold ${
                  filtro === 'TODAS'
                    ? 'text-slate-900 dark:text-slate-50'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Todas ({notificaciones.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setFiltro('NO_LEIDAS')}
              className={`flex-1 items-center rounded-lg py-3 ${
                filtro === 'NO_LEIDAS' ? 'bg-white dark:bg-slate-700' : ''
              }`}
            >
              <Text
                className={`font-semibold ${
                  filtro === 'NO_LEIDAS'
                    ? 'text-slate-900 dark:text-slate-50'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                No leídas ({noLeidas})
              </Text>
            </Pressable>
          </View>

          {/* Error */}
          {!!error && (
            <View className="rounded-2xl bg-red-50 p-4 dark:bg-red-950/30">
              <Text className="text-sm text-red-700 dark:text-red-300">
                {error}
              </Text>

              <Pressable
                onPress={() => cargarNotificaciones()}
                disabled={loading}
                className="mt-3 self-start rounded-xl bg-red-100 px-4 py-2 dark:bg-red-900/40"
              >
                <Text className="font-semibold text-red-700 dark:text-red-300">
                  Reintentar
                </Text>
              </Pressable>
            </View>
          )}

          {/* Listado */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              {filtro === 'TODAS'
                ? 'Todas las notificaciones'
                : 'Pendientes de leer'}
            </Text>

            {loading ? (
              <View className="items-center rounded-2xl bg-white p-8 dark:bg-slate-800">
                <ActivityIndicator size="large" color="#0f766e" />
                <Text className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Cargando notificaciones...
                </Text>
              </View>
            ) : notificacionesFiltradas.length === 0 ? (
              <View className="items-center rounded-2xl bg-white px-5 py-8 dark:bg-slate-800">
                <Ionicons
                  name="notifications-off-outline"
                  size={36}
                  color="#94a3b8"
                />

                <Text className="mt-3 text-base font-semibold text-slate-800 dark:text-slate-100">
                  {filtro === 'NO_LEIDAS'
                    ? 'No tienes notificaciones pendientes'
                    : 'Todavía no tienes notificaciones'}
                </Text>

                <Text className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
                  {filtro === 'NO_LEIDAS'
                    ? 'Has leído todas tus notificaciones.'
                    : 'Cuando haya novedades, aparecerán aquí.'}
                </Text>
              </View>
            ) : (
              notificacionesFiltradas.map((notificacion) => {
                const icono = obtenerIcono(notificacion.tipo)
                const marcando = marcandoId === notificacion.id

                return (
                  <Pressable
                    key={notificacion.id}
                    onPress={() => marcarComoLeida(notificacion)}
                    disabled={notificacion.leida || marcandoId !== null}
                    accessibilityRole="button"
                    accessibilityLabel={`${notificacion.titulo}. ${
                      notificacion.leida ? 'Leída' : 'No leída'
                    }`}
                    className={`rounded-2xl p-4 ${
                      notificacion.leida
                        ? 'bg-white dark:bg-slate-800'
                        : 'border border-teal-200 bg-teal-50 dark:border-teal-900 dark:bg-slate-800'
                    }`}
                  >
                    <View className="flex-row items-start gap-3">
                      <View
                        className={`h-11 w-11 items-center justify-center rounded-full ${icono.fondo}`}
                      >
                        <Ionicons
                          name={icono.nombre}
                          size={23}
                          color={icono.color}
                        />
                      </View>

                      <View className="flex-1">
                        <View className="flex-row items-start justify-between gap-2">
                          <Text className="flex-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                            {notificacion.titulo}
                          </Text>

                          {!notificacion.leida && (
                            <View className="mt-1 h-2.5 w-2.5 rounded-full bg-teal-600" />
                          )}
                        </View>

                        <Text className="mt-2 text-sm leading-5 text-slate-600 dark:text-slate-300">
                          {notificacion.mensaje}
                        </Text>

                        {!!notificacion.nombreRecurrencia && (
                          <Text className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                            {notificacion.nombreRecurrencia}
                          </Text>
                        )}

                        <View className="mt-3 flex-row items-center justify-between">
                          <Text className="text-xs text-slate-400 dark:text-slate-500">
                            {formatoFecha(notificacion.fechaCreacion)}
                          </Text>

                          {marcando ? (
                            <ActivityIndicator size="small" color="#0f766e" />
                          ) : (
                            <Text
                              className={`text-xs font-semibold ${
                                notificacion.leida
                                  ? 'text-slate-400'
                                  : 'text-teal-700 dark:text-teal-400'
                              }`}
                            >
                              {notificacion.leida
                                ? 'Leída'
                                : 'Marcar como leída'}
                            </Text>
                          )}
                        </View>
                      </View>
                    </View>
                  </Pressable>
                )
              })
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  )
}

export default Notificaciones
