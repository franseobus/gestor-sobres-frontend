import { authenticatedApiRequest } from './api.js'

/**
 * Crea un nuevo sobre para el usuario autenticado.
 *
 * @param {Object} sobre Datos del nuevo sobre.
 */
export function crearSobre(sobre) {
  return authenticatedApiRequest('/api/sobres', {
    method: 'POST',
    body: JSON.stringify(sobre),
  })
}

/**
 * Actualiza los datos de un sobre existente.
 *
 * @param {number} sobreId Identificador del sobre.
 * @param {Object} sobre Datos actualizados del sobre.
 */
export function actualizarSobre(sobreId, sobre) {
  return authenticatedApiRequest(`/api/sobres/${sobreId}`, {
    method: 'PUT',
    body: JSON.stringify(sobre),
  })
}

/**
 * Desactiva definitivamente un sobre.
 *
 * @param {number} sobreId Identificador del sobre.
 */
export function desactivarSobre(sobreId) {
  return authenticatedApiRequest(`/api/sobres/${sobreId}`, {
    method: 'DELETE',
  })
}
