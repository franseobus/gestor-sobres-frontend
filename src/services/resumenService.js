import { authenticatedApiRequest } from './api.js'

/**
 * Consulta el resumen financiero del usuario autenticado.
 *
 * @returns {Promise<{
 *   saldoTotal: number,
 *   saldoSinAsignar: number,
 *   sobres: Array<{
 *     id: number,
 *     nombre: string,
 *     descripcion: string,
 *     icono: string,
 *     color: string,
 *     presupuestoMensual: number,
 *     gastadoMes: number,
 *     saldo: number
 *   }>
 * }>}
 */
export function consultarResumen() {
  return authenticatedApiRequest('/api/presupuesto/resumen')
}
