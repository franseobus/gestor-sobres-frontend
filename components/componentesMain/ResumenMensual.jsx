
import { useState } from 'react'
import {
  Text,
  View,
  Pressable,
  ActivityIndicator,
} from 'react-native'
import Svg, { Circle, G } from 'react-native-svg'

import { useSaldo } from '../../hooks/useSaldo.js'

const COLORES = {
  indigo: '#6366f1',
  emerald: '#10b981',
  violet: '#8b5cf6',
  amber: '#f59e0b',
  sky: '#0ea5e9',
  rose: '#f43f5e',
  orange: '#f97316',
  teal: '#14b8a6',
  slate: '#94a3b8',
}

const TAMANO = 220
const GROSOR = 30
const RADIO = 80
const CENTRO = TAMANO / 2
const CIRCUNFERENCIA = 2 * Math.PI * RADIO

const formatearImporte = (valor) =>
  Number(valor ?? 0).toLocaleString('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const convertirImporte = (valor) => {
  const numero = Number(valor ?? 0)

  return Number.isFinite(numero) ? numero : 0
}

export default function ResumenMensual() {
  const {
    saldoTotal,
    saldoSinAsignar,
    ingresosMensuales,
    sobres,
    loading,
    error,
  } = useSaldo()

  // Modo de visualización del gráfico.
  const [modo, setModo] = useState('presupuesto')

  const modoPresupuesto = modo === 'presupuesto'

  // Excluir los sobres desactivados.
  const sobresActivos = (sobres ?? []).filter(
    (sobre) => sobre.activo !== false,
  )

  // Magnitudes económicas.
  const ingresos = convertirImporte(ingresosMensuales)
  const saldoReal = convertirImporte(saldoTotal)
  const sinAsignar = convertirImporte(saldoSinAsignar)

  // Suma de los presupuestos mensuales activos.
  const totalPresupuestado = sobresActivos.reduce(
    (total, sobre) =>
      total + convertirImporte(sobre.presupuestoMensual),
    0,
  )

  // Parte de los ingresos recurrentes que todavía
  // no está comprometida en presupuestos mensuales.
  const sinPresupuestar = ingresos - totalPresupuestado

  // Determinar qué importe representa cada sobre.
  const segmentosSobres = sobresActivos.map((sobre) => ({
    id: `sobre-${sobre.id}`,
    nombre: sobre.nombre,
    importe: convertirImporte(
      modoPresupuesto
        ? sobre.presupuestoMensual
        : sobre.saldo,
    ),
    color: COLORES[sobre.color] ?? COLORES.indigo,
  }))

  // El último segmento representa el dinero libre.
  const segmentoLibre = {
    id: 'libre',
    nombre: modoPresupuesto
      ? 'Sin presupuestar'
      : 'Sin asignar',
    importe: modoPresupuesto
      ? sinPresupuestar
      : sinAsignar,
    color: COLORES.slate,
  }

  const segmentos = [
    ...segmentosSobres,
    segmentoLibre,
  ]

  // Base sobre la que se calculan los porcentajes.
  const totalReferencia = modoPresupuesto
    ? ingresos
    : saldoReal

  const importeCentral = modoPresupuesto
    ? totalPresupuestado
    : saldoReal

  const tituloCentral = modoPresupuesto
    ? 'Presupuestado'
    : 'Saldo total'

  const porcentajePresupuestado =
    ingresos > 0
      ? (totalPresupuestado / ingresos) * 100
      : 0

  const totalSegmentos = segmentos.reduce(
    (total, segmento) => total + segmento.importe,
    0,
  )

  // Un gráfico circular no puede representar
  // correctamente importes negativos.
  const existenImportesNegativos = segmentos.some(
    (segmento) => segmento.importe < 0,
  )

  // Tolerancia para pequeñas diferencias de redondeo.
  const distribucionCoherente =
    Math.abs(totalSegmentos - totalReferencia) < 0.01

  const puedeMostrarGrafico =
    totalReferencia > 0 &&
    !existenImportesNegativos &&
    distribucionCoherente

  // Los segmentos de importe cero no necesitan
  // ocupar espacio en el gráfico.
  const segmentosVisibles = segmentos.filter(
    (segmento) => segmento.importe > 0,
  )

  // Calcular la longitud y posición de cada segmento.
  const segmentosGrafico = segmentosVisibles.map(
    (segmento, indice) => {
      const acumuladoAnterior = segmentosVisibles
        .slice(0, indice)
        .reduce(
          (total, anterior) => total + anterior.importe,
          0,
        )

      const porcentaje =
        totalReferencia > 0
          ? segmento.importe / totalReferencia
          : 0

      const longitud = CIRCUNFERENCIA * porcentaje

      const desplazamiento =
        totalReferencia > 0
          ? -(acumuladoAnterior / totalReferencia) *
            CIRCUNFERENCIA
          : 0

      return {
        ...segmento,
        porcentaje,
        longitud,
        desplazamiento,
      }
    },
  )

  // Estado inicial de carga.
  if (loading && saldoTotal === null) {
    return (
      <View className="items-center rounded-2xl bg-white p-6 dark:bg-slate-800">
        <ActivityIndicator
          size="small"
          color={COLORES.indigo}
        />

        <Text className="mt-3 text-sm text-slate-500 dark:text-slate-400">
          Cargando distribución financiera...
        </Text>
      </View>
    )
  }

  // Error durante la consulta inicial.
  if (error && saldoTotal === null) {
    return (
      <View className="rounded-2xl bg-white p-4 dark:bg-slate-800">
        <Text className="text-sm font-semibold text-red-600 dark:text-red-400">
          No se pudo cargar la distribución financiera
        </Text>
      </View>
    )
  }

  if (saldoTotal === null) {
    return null
  }

  return (
    <View className="rounded-2xl bg-white p-4 dark:bg-slate-800">
      {/* Cabecera */}
      <Text className="text-lg font-semibold text-slate-900 dark:text-slate-50">
        Distribución financiera
      </Text>

      <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Consulta cómo se distribuye tu dinero
      </Text>

      {/* Selector del modo de visualización */}
      <View className="mt-4 flex-row rounded-xl bg-slate-100 p-1 dark:bg-slate-700">
        <Pressable
          onPress={() => setModo('presupuesto')}
          accessibilityRole="button"
          accessibilityState={{
            selected: modoPresupuesto,
          }}
          className={`flex-1 items-center justify-center rounded-lg px-2 py-3 ${
            modoPresupuesto
              ? 'bg-indigo-600 dark:bg-indigo-500'
              : ''
          }`}
        >
          <Text
            className={`text-xs font-semibold ${
              modoPresupuesto
                ? 'text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Presupuesto mensual
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setModo('saldo')}
          accessibilityRole="button"
          accessibilityState={{
            selected: !modoPresupuesto,
          }}
          className={`flex-1 items-center justify-center rounded-lg px-2 py-3 ${
            !modoPresupuesto
              ? 'bg-indigo-600 dark:bg-indigo-500'
              : ''
          }`}
        >
          <Text
            className={`text-xs font-semibold ${
              !modoPresupuesto
                ? 'text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Saldo real
          </Text>
        </Pressable>
      </View>

      {/* Descripción del modo seleccionado */}
      <Text className="mt-4 text-xs text-slate-500 dark:text-slate-400">
        {modoPresupuesto
          ? 'Distribución de tus ingresos recurrentes entre los presupuestos mensuales.'
          : 'Distribución del dinero disponible entre tus sobres y el saldo sin asignar.'}
      </Text>

      {/* Gráfico circular */}
      <View className="mt-4 items-center">
        <View className="relative">
          <Svg
            width={TAMANO}
            height={TAMANO}
            viewBox={`0 0 ${TAMANO} ${TAMANO}`}
          >
            {/* Circunferencia de fondo */}
            <Circle
              cx={CENTRO}
              cy={CENTRO}
              r={RADIO}
              stroke="#94a3b8"
              strokeOpacity={0.2}
              strokeWidth={GROSOR}
              fill="none"
            />

            {/* Segmentos de colores */}
            {puedeMostrarGrafico && (
              <G
                rotation="-90"
                originX={CENTRO}
                originY={CENTRO}
              >
                {segmentosGrafico.map((segmento) => (
                  <Circle
                    key={segmento.id}
                    cx={CENTRO}
                    cy={CENTRO}
                    r={RADIO}
                    stroke={segmento.color}
                    strokeWidth={GROSOR}
                    fill="none"
                    strokeDasharray={[
                      segmento.longitud,
                      CIRCUNFERENCIA,
                    ]}
                    strokeDashoffset={
                      segmento.desplazamiento
                    }
                    strokeLinecap="butt"
                  />
                ))}
              </G>
            )}
          </Svg>

          {/* Información central */}
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center px-12"
          >
            <Text className="text-xs text-slate-500 dark:text-slate-400">
              {tituloCentral}
            </Text>

            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
              className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-50"
            >
              {formatearImporte(importeCentral)}
            </Text>

            {modoPresupuesto && ingresos > 0 && (
              <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {porcentajePresupuestado.toFixed(0)}%
                de los ingresos
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Información cuando no puede mostrarse el rosco */}
      {!puedeMostrarGrafico && (
        <View className="mt-2 rounded-xl bg-slate-100 p-3 dark:bg-slate-700">
          <Text className="text-center text-xs text-slate-500 dark:text-slate-400">
            {existenImportesNegativos
              ? 'El gráfico no puede representar importes negativos. Consulta el desglose inferior.'
              : !distribucionCoherente
                ? 'Los importes no coinciden con el total de referencia.'
                : modoPresupuesto
                  ? 'No hay ingresos recurrentes para representar.'
                  : 'No hay saldo positivo para representar.'}
          </Text>
        </View>
      )}

      {/* Leyenda */}
      <View className="mt-5 gap-3">
        {segmentos
          .filter(
            (segmento) =>
              segmento.importe !== 0 ||
              segmento.id === 'libre',
          )
          .map((segmento) => {
            const porcentaje =
              totalReferencia > 0
                ? (segmento.importe / totalReferencia) *
                  100
                : 0

            return (
              <View
                key={segmento.id}
                className="flex-row items-center"
              >
                {/* Color */}
                <View
                  className="mr-2 h-3 w-3 rounded-full"
                  style={{
                    backgroundColor: segmento.color,
                  }}
                />

                {/* Nombre */}
                <Text
                  numberOfLines={2}
                  className="min-w-0 flex-1 text-sm text-slate-600 dark:text-slate-300"
                >
                  {segmento.nombre}
                </Text>

                {/* Importe */}
                <Text
                  className={`ml-2 text-sm font-semibold ${
                    segmento.importe < 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-slate-900 dark:text-slate-50'
                  }`}
                >
                  {formatearImporte(segmento.importe)}
                </Text>

                {/* Porcentaje */}
                <Text className="ml-2 w-12 text-right text-xs text-slate-500 dark:text-slate-400">
                  {totalReferencia > 0
                    ? `${porcentaje.toFixed(0)}%`
                    : '—'}
                </Text>
              </View>
            )
          })}
      </View>

      {/* Separador */}
      <View className="my-4 h-px bg-slate-200 dark:bg-slate-700" />

      {/* Total de referencia */}
      <View className="flex-row items-center justify-between gap-2">
        <Text className="min-w-0 flex-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
          {modoPresupuesto
            ? 'Ingresos recurrentes mensuales'
            : 'Saldo real total'}
        </Text>

        <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
          {formatearImporte(totalReferencia)}
        </Text>
      </View>
    </View>
  )
}
