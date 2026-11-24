import {
  View,
  Text,
  ActivityIndicator,
  Pressable,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native'
import { useEffect, useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useColorScheme } from 'nativewind'

import { useSaldo } from '../../../hooks/useSaldo.js'
import { consultarHistorialSobre } from '../../../src/services/historialService.js'
import {
  asignarPresupuesto,
  transferirPresupuesto,
} from '../../../src/services/presupuestoService.js'
import { registrarMovimiento } from '../../../src/services/movimientoService.js'
import { desactivarSobre } from '../../../src/services/sobreService.js'
import FormularioSobre from '../../../components/sobres/FormularioSobre.jsx'

const obtenerFechaLocal = () => {
  const fecha = new Date()
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')

  return `${anio}-${mes}-${dia}`
}

const formatearImporte = (importe) =>
  Number(importe ?? 0).toLocaleString('es-ES', {
    style: 'currency',
    currency: 'EUR',
  })

const formatearFecha = (fecha) =>
  new Date(`${fecha}T00:00:00`).toLocaleDateString('es-ES')

const convertirImporte = (valor) => {
  const normalizado = String(valor ?? '')
    .trim()
    .replace(',', '.')

  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) {
    return null
  }

  const importe = Number(normalizado)

  return Number.isFinite(importe) ? importe : null
}

const tipoMovimiento = {
  ASIGNACION: 'Asignación',
  RETIRADA: 'Retirada',
  TRANSFERENCIA: 'Transferencia',
  INGRESO: 'Ingreso',
  GASTO: 'Gasto',
}

const DetalleSobre = () => {
  const { id } = useLocalSearchParams()
  const router = useRouter()
  const { colorScheme } = useColorScheme()

  const { sobres, saldoSinAsignar, loading, error, actualizarResumen } =
    useSaldo()

  // Estados del historial.
  const [movimientos, setMovimientos] = useState([])
  const [loadingHistorial, setLoadingHistorial] = useState(false)
  const [errorHistorial, setErrorHistorial] = useState('')

  // Estados de paginación.
  const [paginaActual, setPaginaActual] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [totalMovimientos, setTotalMovimientos] = useState(0)
  const [primeraPagina, setPrimeraPagina] = useState(true)
  const [ultimaPagina, setUltimaPagina] = useState(true)

  // Estado del modal de edición.
  const [modalEdicionVisible, setModalEdicionVisible] = useState(false)

  // Estados del modal de eliminación.
  const [modalEliminacionVisible, setModalEliminacionVisible] = useState(false)
  const [eliminandoSobre, setEliminandoSobre] = useState(false)
  const [errorEliminacion, setErrorEliminacion] = useState('')

  // Estados del modal de asignación.
  const [modalAsignacionVisible, setModalAsignacionVisible] = useState(false)
  const [importeAsignacion, setImporteAsignacion] = useState('')
  const [conceptoAsignacion, setConceptoAsignacion] = useState('')
  const [enviandoAsignacion, setEnviandoAsignacion] = useState(false)
  const [errorAsignacion, setErrorAsignacion] = useState('')

  // Estados del modal de gasto.
  const [modalGastoVisible, setModalGastoVisible] = useState(false)
  const [conceptoGasto, setConceptoGasto] = useState('')
  const [importeGasto, setImporteGasto] = useState('')
  const [fechaGasto, setFechaGasto] = useState(obtenerFechaLocal())
  const [coberturasGasto, setCoberturasGasto] = useState({})
  const [enviandoGasto, setEnviandoGasto] = useState(false)
  const [errorGasto, setErrorGasto] = useState('')

  // Estados del modal de transferencia.
  const [modalTransferenciaVisible, setModalTransferenciaVisible] =
    useState(false)
  const [destinoTransferencia, setDestinoTransferencia] = useState('')
  const [importeTransferencia, setImporteTransferencia] = useState('')
  const [conceptoTransferencia, setConceptoTransferencia] = useState('')
  const [enviandoTransferencia, setEnviandoTransferencia] = useState(false)
  const [errorTransferencia, setErrorTransferencia] = useState('')

  // Permite volver a consultar el historial después de un movimiento.
  const [actualizacionHistorial, setActualizacionHistorial] = useState(0)

  const sobre = sobres.find((item) => String(item.id) === String(id))

  // Sobres activos que pueden aportar dinero para cubrir un gasto.
  const sobresDisponiblesCobertura = sobres.filter(
    (item) =>
      item.activo &&
      String(item.id) !== String(id) &&
      Number(item.saldo ?? 0) > 0,
  )

  // Sobres activos que pueden recibir una transferencia.
  const sobresDestinoTransferencia = sobres.filter(
    (item) => item.activo !== false && String(item.id) !== String(id),
  )

  const importeNumerico = convertirImporte(importeGasto)

  const saldoDisponibleSobre = Math.max(Number(sobre?.saldo ?? 0), 0)

  const saldoDisponibleSinAsignar = Math.max(Number(saldoSinAsignar ?? 0), 0)

  // Déficit que queda después de utilizar el sobre y el dinero sin asignar.
  const importePendienteCobertura =
    importeNumerico !== null && importeNumerico > 0
      ? Math.max(
          importeNumerico - saldoDisponibleSobre - saldoDisponibleSinAsignar,
          0,
        )
      : 0

  const totalCoberturas = Object.values(coberturasGasto).reduce(
    (total, valor) => total + (convertirImporte(valor) ?? 0),
    0,
  )

  const coberturasCompletas =
    Math.round(totalCoberturas * 100) ===
    Math.round(importePendienteCobertura * 100)

  const importeTransferenciaNumerico = convertirImporte(importeTransferencia)

  const sobreDestinoSeleccionado = sobresDestinoTransferencia.find(
    (item) => String(item.id) === String(destinoTransferencia),
  )

  // Consultar el historial cuando cambia el sobre o la página.
  useEffect(() => {
    let cancelado = false

    const cargarHistorial = async () => {
      try {
        setLoadingHistorial(true)
        setErrorHistorial('')

        const respuesta = await consultarHistorialSobre(id, paginaActual)

        if (cancelado) return

        setMovimientos(respuesta.content)
        setPaginaActual(respuesta.number)
        setTotalPaginas(respuesta.totalPages)
        setTotalMovimientos(respuesta.totalElements)
        setPrimeraPagina(respuesta.first)
        setUltimaPagina(respuesta.last)
      } catch (error) {
        if (cancelado) return

        console.error('Error al consultar el historial:', error)
        setErrorHistorial(error.message)
      } finally {
        if (!cancelado) {
          setLoadingHistorial(false)
        }
      }
    }

    if (id) {
      cargarHistorial()
    }

    return () => {
      cancelado = true
    }
  }, [id, paginaActual, actualizacionHistorial])

  // Abrir el modal de edición.
  const abrirModalEdicion = () => {
    setModalEdicionVisible(true)
  }

  // Cerrar el modal de edición.
  const cerrarModalEdicion = () => {
    setModalEdicionVisible(false)
  }

  // Finalizar la edición después de guardar los cambios.
  const finalizarEdicion = () => {
    setModalEdicionVisible(false)
  }

  // Abrir y cerrar la confirmación de eliminación.
  const abrirModalEliminacion = () => {
    setErrorEliminacion('')
    setModalEliminacionVisible(true)
  }

  const cerrarModalEliminacion = () => {
    if (eliminandoSobre) return
    setModalEliminacionVisible(false)
    setErrorEliminacion('')
  }

  // Desactivar el sobre y actualizar la información financiera.
  const gestionarEliminacion = async () => {
    if (eliminandoSobre) return
    setErrorEliminacion('')
    setEliminandoSobre(true)

    try {
      await desactivarSobre(Number(id))
    } catch (error) {
      console.error('Error al eliminar el sobre:', error)
      setErrorEliminacion(error.message || 'No se pudo eliminar el sobre.')
      setEliminandoSobre(false)
      return
    }

    setModalEliminacionVisible(false)
    await actualizarResumen()
    router.replace('/Dashboard')
  }

  // Abrir el modal de asignación.
  const abrirModalAsignacion = () => {
    setImporteAsignacion('')
    setConceptoAsignacion('')
    setErrorAsignacion('')
    setModalAsignacionVisible(true)
  }

  // Cerrar el modal de asignación.
  const cerrarModalAsignacion = () => {
    if (enviandoAsignacion) return

    setModalAsignacionVisible(false)
    setErrorAsignacion('')
  }

  // Enviar una asignación al backend.
  const gestionarAsignacion = async () => {
    setErrorAsignacion('')

    const importeNormalizado = importeAsignacion.trim().replace(',', '.')

    if (!/^\d+(\.\d{1,2})?$/.test(importeNormalizado)) {
      setErrorAsignacion(
        'Introduce un importe válido con un máximo de dos decimales.',
      )
      return
    }

    const importe = Number(importeNormalizado)

    if (!Number.isFinite(importe) || importe <= 0) {
      setErrorAsignacion('El importe debe ser mayor que cero.')
      return
    }

    try {
      setEnviandoAsignacion(true)

      await asignarPresupuesto(Number(id), importe, conceptoAsignacion.trim())

      setModalAsignacionVisible(false)
      setImporteAsignacion('')
      setConceptoAsignacion('')

      await actualizarResumen()

      setPaginaActual(0)
      setActualizacionHistorial((valor) => valor + 1)
    } catch (error) {
      console.error('Error al realizar la asignación:', error)
      setErrorAsignacion(error.message || 'No se pudo realizar la asignación.')
    } finally {
      setEnviandoAsignacion(false)
    }
  }

  // Abrir el modal de gasto.
  const abrirModalGasto = () => {
    setConceptoGasto('')
    setImporteGasto('')
    setFechaGasto(obtenerFechaLocal())
    setCoberturasGasto({})
    setErrorGasto('')
    setModalGastoVisible(true)
  }

  // Cerrar el modal de gasto.
  const cerrarModalGasto = () => {
    if (enviandoGasto) return

    setModalGastoVisible(false)
    setErrorGasto('')
  }

  // Modificar la aportación de un sobre.
  const actualizarCobertura = (sobreId, importe) => {
    setCoberturasGasto((actuales) => ({
      ...actuales,
      [sobreId]: importe,
    }))
  }

  // Registrar el gasto en el backend.
  const gestionarGasto = async () => {
    setErrorGasto('')

    const concepto = conceptoGasto.trim()

    if (!concepto) {
      setErrorGasto('Introduce un concepto para el gasto.')
      return
    }

    if (concepto.length > 255) {
      setErrorGasto('El concepto no puede superar los 255 caracteres.')
      return
    }

    const importe = convertirImporte(importeGasto)

    if (importe === null || importe <= 0) {
      setErrorGasto(
        'Introduce un importe válido con un máximo de dos decimales.',
      )
      return
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaGasto)) {
      setErrorGasto('Introduce una fecha válida con formato AAAA-MM-DD.')
      return
    }

    const fechaComprobacion = new Date(`${fechaGasto}T00:00:00`)

    if (
      Number.isNaN(fechaComprobacion.getTime()) ||
      obtenerFechaLocalDesdeDate(fechaComprobacion) !== fechaGasto
    ) {
      setErrorGasto('La fecha introducida no es válida.')
      return
    }

    const coberturas = []

    for (const sobreOrigen of sobresDisponiblesCobertura) {
      const valor = coberturasGasto[sobreOrigen.id]

      if (!valor?.trim()) continue

      const importeCobertura = convertirImporte(valor)

      if (importeCobertura === null || importeCobertura <= 0) {
        setErrorGasto(
          `Introduce un importe válido para el sobre ${sobreOrigen.nombre}.`,
        )
        return
      }

      if (importeCobertura > Number(sobreOrigen.saldo ?? 0)) {
        setErrorGasto(
          `El sobre ${sobreOrigen.nombre} no tiene saldo suficiente.`,
        )
        return
      }

      coberturas.push({
        sobreOrigenId: Number(sobreOrigen.id),
        importe: importeCobertura,
      })
    }

    const sumaCoberturas = coberturas.reduce(
      (total, cobertura) => total + cobertura.importe,
      0,
    )

    if (
      Math.round(sumaCoberturas * 100) !==
      Math.round(importePendienteCobertura * 100)
    ) {
      setErrorGasto(
        `Las coberturas deben sumar exactamente ${formatearImporte(importePendienteCobertura)}.`,
      )
      return
    }

    try {
      setEnviandoGasto(true)

      await registrarMovimiento({
        concepto,
        importe,
        tipo: 'GASTO',
        fecha: fechaGasto,
        sobreId: Number(id),
        coberturas,
      })

      setModalGastoVisible(false)
      setConceptoGasto('')
      setImporteGasto('')
      setCoberturasGasto({})

      await actualizarResumen()

      setPaginaActual(0)
      setActualizacionHistorial((valor) => valor + 1)
    } catch (error) {
      console.error('Error al registrar el gasto:', error)
      setErrorGasto(error.message || 'No se pudo registrar el gasto.')
    } finally {
      setEnviandoGasto(false)
    }
  }

  // Abrir el modal de transferencia.
  const abrirModalTransferencia = () => {
    setDestinoTransferencia('')
    setImporteTransferencia('')
    setConceptoTransferencia('')
    setErrorTransferencia('')
    setModalTransferenciaVisible(true)
  }

  // Cerrar el modal de transferencia.
  const cerrarModalTransferencia = () => {
    if (enviandoTransferencia) return

    setModalTransferenciaVisible(false)
    setErrorTransferencia('')
  }

  // Transferir dinero al sobre seleccionado.
  const gestionarTransferencia = async () => {
    setErrorTransferencia('')

    if (!destinoTransferencia) {
      setErrorTransferencia('Selecciona un sobre de destino.')
      return
    }

    if (!sobreDestinoSeleccionado) {
      setErrorTransferencia('El sobre de destino ya no está disponible.')
      return
    }

    const importe = convertirImporte(importeTransferencia)

    if (importe === null || importe <= 0) {
      setErrorTransferencia(
        'Introduce un importe válido con un máximo de dos decimales.',
      )
      return
    }

    if (Math.round(importe * 100) > Math.round(saldoDisponibleSobre * 100)) {
      setErrorTransferencia(
        'El sobre no tiene saldo suficiente para realizar esta transferencia.',
      )
      return
    }

    const concepto = conceptoTransferencia.trim()

    if (concepto.length > 200) {
      setErrorTransferencia('El concepto no puede superar los 200 caracteres.')
      return
    }

    try {
      setEnviandoTransferencia(true)

      await transferirPresupuesto(
        Number(id),
        Number(destinoTransferencia),
        importe,
        concepto,
      )

      setModalTransferenciaVisible(false)
      setDestinoTransferencia('')
      setImporteTransferencia('')
      setConceptoTransferencia('')

      await actualizarResumen()

      setPaginaActual(0)
      setActualizacionHistorial((valor) => valor + 1)
    } catch (error) {
      console.error('Error al realizar la transferencia:', error)
      setErrorTransferencia(
        error.message || 'No se pudo realizar la transferencia.',
      )
    } finally {
      setEnviandoTransferencia(false)
    }
  }

  // Cambiar a la página anterior.
  const irPaginaAnterior = () => {
    if (!primeraPagina && !loadingHistorial) {
      setPaginaActual((pagina) => pagina - 1)
    }
  }

  // Cambiar a la página siguiente.
  const irPaginaSiguiente = () => {
    if (!ultimaPagina && !loadingHistorial) {
      setPaginaActual((pagina) => pagina + 1)
    }
  }

  // Mientras se cargan los sobres.
  if (loading && !sobre) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-100 dark:bg-slate-900">
        <ActivityIndicator size="large" />
        <Text className="mt-3 text-gray-600 dark:text-gray-300">
          Cargando sobre...
        </Text>
      </SafeAreaView>
    )
  }

  // Si no se pudieron cargar los datos.
  if (error && !sobre) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-100 px-6 dark:bg-slate-900">
        <Text className="text-center text-red-600 dark:text-red-400">
          No se pudo cargar la información del sobre.
        </Text>

        <Pressable
          onPress={() => router.back()}
          className="mt-4 rounded-xl bg-gray-200 px-4 py-3 dark:bg-slate-700"
        >
          <Text className="font-semibold text-gray-800 dark:text-white">
            Volver
          </Text>
        </Pressable>
      </SafeAreaView>
    )
  }

  // Si el identificador no corresponde a ningún sobre.
  if (!sobre) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-100 px-6 dark:bg-slate-900">
        <Text className="text-center text-gray-700 dark:text-gray-300">
          No se ha encontrado el sobre solicitado.
        </Text>

        <Pressable
          onPress={() => router.back()}
          className="mt-4 rounded-xl bg-gray-200 px-4 py-3 dark:bg-slate-700"
        >
          <Text className="font-semibold text-gray-800 dark:text-white">
            Volver
          </Text>
        </Pressable>
      </SafeAreaView>
    )
  }

  const saldo = Number(sobre.saldo ?? 0)
  const presupuestoMensual = Number(sobre.presupuestoMensual ?? 0)
  const gastadoMes = Number(sobre.gastadoMes ?? 0)

  const restantePresupuesto = presupuestoMensual - gastadoMes

  const porcentajeGastado =
    presupuestoMensual > 0 ? (gastadoMes / presupuestoMensual) * 100 : 0

  const colorIconoAsignacion = colorScheme === 'dark' ? '#4ADE80' : '#15803D'
  const colorIconoGasto = colorScheme === 'dark' ? '#F87171' : '#B91C1C'
  const colorIconoTransferencia = colorScheme === 'dark' ? '#60A5FA' : '#1D4ED8'

  return (
    <SafeAreaView className="flex-1 bg-gray-100 dark:bg-slate-900">
      <ScrollView
        className="flex-1"
        contentContainerClassName="p-6 pb-8"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Cabecera */}
        <View className="mb-6 flex-row items-center">
          <Pressable
            onPress={() => router.back()}
            className="mr-4 rounded-xl bg-white p-3 dark:bg-slate-700"
          >
            <Text className="text-gray-900 dark:text-white">←</Text>
          </Pressable>

          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              {sobre.nombre}
            </Text>

            {!!sobre.descripcion && (
              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {sobre.descripcion}
              </Text>
            )}
          </View>

          <Pressable
            onPress={abrirModalEdicion}
            className="ml-2 flex-row items-center rounded-xl bg-gray-200 px-3 py-2 dark:bg-slate-700"
          >
            <Ionicons
              name="create-outline"
              size={18}
              color={colorScheme === 'dark' ? '#FFFFFF' : '#374151'}
            />
            <Text className="ml-1 font-semibold text-gray-800 dark:text-white">
              Editar
            </Text>
          </Pressable>
        </View>

        {/* Saldo */}
        <View className="mb-4 rounded-2xl bg-white p-5 dark:bg-slate-700">
          <Text className="text-sm text-gray-500 dark:text-gray-300">
            Saldo disponible
          </Text>

          <Text className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            {formatearImporte(saldo)}
          </Text>
        </View>

        {/* Acciones del sobre */}
        <View className="mb-4 flex-row gap-3">
          <Pressable
            onPress={abrirModalAsignacion}
            className="min-w-0 flex-1 items-center justify-center rounded-xl bg-green-100 px-1 py-4 dark:bg-green-900/50"
          >
            <Ionicons
              name="arrow-down-circle"
              size={28}
              color={colorIconoAsignacion}
            />
            <Text className="mt-2 text-center text-sm font-semibold text-green-800 dark:text-green-200">
              Asignación
            </Text>
          </Pressable>

          <Pressable
            onPress={abrirModalGasto}
            className="min-w-0 flex-1 items-center justify-center rounded-xl bg-red-100 px-1 py-4 dark:bg-red-900/50"
          >
            <Ionicons
              name="arrow-up-circle"
              size={28}
              color={colorIconoGasto}
            />
            <Text className="mt-2 text-center text-sm font-semibold text-red-800 dark:text-red-200">
              Gasto
            </Text>
          </Pressable>

          <Pressable
            onPress={abrirModalTransferencia}
            className="min-w-0 flex-1 items-center justify-center rounded-xl bg-blue-100 px-1 py-4 dark:bg-blue-900/50"
          >
            <Ionicons
              name="swap-horizontal"
              size={28}
              color={colorIconoTransferencia}
            />
            <Text className="mt-2 text-center text-sm font-semibold text-blue-800 dark:text-blue-200">
              Transferencia
            </Text>
          </Pressable>
        </View>

        {/* Presupuesto mensual */}
        <View className="mb-4 rounded-2xl bg-white p-5 dark:bg-slate-700">
          <Text className="text-sm text-gray-500 dark:text-gray-300">
            Presupuesto mensual
          </Text>

          {presupuestoMensual > 0 ? (
            <>
              <Text className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                {formatearImporte(presupuestoMensual)}
              </Text>

              <View className="mt-4">
                <View className="flex-row justify-between">
                  <Text className="text-sm text-gray-500 dark:text-gray-300">
                    Gastado este mes
                  </Text>

                  <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                    {formatearImporte(gastadoMes)}
                  </Text>
                </View>

                <View className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-slate-600">
                  <View
                    className="h-full rounded-full bg-indigo-600"
                    style={{
                      width: `${Math.min(porcentajeGastado, 100)}%`,
                    }}
                  />
                </View>

                <Text className="mt-2 text-sm text-gray-500 dark:text-gray-300">
                  {restantePresupuesto >= 0
                    ? `Quedan ${formatearImporte(restantePresupuesto)}`
                    : `Exceso de ${formatearImporte(Math.abs(restantePresupuesto))}`}
                </Text>
              </View>
            </>
          ) : (
            <Text className="mt-2 text-gray-400 dark:text-gray-300">
              Sin presupuesto mensual configurado
            </Text>
          )}
        </View>

        {/* Historial de movimientos */}
        <View className="mt-2">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              Historial de movimientos
            </Text>

            <Text className="text-sm text-gray-500 dark:text-gray-400">
              {totalMovimientos} registros
            </Text>
          </View>

          {loadingHistorial ? (
            <View className="items-center justify-center py-6">
              <ActivityIndicator size="small" />
              <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Cargando movimientos...
              </Text>
            </View>
          ) : errorHistorial ? (
            <Text className="py-4 text-center text-red-600 dark:text-red-400">
              No se pudo cargar el historial: {errorHistorial}
            </Text>
          ) : movimientos.length === 0 ? (
            <Text className="py-4 text-center text-gray-500 dark:text-gray-400">
              Todavía no hay movimientos en este sobre.
            </Text>
          ) : (
            <>
              <View className="gap-3">
                {movimientos.map((movimiento) => {
                  const esPositivo = movimiento.importe > 0

                  return (
                    <View
                      key={`${movimiento.origen}-${movimiento.id}`}
                      className="flex-row items-center justify-between rounded-xl bg-white p-4 dark:bg-slate-700"
                    >
                      <View className="flex-1 pr-3">
                        <Text className="font-semibold text-gray-900 dark:text-white">
                          {movimiento.concepto}
                        </Text>

                        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-300">
                          {tipoMovimiento[movimiento.tipo] ?? movimiento.tipo}
                          {' · '}
                          {formatearFecha(movimiento.fecha)}
                        </Text>
                      </View>

                      <Text
                        className={`font-bold ${
                          esPositivo
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {esPositivo ? '+' : ''}
                        {formatearImporte(movimiento.importe)}
                      </Text>
                    </View>
                  )
                })}
              </View>

              {/* Controles de paginación */}
              <View className="mt-4 flex-row items-center justify-between">
                <Pressable
                  onPress={irPaginaAnterior}
                  disabled={primeraPagina || loadingHistorial}
                  className={`rounded-xl px-4 py-3 ${
                    primeraPagina
                      ? 'bg-gray-200 dark:bg-slate-800'
                      : 'bg-indigo-600'
                  }`}
                >
                  <Text
                    className={`font-semibold ${
                      primeraPagina
                        ? 'text-gray-400 dark:text-gray-500'
                        : 'text-white'
                    }`}
                  >
                    Anterior
                  </Text>
                </Pressable>

                <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Página {paginaActual + 1} de {Math.max(totalPaginas, 1)}
                </Text>

                <Pressable
                  onPress={irPaginaSiguiente}
                  disabled={ultimaPagina || loadingHistorial}
                  className={`rounded-xl px-4 py-3 ${
                    ultimaPagina
                      ? 'bg-gray-200 dark:bg-slate-800'
                      : 'bg-indigo-600'
                  }`}
                >
                  <Text
                    className={`font-semibold ${
                      ultimaPagina
                        ? 'text-gray-400 dark:text-gray-500'
                        : 'text-white'
                    }`}
                  >
                    Siguiente
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
        {/* Eliminación del sobre */}
        <Pressable
          onPress={abrirModalEliminacion}
          className="mt-6 flex-row items-center justify-center gap-2 rounded-xl border border-red-500 px-4 py-3"
        >
          <Ionicons name="trash-outline" size={20} color={colorIconoGasto} />
          <Text className="font-semibold text-red-700 dark:text-red-400">
            Eliminar sobre
          </Text>
        </Pressable>
      </ScrollView>

      {/* Modal de eliminación */}
      <Modal
        visible={modalEliminacionVisible}
        transparent
        animationType="fade"
        onRequestClose={cerrarModalEliminacion}
      >
        <View className="flex-1 justify-center bg-black/50 px-5 py-8">
          <View className="max-h-full overflow-hidden rounded-2xl bg-white dark:bg-slate-800">
            <ScrollView contentContainerClassName="p-6">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                ¿Eliminar el sobre {sobre.nombre}?
              </Text>
              <Text className="mt-4 text-gray-700 dark:text-gray-300">
                El saldo disponible ({formatearImporte(sobre.saldo)}) volverá al saldo sin asignar.
              </Text>
              <Text className="mt-3 text-gray-700 dark:text-gray-300">
                Se desactivarán los gastos recurrentes asociados y se cancelarán sus obligaciones pendientes. Se conservará el historial.
              </Text>
              <Text className="mt-3 font-semibold text-red-700 dark:text-red-400">
                Esta acción no se puede deshacer.
              </Text>
              {!!errorEliminacion && (
                <Text className="mt-4 text-sm text-red-600 dark:text-red-400">
                  {errorEliminacion}
                </Text>
              )}
              <View className="mt-6 flex-row gap-3">
                <Pressable
                  onPress={cerrarModalEliminacion}
                  disabled={eliminandoSobre}
                  className="flex-1 items-center rounded-xl bg-gray-200 px-3 py-3 dark:bg-slate-700"
                >
                  <Text className="font-semibold text-gray-800 dark:text-white">
                    Cancelar
                  </Text>
                </Pressable>
                <Pressable
                  onPress={gestionarEliminacion}
                  disabled={eliminandoSobre}
                  className={`flex-1 items-center justify-center rounded-xl px-3 py-3 ${
                    eliminandoSobre ? 'bg-red-400' : 'bg-red-600'
                  }`}
                >
                  {eliminandoSobre ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="font-semibold text-white">Eliminar</Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal de edición */}
      <Modal
        visible={modalEdicionVisible}
        transparent
        animationType="fade"
        onRequestClose={cerrarModalEdicion}
      >
        <View className="flex-1 justify-center bg-black/50 px-5 py-8">
          <View className="max-h-full overflow-hidden rounded-2xl">
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {modalEdicionVisible && (
                <FormularioSobre
                  sobre={sobre}
                  onGuardado={finalizarEdicion}
                  onCancelar={cerrarModalEdicion}
                />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal de asignación */}
      <Modal
        visible={modalAsignacionVisible}
        transparent
        animationType="fade"
        onRequestClose={cerrarModalAsignacion}
      >
        <View className="flex-1 justify-center bg-black/50 px-6">
          <View className="rounded-2xl bg-white p-6 dark:bg-slate-800">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              Asignación de dinero
            </Text>

            <Text className="mt-2 text-sm text-gray-500 dark:text-gray-300">
              Vas a asignar dinero al sobre {sobre.nombre}.
            </Text>

            <Text className="mb-2 mt-5 font-medium text-gray-800 dark:text-gray-200">
              Importe (€)
            </Text>

            <TextInput
              value={importeAsignacion}
              onChangeText={setImporteAsignacion}
              placeholder="Ej. 50,00"
              placeholderTextColor="#9CA3AF"
              keyboardType="decimal-pad"
              editable={!enviandoAsignacion}
              className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            />

            <Text className="mb-2 mt-4 font-medium text-gray-800 dark:text-gray-200">
              Concepto (opcional)
            </Text>

            <TextInput
              value={conceptoAsignacion}
              onChangeText={setConceptoAsignacion}
              placeholder="Ej. Aportación mensual"
              placeholderTextColor="#9CA3AF"
              maxLength={200}
              editable={!enviandoAsignacion}
              className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            />

            {!!errorAsignacion && (
              <Text className="mt-4 text-sm text-red-600 dark:text-red-400">
                {errorAsignacion}
              </Text>
            )}

            <View className="mt-6 flex-row gap-3">
              <Pressable
                onPress={cerrarModalAsignacion}
                disabled={enviandoAsignacion}
                className="flex-1 items-center rounded-xl bg-gray-200 px-4 py-3 dark:bg-slate-700"
              >
                <Text className="font-semibold text-gray-800 dark:text-white">
                  Cancelar
                </Text>
              </Pressable>

              <Pressable
                onPress={gestionarAsignacion}
                disabled={enviandoAsignacion}
                className={`flex-1 flex-row items-center justify-center rounded-xl px-4 py-3 ${
                  enviandoAsignacion ? 'bg-indigo-400' : 'bg-indigo-600'
                }`}
              >
                {enviandoAsignacion ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="font-semibold text-white">Confirmar</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de gasto */}
      <Modal
        visible={modalGastoVisible}
        transparent
        animationType="fade"
        onRequestClose={cerrarModalGasto}
      >
        <View className="flex-1 justify-center bg-black/50 px-5 py-8">
          <View className="max-h-full rounded-2xl bg-white p-5 dark:bg-slate-800">
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Registrar gasto
              </Text>

              <Text className="mt-2 text-sm text-gray-500 dark:text-gray-300">
                El gasto se registrará en el sobre {sobre.nombre}.
              </Text>

              {/* Concepto */}
              <Text className="mb-2 mt-5 font-medium text-gray-800 dark:text-gray-200">
                Concepto
              </Text>

              <TextInput
                value={conceptoGasto}
                onChangeText={setConceptoGasto}
                placeholder="Ej. Compra supermercado"
                placeholderTextColor="#9CA3AF"
                maxLength={255}
                editable={!enviandoGasto}
                className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              />

              {/* Importe */}
              <Text className="mb-2 mt-4 font-medium text-gray-800 dark:text-gray-200">
                Importe (€)
              </Text>

              <TextInput
                value={importeGasto}
                onChangeText={setImporteGasto}
                placeholder="Ej. 45,00"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                editable={!enviandoGasto}
                className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              />

              {/* Fecha */}
              <Text className="mb-2 mt-4 font-medium text-gray-800 dark:text-gray-200">
                Fecha (AAAA-MM-DD)
              </Text>

              <TextInput
                value={fechaGasto}
                onChangeText={setFechaGasto}
                placeholder="AAAA-MM-DD"
                placeholderTextColor="#9CA3AF"
                keyboardType="numbers-and-punctuation"
                editable={!enviandoGasto}
                className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              />

              {/* Resumen de cobertura */}
              {importeNumerico !== null && importeNumerico > 0 && (
                <View className="mt-5 rounded-xl bg-gray-100 p-4 dark:bg-slate-700">
                  <Text className="font-semibold text-gray-900 dark:text-white">
                    Cobertura del gasto
                  </Text>

                  <View className="mt-3 flex-row justify-between">
                    <Text className="text-sm text-gray-600 dark:text-gray-300">
                      Saldo del sobre
                    </Text>
                    <Text className="text-sm font-medium text-gray-900 dark:text-white">
                      {formatearImporte(saldoDisponibleSobre)}
                    </Text>
                  </View>

                  <View className="mt-2 flex-row justify-between">
                    <Text className="text-sm text-gray-600 dark:text-gray-300">
                      Dinero sin asignar
                    </Text>
                    <Text className="text-sm font-medium text-gray-900 dark:text-white">
                      {formatearImporte(saldoDisponibleSinAsignar)}
                    </Text>
                  </View>

                  <View className="mt-3 border-t border-gray-300 pt-3 dark:border-slate-600">
                    <View className="flex-row justify-between">
                      <Text className="font-semibold text-gray-900 dark:text-white">
                        Importe pendiente
                      </Text>
                      <Text className="font-bold text-gray-900 dark:text-white">
                        {formatearImporte(importePendienteCobertura)}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Selección de sobres para cubrir el déficit */}
              {importePendienteCobertura > 0 && (
                <View className="mt-5">
                  <Text className="font-semibold text-gray-900 dark:text-white">
                    Sobres para completar el gasto
                  </Text>

                  <Text className="mt-1 text-sm text-gray-500 dark:text-gray-300">
                    Indica cuánto dinero quieres retirar de cada sobre. Las
                    aportaciones deben sumar exactamente el importe pendiente.
                  </Text>

                  {sobresDisponiblesCobertura.length === 0 ? (
                    <Text className="mt-3 text-sm text-red-600 dark:text-red-400">
                      No hay otros sobres activos con saldo disponible.
                    </Text>
                  ) : (
                    <View className="mt-3 gap-3">
                      {sobresDisponiblesCobertura.map((sobreOrigen) => (
                        <View
                          key={sobreOrigen.id}
                          className="rounded-xl border border-gray-200 p-3 dark:border-slate-600"
                        >
                          <View className="mb-2 flex-row items-center justify-between">
                            <Text className="flex-1 font-medium text-gray-900 dark:text-white">
                              {sobreOrigen.nombre}
                            </Text>

                            <Text className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                              Disponible: {formatearImporte(sobreOrigen.saldo)}
                            </Text>
                          </View>

                          <TextInput
                            value={coberturasGasto[sobreOrigen.id] ?? ''}
                            onChangeText={(valor) =>
                              actualizarCobertura(sobreOrigen.id, valor)
                            }
                            placeholder="Aportación (€)"
                            placeholderTextColor="#9CA3AF"
                            keyboardType="decimal-pad"
                            editable={!enviandoGasto}
                            className="rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                          />
                        </View>
                      ))}
                    </View>
                  )}

                  <View className="mt-4 flex-row justify-between">
                    <Text className="text-sm text-gray-600 dark:text-gray-300">
                      Total aportado
                    </Text>
                    <Text
                      className={`font-semibold ${
                        coberturasCompletas
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-orange-600 dark:text-orange-400'
                      }`}
                    >
                      {formatearImporte(totalCoberturas)} /{' '}
                      {formatearImporte(importePendienteCobertura)}
                    </Text>
                  </View>
                </View>
              )}

              {/* Error */}
              {!!errorGasto && (
                <Text className="mt-4 text-sm text-red-600 dark:text-red-400">
                  {errorGasto}
                </Text>
              )}

              {/* Botones */}
              <View className="mt-6 flex-row gap-3">
                <Pressable
                  onPress={cerrarModalGasto}
                  disabled={enviandoGasto}
                  className="flex-1 items-center rounded-xl bg-gray-200 px-3 py-3 dark:bg-slate-700"
                >
                  <Text className="font-semibold text-gray-800 dark:text-white">
                    Cancelar
                  </Text>
                </Pressable>

                <Pressable
                  onPress={gestionarGasto}
                  disabled={enviandoGasto}
                  className={`flex-1 flex-row items-center justify-center rounded-xl px-3 py-3 ${
                    enviandoGasto ? 'bg-red-400' : 'bg-red-600'
                  }`}
                >
                  {enviandoGasto ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="font-semibold text-white">
                      Registrar gasto
                    </Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal de transferencia */}
      <Modal
        visible={modalTransferenciaVisible}
        transparent
        animationType="fade"
        onRequestClose={cerrarModalTransferencia}
      >
        <View className="flex-1 justify-center bg-black/50 px-5 py-8">
          <View className="max-h-full rounded-2xl bg-white p-5 dark:bg-slate-800">
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Transferir dinero
              </Text>

              <Text className="mt-2 text-sm text-gray-500 dark:text-gray-300">
                Elige el sobre al que quieres transferir dinero desde{' '}
                {sobre.nombre}.
              </Text>

              {/* Saldo de origen */}
              <View className="mt-5 rounded-xl bg-blue-50 p-4 dark:bg-blue-900/30">
                <Text className="text-sm text-blue-800 dark:text-blue-200">
                  Saldo disponible en {sobre.nombre}
                </Text>

                <Text className="mt-1 text-xl font-bold text-blue-900 dark:text-blue-100">
                  {formatearImporte(saldoDisponibleSobre)}
                </Text>
              </View>

              {/* Selección del destino */}
              <Text className="mb-2 mt-5 font-semibold text-gray-800 dark:text-gray-200">
                Sobre de destino
              </Text>

              {sobresDestinoTransferencia.length === 0 ? (
                <Text className="rounded-xl bg-gray-100 p-4 text-sm text-gray-600 dark:bg-slate-700 dark:text-gray-300">
                  No hay otros sobres activos a los que transferir dinero.
                </Text>
              ) : (
                <View className="gap-2">
                  {sobresDestinoTransferencia.map((sobreDestino) => {
                    const seleccionado =
                      String(destinoTransferencia) === String(sobreDestino.id)

                    return (
                      <Pressable
                        key={sobreDestino.id}
                        onPress={() =>
                          setDestinoTransferencia(String(sobreDestino.id))
                        }
                        disabled={enviandoTransferencia}
                        className={`flex-row items-center justify-between rounded-xl border p-4 ${
                          seleccionado
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                            : 'border-gray-200 bg-gray-50 dark:border-slate-600 dark:bg-slate-700'
                        }`}
                      >
                        <View className="flex-1">
                          <Text className="font-semibold text-gray-900 dark:text-white">
                            {sobreDestino.nombre}
                          </Text>

                          <Text className="mt-1 text-sm text-gray-500 dark:text-gray-300">
                            Saldo: {formatearImporte(sobreDestino.saldo)}
                          </Text>
                        </View>

                        <Ionicons
                          name={
                            seleccionado
                              ? 'radio-button-on'
                              : 'radio-button-off'
                          }
                          size={22}
                          color={
                            seleccionado
                              ? '#2563EB'
                              : colorScheme === 'dark'
                                ? '#9CA3AF'
                                : '#6B7280'
                          }
                        />
                      </Pressable>
                    )
                  })}
                </View>
              )}

              {/* Importe */}
              <Text className="mb-2 mt-5 font-semibold text-gray-800 dark:text-gray-200">
                Importe (€)
              </Text>

              <TextInput
                value={importeTransferencia}
                onChangeText={setImporteTransferencia}
                placeholder="Ej. 25,00"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                editable={!enviandoTransferencia}
                className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              />

              {/* Concepto */}
              <Text className="mb-2 mt-4 font-semibold text-gray-800 dark:text-gray-200">
                Concepto (opcional)
              </Text>

              <TextInput
                value={conceptoTransferencia}
                onChangeText={setConceptoTransferencia}
                placeholder="Ej. Reorganización del presupuesto"
                placeholderTextColor="#9CA3AF"
                maxLength={200}
                editable={!enviandoTransferencia}
                className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              />

              {/* Resumen */}
              {importeTransferenciaNumerico !== null &&
                importeTransferenciaNumerico > 0 && (
                  <View className="mt-5 rounded-xl bg-gray-100 p-4 dark:bg-slate-700">
                    <Text className="mb-3 font-semibold text-gray-900 dark:text-white">
                      Resumen de la transferencia
                    </Text>

                    <View className="flex-row justify-between">
                      <Text className="text-sm text-gray-600 dark:text-gray-300">
                        Saldo después de transferir
                      </Text>

                      <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                        {formatearImporte(
                          saldoDisponibleSobre - importeTransferenciaNumerico,
                        )}
                      </Text>
                    </View>

                    {sobreDestinoSeleccionado && (
                      <View className="mt-2 flex-row justify-between">
                        <Text className="flex-1 text-sm text-gray-600 dark:text-gray-300">
                          Saldo final de {sobreDestinoSeleccionado.nombre}
                        </Text>

                        <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                          {formatearImporte(
                            Number(sobreDestinoSeleccionado.saldo ?? 0) +
                              importeTransferenciaNumerico,
                          )}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

              {/* Error */}
              {!!errorTransferencia && (
                <Text className="mt-4 text-sm text-red-600 dark:text-red-400">
                  {errorTransferencia}
                </Text>
              )}

              {/* Botones */}
              <View className="mt-6 flex-row gap-3">
                <Pressable
                  onPress={cerrarModalTransferencia}
                  disabled={enviandoTransferencia}
                  className="flex-1 items-center rounded-xl bg-gray-200 px-3 py-3 dark:bg-slate-700"
                >
                  <Text className="font-semibold text-gray-800 dark:text-white">
                    Cancelar
                  </Text>
                </Pressable>

                <Pressable
                  onPress={gestionarTransferencia}
                  disabled={
                    enviandoTransferencia ||
                    sobresDestinoTransferencia.length === 0
                  }
                  className={`flex-1 flex-row items-center justify-center rounded-xl px-3 py-3 ${
                    enviandoTransferencia ||
                    sobresDestinoTransferencia.length === 0
                      ? 'bg-blue-400'
                      : 'bg-blue-600'
                  }`}
                >
                  {enviandoTransferencia ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="font-semibold text-white">Transferir</Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const obtenerFechaLocalDesdeDate = (fecha) => {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')

  return `${anio}-${mes}-${dia}`
}

export default DetalleSobre
