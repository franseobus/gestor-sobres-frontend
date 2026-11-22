import { apiRequest } from './api'

/**
 * Registra un nuevo usuario.
 *
 * @param {{ nombre: string, email: string, contrasena: string }} datos
 * @returns {Promise<object>} Datos públicos del usuario registrado.
 */
export function registrarUsuario(datos) {
  return apiRequest('/api/usuarios/registro', {
    method: 'POST',
    body: JSON.stringify({
      nombre: datos.nombre.trim(),
      email: datos.email.trim(),
      contrasena: datos.contrasena,
    }),
  })
}

/**
 * Inicia sesión con email y contraseña.
 *
 * @param {string} email
 * @param {string} contrasena
 * @returns {Promise<{ token: string, tipo: string }>} JWT y tipo de token.
 */
export function iniciarSesion(email, contrasena) {
  return apiRequest('/api/usuarios/login', {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim(),
      contrasena,
    }),
  })
}
