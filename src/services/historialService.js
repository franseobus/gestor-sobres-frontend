import { authenticatedApiRequest } from './api.js'

export function consultarHistorialSobre(sobreId, page = 0) {
  return authenticatedApiRequest(
    `/api/presupuesto/sobres/${sobreId}/movimientos?page=${page}`,
  )
}
