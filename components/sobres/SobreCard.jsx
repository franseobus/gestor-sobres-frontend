import { View, Text, Pressable } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'

const ICONOS = {
  hogar: 'home-outline',
  coche: 'car-outline',
  compras: 'cart-outline',
  ahorro: 'wallet-outline',
  alimentacion: 'restaurant-outline',
  transporte: 'bus-outline',
  salud: 'heart-outline',
  ocio: 'game-controller-outline',
  viajes: 'airplane-outline',
  mascotas: 'paw-outline',
  educacion: 'book-outline',
  ropa: 'shirt-outline',
  regalos: 'gift-outline',
  facturas: 'receipt-outline',
  otros: 'ellipsis-horizontal-circle-outline',
}

const COLORES = {
  indigo: {
    fondo: 'bg-indigo-100 dark:bg-indigo-900',
    icono: '#4f46e5',
  },
  emerald: {
    fondo: 'bg-emerald-100 dark:bg-emerald-900',
    icono: '#059669',
  },
  violet: {
    fondo: 'bg-violet-100 dark:bg-violet-900',
    icono: '#7c3aed',
  },
  amber: {
    fondo: 'bg-amber-100 dark:bg-amber-900',
    icono: '#d97706',
  },
  sky: {
    fondo: 'bg-sky-100 dark:bg-sky-900',
    icono: '#0284c7',
  },
  rose: {
    fondo: 'bg-rose-100 dark:bg-rose-900',
    icono: '#e11d48',
  },
  orange: {
    fondo: 'bg-orange-100 dark:bg-orange-900',
    icono: '#ea580c',
  },
  teal: {
    fondo: 'bg-teal-100 dark:bg-teal-900',
    icono: '#0d9488',
  },
}

const numeroSeguro = (valor) => {
  const numero = Number(valor ?? 0)
  return Number.isFinite(numero) ? numero : 0
}

const formatearImporte = (importe) =>
  numeroSeguro(importe).toLocaleString('es-ES', {
    style: 'currency',
    currency: 'EUR',
  })

const formatearPorcentaje = (porcentaje) =>
  `${numeroSeguro(porcentaje).toLocaleString('es-ES', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} %`

const SobreCard = ({ sobre, onPress }) => {
  const nombreIcono =
    ICONOS[sobre.icono] ?? 'ellipsis-horizontal-circle-outline'

  const colores = COLORES[sobre.color] ?? COLORES.indigo

  const presupuestoMensual = numeroSeguro(sobre.presupuestoMensual)
  const gastadoMes = numeroSeguro(sobre.gastadoMes)
  const saldoTotal = numeroSeguro(sobre.saldo)
  const consumidoMes = numeroSeguro(sobre.consumidoMes)
  const totalPeriodo = numeroSeguro(sobre.totalReferenciaBarra)

  const tienePresupuesto = presupuestoMensual > 0

  const porcentajePresupuesto = tienePresupuesto
    ? (gastadoMes / presupuestoMensual) * 100
    : null

  const porcentajeTotal =
    totalPeriodo > 0 ? (consumidoMes / totalPeriodo) * 100 : 0

  const importeVerde = tienePresupuesto
    ? Math.min(consumidoMes, presupuestoMensual)
    : consumidoMes

  const importeNaranja = tienePresupuesto
    ? Math.max(consumidoMes - presupuestoMensual, 0)
    : 0

  const porcentajeVerde =
    totalPeriodo > 0
      ? Math.min(Math.max((importeVerde / totalPeriodo) * 100, 0), 100)
      : 0

  const porcentajeNaranja =
    totalPeriodo > 0
      ? Math.min(
          Math.max((importeNaranja / totalPeriodo) * 100, 0),
          100 - porcentajeVerde,
        )
      : 0

  const porcentajeBarra = Math.min(Math.max(porcentajeTotal, 0), 100)

  return (
    <Pressable
      onPress={() => onPress?.(sobre)}
      className="w-full min-w-0 rounded-2xl bg-white p-4 dark:bg-slate-700"
    >
      {/* Cabecera */}
      <View className="min-w-0 flex-row items-center">
        <View
          className={`h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colores.fondo}`}
        >
          <Ionicons name={nombreIcono} size={23} color={colores.icono} />
        </View>

        <View className="ml-3 min-w-0 flex-1">
          <Text
            numberOfLines={2}
            className="text-base font-semibold text-gray-900 dark:text-white"
          >
            {sobre.nombre}
          </Text>

          {!!sobre.descripcion && (
            <Text
              numberOfLines={2}
              className="mt-0.5 text-xs text-gray-500 dark:text-gray-300"
            >
              {sobre.descripcion}
            </Text>
          )}
        </View>

        <Ionicons name="ellipsis-horizontal" size={20} color="#9ca3af" />
      </View>

      {/* Presupuesto mensual y saldo total */}
      <View className="mt-5 flex-row gap-3">
        <View className="min-w-0 flex-1">
          <Text className="text-xs text-gray-500 dark:text-gray-300">
            Presupuesto mensual
          </Text>

          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            minimumFontScale={0.7}
            className="mt-1 text-lg font-semibold text-gray-900 dark:text-white"
          >
            {formatearImporte(presupuestoMensual)}
          </Text>
        </View>

        <View className="min-w-0 flex-1 items-end">
          <Text className="text-right text-xs text-gray-500 dark:text-gray-300">
            Saldo total
          </Text>

          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            minimumFontScale={0.7}
            className="mt-1 text-lg font-bold text-gray-900 dark:text-white"
          >
            {formatearImporte(saldoTotal)}
          </Text>
        </View>
      </View>

      {/* Gastado y barra de progreso */}
      <View className="mt-5 min-w-0">
        <View className="flex-row flex-wrap items-end justify-between gap-2">
          <View className="min-w-0 flex-1">
            <Text className="text-xs text-gray-500 dark:text-gray-300">
              Gastado este mes
            </Text>

            <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {formatearImporte(gastadoMes)}
            </Text>
          </View>

          {tienePresupuesto && (
            <Text
              className={`text-xs font-semibold ${
                gastadoMes > presupuestoMensual
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {gastadoMes > presupuestoMensual
                ? 'Presupuesto superado'
                : 'Dentro del presupuesto'}
            </Text>
          )}
        </View>

        {/* Barra segmentada */}
        <View className="mt-3 h-3 w-full flex-row overflow-hidden rounded-full bg-gray-200 dark:bg-slate-600">
          <View
            className="h-full bg-emerald-500"
            style={{ width: `${porcentajeVerde}%` }}
          />

          <View
            className="h-full bg-amber-500"
            style={{ width: `${porcentajeNaranja}%` }}
          />
        </View>

        {/* Porcentaje total consumido */}
        <View className="mt-2 flex-row gap-2">
          <Text className="min-w-0 flex-1 text-xs text-gray-500 dark:text-gray-300">
            {formatearPorcentaje(porcentajeBarra)} del total consumido
          </Text>

          <Text className="min-w-0 flex-1 text-right text-xs font-medium text-gray-500 dark:text-gray-300">
            {formatearImporte(saldoTotal)} restantes
          </Text>
        </View>

        {/* Indicadores de consumo */}
        <View className="mt-3 flex-row gap-3">
          <View className="min-w-0 flex-1">
            <Text className="text-xs text-gray-500 dark:text-gray-300">
              Presupuesto mensual
            </Text>

            <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {porcentajePresupuesto !== null
                ? formatearPorcentaje(porcentajePresupuesto)
                : '—'}
            </Text>
          </View>

          <View className="min-w-0 flex-1 items-end">
            <Text className="text-right text-xs text-gray-500 dark:text-gray-300">
              Total consumido
            </Text>

            <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
              {formatearPorcentaje(porcentajeTotal)}
            </Text>
          </View>
        </View>

        {!tienePresupuesto && (
          <Text className="mt-2 text-xs text-gray-400 dark:text-gray-300">
            Sin presupuesto mensual configurado
          </Text>
        )}
      </View>
    </Pressable>
  )
}

export default SobreCard
