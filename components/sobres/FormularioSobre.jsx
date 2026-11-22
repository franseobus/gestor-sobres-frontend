import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  useColorScheme,
} from 'react-native'

import SelectorIconoSobre from './SelectorIconoSobre.jsx'
import SelectorColorSobre from './SelectorColorSobre.jsx'

import { crearSobre, actualizarSobre } from '../../src/services/sobreService.js'
import { useSaldo } from '../../hooks/useSaldo.js'

const IMPORTE_MAXIMO = 9999999999.99
const NOMBRE_MAXIMO = 100
const DESCRIPCION_MAXIMA = 255

const PRIORIDADES = [
  { valor: 1, nombre: 'Alta', descripcion: 'Se procesa primero' },
  { valor: 2, nombre: 'Media', descripcion: 'Prioridad normal' },
  { valor: 3, nombre: 'Baja', descripcion: 'Se procesa después' },
]

const ERRORES_INICIALES = {
  nombre: '',
  descripcion: '',
  presupuestoMensual: '',
  general: '',
}

const FormularioSobre = ({ sobre, onCreado, onGuardado, onCancelar }) => {
  const colorScheme = useColorScheme()
  const { actualizarResumen } = useSaldo()

  const esEdicion = Boolean(sobre?.id)

  const [nombre, setNombre] = useState(sobre?.nombre ?? '')
  const [descripcion, setDescripcion] = useState(sobre?.descripcion ?? '')

  const [presupuestoMensual, setPresupuestoMensual] = useState(
    sobre?.presupuestoMensual != null ? String(sobre.presupuestoMensual) : '',
  )

  const [icono, setIcono] = useState(sobre?.icono ?? 'hogar')
  const [color, setColor] = useState(sobre?.color ?? 'indigo')
  const [prioridad, setPrioridad] = useState(sobre?.prioridad ?? 2)

  const [loading, setLoading] = useState(false)
  const [errores, setErrores] = useState(ERRORES_INICIALES)

  const limpiarErrores = () => {
    setErrores({ ...ERRORES_INICIALES })
  }

  const actualizarError = (campo, mensaje) => {
    setErrores((prev) => ({
      ...prev,
      [campo]: mensaje,
    }))
  }

  const limpiarErrorCampo = (campo) => {
    setErrores((prev) => ({
      ...prev,
      [campo]: '',
      general: '',
    }))
  }

  const validarImporte = (valor, nombreCampo) => {
    const valorLimpio = valor.trim()

    if (valorLimpio === '') {
      return { valido: true, importe: 0, error: '' }
    }

    if (!/^-?\d+([.,]\d{1,2})?$/.test(valorLimpio)) {
      return {
        valido: false,
        importe: 0,
        error: `${nombreCampo}: introduce un número válido con un máximo de dos decimales.`,
      }
    }

    const importe = Number(valorLimpio.replace(',', '.'))

    if (!Number.isFinite(importe)) {
      return {
        valido: false,
        importe: 0,
        error: `${nombreCampo}: introduce un importe válido.`,
      }
    }

    if (importe < 0) {
      return {
        valido: false,
        importe: 0,
        error: `${nombreCampo}: el importe no puede ser negativo.`,
      }
    }

    if (importe > IMPORTE_MAXIMO) {
      return {
        valido: false,
        importe: 0,
        error: `${nombreCampo}: el importe máximo permitido es 9.999.999.999,99 €.`,
      }
    }

    return { valido: true, importe, error: '' }
  }

  const validarFormulario = () => {
    const nuevosErrores = { ...ERRORES_INICIALES }

    if (!nombre.trim()) {
      nuevosErrores.nombre = 'El nombre del sobre es obligatorio.'
    } else if (nombre.trim().length > NOMBRE_MAXIMO) {
      nuevosErrores.nombre = `El nombre no puede superar los ${NOMBRE_MAXIMO} caracteres.`
    }

    if (descripcion.length > DESCRIPCION_MAXIMA) {
      nuevosErrores.descripcion = `La descripción no puede superar los ${DESCRIPCION_MAXIMA} caracteres.`
    }

    if (![1, 2, 3].includes(prioridad)) {
      nuevosErrores.general = 'Selecciona una prioridad válida.'
    }

    const resultadoPresupuesto = validarImporte(
      presupuestoMensual,
      'El presupuesto mensual',
    )

    if (!resultadoPresupuesto.valido) {
      nuevosErrores.presupuestoMensual = resultadoPresupuesto.error
    }

    setErrores(nuevosErrores)

    const formularioValido = Object.values(nuevosErrores).every(
      (mensaje) => mensaje === '',
    )

    if (!formularioValido) {
      return null
    }

    return {
      presupuesto: resultadoPresupuesto.importe,
    }
  }

  const handleGuardar = async () => {
    if (loading) return

    limpiarErrores()

    const importes = validarFormulario()

    if (!importes) {
      return
    }

    try {
      setLoading(true)

      if (esEdicion) {
        await actualizarSobre(sobre.id, {
          nombre: nombre.trim(),
          descripcion: descripcion.trim(),
          icono,
          color,
          presupuestoMensual: importes.presupuesto,
          prioridad,
        })
      } else {
        await crearSobre({
          nombre: nombre.trim(),
          descripcion: descripcion.trim(),
          icono,
          color,
          presupuestoMensual: importes.presupuesto,
          prioridad,
        })
      }

      await actualizarResumen()

      if (esEdicion) {
        onGuardado?.()
      } else {
        onCreado?.()
      }
    } catch (err) {
      const mensaje =
        err.message ||
        (esEdicion
          ? 'No se pudo actualizar el sobre.'
          : 'No se pudo crear el sobre.')

      actualizarError('general', mensaje)
    } finally {
      setLoading(false)
    }
  }

  const claseError = 'mt-1 text-xs text-red-600 dark:text-red-400'

  return (
    <View className="gap-5 rounded-2xl bg-white p-4 dark:bg-slate-700">
      <Text className="text-xl font-bold text-gray-900 dark:text-white">
        {esEdicion ? 'Editar sobre' : 'Crear sobre'}
      </Text>

      {/* Nombre */}
      <View>
        <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Nombre
        </Text>

        <TextInput
          value={nombre}
          onChangeText={(valor) => {
            setNombre(valor)
            limpiarErrorCampo('nombre')
          }}
          placeholder="Ej. Alimentación"
          placeholderTextColor={colorScheme === 'dark' ? '#94A3B8' : '#6B7280'}
          maxLength={NOMBRE_MAXIMO}
          className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
        />

        {errores.nombre !== '' && (
          <Text className={claseError}>{errores.nombre}</Text>
        )}
      </View>

      {/* Descripción */}
      <View>
        <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Descripción
        </Text>

        <TextInput
          value={descripcion}
          onChangeText={(valor) => {
            setDescripcion(valor)
            limpiarErrorCampo('descripcion')
          }}
          placeholder="Describe para qué utilizarás este sobre"
          placeholderTextColor={colorScheme === 'dark' ? '#94A3B8' : '#6B7280'}
          multiline
          maxLength={DESCRIPCION_MAXIMA}
          className="min-h-20 rounded-xl border border-gray-200 bg-gray-50 p-3 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          textAlignVertical="top"
        />

        {errores.descripcion !== '' && (
          <Text className={claseError}>{errores.descripcion}</Text>
        )}
      </View>

      {/* Presupuesto mensual */}
      <View>
        <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Presupuesto mensual (€)
        </Text>

        <TextInput
          value={presupuestoMensual}
          onChangeText={(valor) => {
            setPresupuestoMensual(valor)
            limpiarErrorCampo('presupuestoMensual')
          }}
          placeholder="0,00"
          placeholderTextColor={colorScheme === 'dark' ? '#94A3B8' : '#6B7280'}
          keyboardType="decimal-pad"
          className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
        />

        {errores.presupuestoMensual !== '' && (
          <Text className={claseError}>{errores.presupuestoMensual}</Text>
        )}

        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Presupuesto que se asignará automáticamente cada mes, según el saldo
          disponible. Puedes dejarlo vacío si no quieres establecer uno.
        </Text>
      </View>

      {/* Prioridad */}
      <View>
        <Text className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
          Prioridad del sobre
        </Text>

        <View className="flex-row gap-2">
          {PRIORIDADES.map((item) => {
            const seleccionado = prioridad === item.valor

            return (
              <Pressable
                key={item.valor}
                onPress={() => {
                  setPrioridad(item.valor)
                  limpiarErrorCampo('general')
                }}
                disabled={loading}
                className={`flex-1 items-center rounded-xl border p-3 ${
                  seleccionado
                    ? 'border-indigo-500 bg-indigo-100 dark:bg-indigo-900'
                    : 'border-gray-200 bg-gray-50 dark:border-slate-600 dark:bg-slate-800'
                }`}
              >
                <Text
                  className={`font-semibold ${
                    seleccionado
                      ? 'text-indigo-700 dark:text-indigo-200'
                      : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {item.nombre}
                </Text>

                <Text
                  className={`mt-1 text-center text-xs ${
                    seleccionado
                      ? 'text-indigo-600 dark:text-indigo-300'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {item.descripcion}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      {/* Selector de icono */}
      <SelectorIconoSobre value={icono} onChange={setIcono} />

      {/* Selector de color */}
      <SelectorColorSobre value={color} onChange={setColor} />

      {/* Errores generales */}
      {errores.general !== '' && (
        <View className="rounded-xl bg-red-50 p-3 dark:bg-red-950">
          <Text className="text-sm text-red-700 dark:text-red-300">
            {errores.general}
          </Text>
        </View>
      )}

      {/* Botones */}
      <View className="flex-row gap-3">
        {onCancelar && (
          <Pressable
            onPress={onCancelar}
            disabled={loading}
            className="flex-1 rounded-xl border border-gray-300 p-3 dark:border-slate-500"
          >
            <Text className="text-center font-semibold text-gray-700 dark:text-gray-200">
              Cancelar
            </Text>
          </Pressable>
        )}

        <Pressable
          onPress={handleGuardar}
          disabled={loading}
          className="flex-1 items-center justify-center rounded-xl bg-indigo-600 p-3"
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="font-semibold text-white">
              {esEdicion ? 'Guardar cambios' : 'Crear sobre'}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  )
}

export default FormularioSobre
