import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { useUser } from '../../hooks/useUser.js'
import ThemedForm from '../ui/ThemedForm.jsx'

const ERRORES_INICIALES = {
  email: '',
  password: '',
  general: '',
}

export default function LoginForm() {
  const { login } = useUser()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errores, setErrores] = useState(ERRORES_INICIALES)
  const [loading, setLoading] = useState(false)

  const limpiarError = (campo) => {
    setErrores((prev) => ({
      ...prev,
      [campo]: '',
      general: '',
    }))
  }

  const validarFormulario = () => {
    const nuevosErrores = { ...ERRORES_INICIALES }

    if (!email.trim()) {
      nuevosErrores.email = 'El correo electrónico es obligatorio.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nuevosErrores.email = 'Introduce un correo electrónico válido.'
    }

    if (!password) {
      nuevosErrores.password = 'La contraseña es obligatoria.'
    }

    setErrores(nuevosErrores)

    return Object.values(nuevosErrores).every((mensaje) => mensaje === '')
  }

  async function handleLogin() {
    setErrores({ ...ERRORES_INICIALES })

    if (!validarFormulario()) {
      return
    }

    try {
      setLoading(true)

      await login(email.trim(), password)

      // GuestOnly redirigirá al usuario autenticado.
    } catch (err) {
      let mensaje = 'No se pudo iniciar sesión. Inténtalo de nuevo.'

      if (err.status === 401 || err.status === 403) {
        mensaje = 'El correo electrónico o la contraseña no son correctos.'
      } else if (!err.status) {
        mensaje = 'No se pudo conectar con el servidor. Comprueba tu conexión.'
      }

      setErrores((prev) => ({
        ...prev,
        general: mensaje,
      }))
    } finally {
      setLoading(false)
    }
  }

  return (
    <View>
      <Text className="mb-6 text-2xl font-bold text-gray-900 dark:text-white">
        Iniciar sesión
      </Text>

      <ThemedForm
        label="Correo electrónico"
        placeholder="correo@ejemplo.com"
        value={email}
        onChangeText={(valor) => {
          setEmail(valor)
          limpiarError('email')
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        error={errores.email}
      />

      <ThemedForm
        label="Contraseña"
        placeholder="Contraseña"
        value={password}
        onChangeText={(valor) => {
          setPassword(valor)
          limpiarError('password')
        }}
        secureTextEntry
        autoCapitalize="none"
        error={errores.password}
      />

      {errores.general !== '' && (
        <View className="mb-4 rounded-xl bg-red-50 p-3 dark:bg-red-950">
          <Text className="text-sm text-red-700 dark:text-red-300">
            {errores.general}
          </Text>
        </View>
      )}

      <Pressable
        onPress={handleLogin}
        disabled={loading}
        className={`items-center rounded-xl py-4 ${
          loading ? 'bg-indigo-400' : 'bg-indigo-600'
        }`}
      >
        <Text className="font-bold text-white">
          {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
        </Text>
      </Pressable>
    </View>
  )
}
