import { authenticatedApiRequest } from './api.js'

// Consulta todas las notificaciones del usuario autenticado.
export function consultarNotificaciones() {
  return authenticatedApiRequest('/api/notificaciones')
}

// Consulta el número de notificaciones no leídas.
export function contarNotificacionesNoLeidas() {
  return authenticatedApiRequest('/api/notificaciones/no-leidas/count')
}

// Marca una notificación concreta como leída.
export function marcarNotificacionComoLeida(notificacionId) {
  return authenticatedApiRequest(`/api/notificaciones/${notificacionId}/leer`, {
    method: 'PATCH',
  })
}
