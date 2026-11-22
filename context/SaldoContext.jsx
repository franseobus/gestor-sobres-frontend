import { createContext, useCallback, useEffect, useRef, useState } from 'react'

import { useUser } from '../hooks/useUser.js'
import { consultarResumen } from '../src/services/resumenService.js'
import { consultarIngresosRecurrentes } from '../src/services/ingresoRecurrenteService.js'
import { consultarGastosRecurrentes } from '../src/services/gastoRecurrenteService.js'

export const SaldoContext = createContext(null)

export function SaldoProvider({ children }) {
  const { user } = useUser()

  const [resumen, setResumen] = useState(null)
  const [ingresosRecurrentes, setIngresosRecurrentes] = useState([])
  const [gastosRecurrentes, setGastosRecurrentes] = useState([])

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const requestId = useRef(0)

  // Consulta toda la información financiera del usuario.
  const actualizarResumen = useCallback(async () => {
    if (!user) return

    const currentRequest = ++requestId.current

    try {
      setLoading(true)
      setError('')

      const [datosResumen, datosIngresos, datosGastos] = await Promise.all([
        consultarResumen(),
        consultarIngresosRecurrentes(),
        consultarGastosRecurrentes(),
      ])

      if (currentRequest === requestId.current) {
        setResumen(datosResumen)
        setIngresosRecurrentes(datosIngresos)
        setGastosRecurrentes(datosGastos)
      }
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(err.message || 'No se pudo cargar la información financiera')
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }, [user])

  // Carga inicial cuando existe una sesión.
  useEffect(() => {
    if (!user) return

    const requestIdRef = requestId

    const request = async () => {
      await actualizarResumen()
    }

    request()

    return () => {
      requestIdRef.current++
    }
  }, [user, actualizarResumen])

  // Suma de los ingresos recurrentes activos.
  const ingresosMensuales = user
    ? ingresosRecurrentes
        .filter((ingreso) => ingreso.activo === true)
        .reduce((total, ingreso) => total + Number(ingreso.importe), 0)
    : 0

  // Suma de los gastos recurrentes activos.
  const gastosMensuales = user
    ? gastosRecurrentes
        .filter((gasto) => gasto.activo === true)
        .reduce((total, gasto) => total + Number(gasto.importe), 0)
    : 0

  return (
    <SaldoContext.Provider
      value={{
        saldoTotal: user ? (resumen?.saldoTotal ?? null) : null,
        saldoSinAsignar: user ? (resumen?.saldoSinAsignar ?? null) : null,
        sobres: user ? (resumen?.sobres ?? []) : [],

        ingresosRecurrentes: user ? ingresosRecurrentes : [],
        gastosRecurrentes: user ? gastosRecurrentes : [],

        ingresosMensuales,
        gastosMensuales,

        loading: user ? loading : false,
        error: user ? error : '',

        actualizarResumen,
      }}
    >
      {children}
    </SaldoContext.Provider>
  )
}
