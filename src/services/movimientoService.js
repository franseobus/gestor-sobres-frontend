import { authenticatedApiRequest } from './api.js'

/**
 * Consulta el saldo total del usuario autenticado.
 *
 * @returns {Promise<number>} Saldo total.
 */
export function consultarSaldoTotal() {
  return authenticatedApiRequest('/api/movimientos/saldos/total')
}

/**
 * Registra un movimiento económico.
 *
 * @param {Object} movimiento Datos del movimiento.
 * @returns {Promise<Object>} Movimiento registrado.
 */
export function registrarMovimiento(movimiento) {
  return authenticatedApiRequest('/api/movimientos', {
    method: 'POST',
    body: JSON.stringify(movimiento),
  })
}
