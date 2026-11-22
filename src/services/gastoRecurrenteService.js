import { authenticatedApiRequest } from './api.js'

// Consulta todos los gastos recurrentes del usuario autenticado.
export function consultarGastosRecurrentes() {
  return authenticatedApiRequest('/api/gastos-recurrentes')
}

// Consulta los gastos recurrentes asociados a un sobre.
export function consultarGastosRecurrentesPorSobre(sobreId) {
  return authenticatedApiRequest(`/api/gastos-recurrentes/sobre/${sobreId}`)
}

// Consulta un gasto recurrente concreto.
export function consultarGastoRecurrente(gastoId) {
  return authenticatedApiRequest(`/api/gastos-recurrentes/${gastoId}`)
}

// Crea un nuevo gasto recurrente.
export function crearGastoRecurrente(gasto) {
  return authenticatedApiRequest('/api/gastos-recurrentes', {
    method: 'POST',
    body: JSON.stringify(gasto),
  })
}

// Actualiza un gasto recurrente existente.
export function actualizarGastoRecurrente(gastoId, gasto) {
  return authenticatedApiRequest(`/api/gastos-recurrentes/${gastoId}`, {
    method: 'PUT',
    body: JSON.stringify(gasto),
  })
}

// Desactiva un gasto recurrente.
export function desactivarGastoRecurrente(gastoId) {
  return authenticatedApiRequest(
    `/api/gastos-recurrentes/${gastoId}/desactivar`,
    {
      method: 'PATCH',
    },
  )
}

// Consulta el historial de ejecuciones de un gasto recurrente.
export function consultarHistorialGastoRecurrente(gastoId) {
  return authenticatedApiRequest(`/api/gastos-recurrentes/${gastoId}/historial`)
}
