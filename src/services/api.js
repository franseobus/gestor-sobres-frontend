import * as SecureStore from 'expo-secure-store'

const API_URL = process.env.EXPO_PUBLIC_API_URL
const TOKEN_KEY = 'auth_token'

if (!API_URL) {
  throw new Error('Falta configurar EXPO_PUBLIC_API_URL')
}

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    let message = `Error HTTP ${response.status}`

    try {
      const data = await response.json()

      message =
        data.detail ?? data.message ?? data.error ?? data.title ?? message
    } catch {
      // La respuesta no contenía JSON.
    }

    const error = new Error(message)
    error.status = response.status
    throw error
  }

  // Algunas operaciones devuelven una respuesta satisfactoria sin contenido.
  if (response.status === 204 || response.status === 205) {
    return null
  }

  const responseText = await response.text()

  if (!responseText.trim()) {
    return null
  }

  return JSON.parse(responseText)
}

/**
 * Realiza una petición HTTP utilizando el JWT guardado.
 */
export async function authenticatedApiRequest(path, options = {}) {
  const token = await SecureStore.getItemAsync(TOKEN_KEY)

  if (!token) {
    throw new Error('No hay una sesión activa')
  }

  return apiRequest(path, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  })
}
