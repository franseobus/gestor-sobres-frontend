import { Text, View } from 'react-native'
import Svg, { Circle, G } from 'react-native-svg'

const colors = {
  indigo: '#4f46e5',
  emerald: '#059669',
  violet: '#7c3aed',
  amber: '#d97706',
  slate: '#64748b',
}

export default function ResumenMensual({
  monthlyIncome = 0,
  unassignedMoney = 0,
  sobres = [],
}) {
  const formatMoney = (value) =>
    Number(value ?? 0).toLocaleString('es-ES', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

  // Presupuesto mensual planificado de los sobres activos.
  const assigned = sobres.reduce(
    (total, sobre) => total + Number(sobre.presupuestoMensual ?? 0),
    0,
  )

  /*
   * Datos para el rosco.
   */
  const segments = []

  if (unassignedMoney > 0) {
    segments.push({
      id: 'unassigned',
      name: 'No asignado',
      amount: unassignedMoney,
      color: colors.slate,
    })
  }

  sobres.forEach((sobre) => {
    const budget = Number(sobre.presupuestoMensual ?? 0)

    if (budget > 0) {
      segments.push({
        id: sobre.id,
        name: sobre.nombre,
        amount: budget,
        color: colors[sobre.color] ?? colors.indigo,
      })
    }
  })

  /*
   * Geometría del rosco.
   */
  const size = 190
  const strokeWidth = 28
  const radius = 65
  const circumference = 2 * Math.PI * radius

  let offset = 0

  return (
    <View className="rounded-2xl bg-white p-4 dark:bg-slate-800">
      {/* Ingresos recurrentes */}
      <View>
        <Text className="text-xs font-medium uppercase text-slate-500 dark:text-slate-400">
          Ingresos recurrentes mensuales
        </Text>

        <Text className="mt-1 text-3xl font-bold text-slate-900 dark:text-slate-50">
          {formatMoney(monthlyIncome)} €
        </Text>

        <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Suma de los ingresos recurrentes activos
        </Text>
      </View>

      {/* Dinero sin asignar */}
      <View className="mt-5 rounded-xl bg-slate-100 p-3 dark:bg-slate-700">
        <Text className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Dinero no asignado
        </Text>

        <Text className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-50">
          {formatMoney(unassignedMoney)} €
        </Text>
      </View>

      {/* Separador */}
      <View className="my-5 h-px bg-slate-200 dark:bg-slate-700" />

      {/* Título */}
      <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
        Distribución del presupuesto mensual
      </Text>

      {/* Rosco */}
      <View className="mt-4 items-center">
        <View className="relative">
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#e2e8f0"
              strokeWidth={strokeWidth}
              fill="none"
            />

            <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
              {segments.map((segment) => {
                const percentage =
                  monthlyIncome > 0 ? segment.amount / monthlyIncome : 0

                const segmentLength = circumference * percentage
                const currentOffset = offset

                offset += segmentLength

                return (
                  <Circle
                    key={segment.id}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={segment.color}
                    strokeWidth={strokeWidth}
                    fill="none"
                    strokeDasharray={`${segmentLength} ${circumference}`}
                    strokeDashoffset={-currentOffset}
                    strokeLinecap="butt"
                  />
                )
              })}
            </G>
          </Svg>

          {/* Centro */}
          <View className="absolute inset-0 items-center justify-center">
            <Text className="text-xs text-slate-500 dark:text-slate-400">
              Presupuestado
            </Text>

            <Text className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-50">
              {formatMoney(assigned)} €
            </Text>
          </View>
        </View>
      </View>

      {/* Leyenda */}
      <View className="mt-5 gap-3">
        {segments.map((segment) => {
          const percentage =
            monthlyIncome > 0 ? (segment.amount / monthlyIncome) * 100 : 0

          return (
            <View
              key={segment.id}
              className="flex-row items-center justify-between"
            >
              <View className="flex-1 flex-row items-center">
                <View
                  className="mr-2 h-3 w-3 rounded-full"
                  style={{
                    backgroundColor: segment.color,
                  }}
                />

                <Text
                  className="flex-1 text-sm text-slate-600 dark:text-slate-300"
                  numberOfLines={1}
                >
                  {segment.name}
                </Text>
              </View>

              <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {formatMoney(segment.amount)} €
              </Text>

              <Text className="ml-3 w-12 text-right text-xs text-slate-500 dark:text-slate-400">
                {percentage.toFixed(0)}%
              </Text>
            </View>
          )
        })}
      </View>
    </View>
  )
}
