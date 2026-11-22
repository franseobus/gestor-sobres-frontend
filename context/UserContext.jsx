import { createContext, useEffect, useState } from 'react'
import * as SecureStore from 'expo-secure-store'

import { iniciarSesion, registrarUsuario } from '../src/services/authService.js'
import { apiRequest } from '../src/services/api.js'

export const UserContext = createContext()

const TOKEN_KEY = 'auth_token'

export function UserProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)

  async function getUser(token) {
    return apiRequest('/api/usuarios/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
  }

  async function login(email, password) {
    const response = await iniciarSesion(email, password)

    await SecureStore.setItemAsync(TOKEN_KEY, response.token)

    try {
      const userData = await getUser(response.token)
      setUser(userData)
      return userData
    } catch (error) {
      await SecureStore.deleteItemAsync(TOKEN_KEY)
      setUser(null)
      throw error
    }
  }

  async function register(nombre, email, password) {
    await registrarUsuario({
      nombre,
      email,
      contrasena: password,
    })

    // Tras crear la cuenta, iniciamos sesión automáticamente.
    return login(email, password)
  }

  async function refreshUser() {
    const token = await SecureStore.getItemAsync(TOKEN_KEY)

    if (!token) {
      throw new Error('No hay una sesión activa.')
    }

    const userData = await getUser(token)
    setUser(userData)

    return userData
  }

  async function logout() {
    await SecureStore.deleteItemAsync(TOKEN_KEY)
    setUser(null)
  }

  useEffect(() => {
    let activo = true

    async function restoreSession() {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY)

        if (!token) {
          if (activo) setUser(null)
          return
        }

        const userData = await getUser(token)

        if (activo) setUser(userData)
      } catch (error) {
        await SecureStore.deleteItemAsync(TOKEN_KEY)

        if (activo) setUser(null)
      } finally {
        if (activo) setAuthChecked(true)
      }
    }

    restoreSession()

    return () => {
      activo = false
    }
  }, [])

  return (
    <UserContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        refreshUser,
        authChecked,
      }}
    >
      {children}
    </UserContext.Provider>
  )
}
