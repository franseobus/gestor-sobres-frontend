import { authenticatedApiRequest } from './api.js'

// Consulta todos los ingresos recurrentes del usuario autenticado.
export function consultarIngresosRecurrentes() {
  return authenticatedApiRequest('/api/ingresos-recurrentes')
}

// Consulta un ingreso recurrente concreto.
export function consultarIngresoRecurrente(ingresoId) {
  return authenticatedApiRequest(`/api/ingresos-recurrentes/${ingresoId}`)
}

// Crea un nuevo ingreso recurrente.
export function crearIngresoRecurrente(ingreso) {
  return authenticatedApiRequest('/api/ingresos-recurrentes', {
    method: 'POST',
    body: JSON.stringify(ingreso),
  })
}

// Actualiza un ingreso recurrente existente.
// Debe incluir reduccionesPresupuesto, aunque sea una lista vacía.
export function actualizarIngresoRecurrente(ingresoId, ingreso) {
  return authenticatedApiRequest(`/api/ingresos-recurrentes/${ingresoId}`, {
    method: 'PUT',
    body: JSON.stringify(ingreso),
  })
}

// Desactiva un ingreso recurrente.
// Debe incluir reduccionesPresupuesto, aunque sea una lista vacía.
export function desactivarIngresoRecurrente(ingresoId, request) {
  return authenticatedApiRequest(
    `/api/ingresos-recurrentes/${ingresoId}/desactivar`,
    {
      method: 'PATCH',
      body: JSON.stringify(request),
    },
  )
}
