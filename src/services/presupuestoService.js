import { authenticatedApiRequest } from './api.js'

/**
 * Asigna dinero a un sobre.
 */
export function asignarPresupuesto(sobreId, importe, concepto = '') {
  return authenticatedApiRequest('/api/presupuestos/asignaciones', {
    method: 'POST',
    body: JSON.stringify({
      sobreId,
      importe,
      concepto,
    }),
  })
}

/**
 * Transfiere dinero entre dos sobres.
 */
export function transferirPresupuesto(
  sobreOrigenId,
  sobreDestinoId,
  importe,
  concepto = '',
) {
  return authenticatedApiRequest('/api/presupuestos/transferencias', {
    method: 'POST',
    body: JSON.stringify({
      sobreOrigenId,
      sobreDestinoId,
      importe,
      concepto,
    }),
  })
}
