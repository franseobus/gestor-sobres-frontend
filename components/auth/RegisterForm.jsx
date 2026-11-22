import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'

import ThemedForm from '../ui/ThemedForm.jsx'
import { useUser } from '../../hooks/useUser.js'

const ERRORES_INICIALES = {
  nombre: '',
  email: '',
  password: '',
  repetirPassword: '',
  general: '',
}

export default function RegisterForm() {
  const router = useRouter()
  const { register } = useUser()

  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repetirPassword, setRepetirPassword] = useState('')

  const [loading, setLoading] = useState(false)
  const [errores, setErrores] = useState(ERRORES_INICIALES)

  const limpiarError = (campo) => {
    setErrores((prev) => ({
      ...prev,
      [campo]: '',
      general: '',
    }))
  }

  const validarFormulario = () => {
    const nuevosErrores = { ...ERRORES_INICIALES }

    if (!nombre.trim()) {
      nuevosErrores.nombre = 'El nombre es obligatorio.'
    }

    if (!email.trim()) {
      nuevosErrores.email = 'El correo electrónico es obligatorio.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nuevosErrores.email = 'Introduce un correo electrónico válido.'
    }

    if (!password) {
      nuevosErrores.password = 'La contraseña es obligatoria.'
    }

    if (!repetirPassword) {
      nuevosErrores.repetirPassword = 'Debes repetir la contraseña.'
    } else if (password !== repetirPassword) {
      nuevosErrores.repetirPassword = 'Las contraseñas no coinciden.'
    }

    setErrores(nuevosErrores)

    return Object.values(nuevosErrores).every((error) => error === '')
  }

  async function handleRegister() {
    if (loading) return

    setErrores({ ...ERRORES_INICIALES })

    if (!validarFormulario()) {
      return
    }

    try {
      setLoading(true)

      const usuario = await register(nombre.trim(), email.trim(), password)

      if (usuario.configuracionInicialCompletada === false) {
        router.replace('/configuracion-inicial')
      } else {
        router.replace('/Dashboard')
      }
    } catch (err) {
      let mensajeError =
        err?.message ||
        'No se pudo completar el registro o el inicio de sesión.'

      if (err?.status === 409) {
        mensajeError =
          err.message || 'El correo electrónico ya está registrado.'
      } else if (!err?.status && !err?.message) {
        mensajeError =
          'No se pudo conectar con el servidor. Comprueba tu conexión.'
      }

      setErrores((prev) => ({
        ...prev,
        general: mensajeError,
      }))
    } finally {
      setLoading(false)
    }
  }

  return (
    <View>
      <Text className="mb-6 text-2xl font-bold text-gray-900 dark:text-white">
        Crear una cuenta
      </Text>

      {/* Nombre */}
      <ThemedForm
        label="Nombre"
        placeholder="Tu nombre"
        value={nombre}
        onChangeText={(valor) => {
          setNombre(valor)
          limpiarError('nombre')
        }}
        autoCapitalize="words"
        error={errores.nombre}
      />

      {/* Correo electrónico */}
      <ThemedForm
        label="Correo electrónico"
        keyboardType="email-address"
        placeholder="correo@ejemplo.com"
        value={email}
        onChangeText={(valor) => {
          setEmail(valor)
          limpiarError('email')
        }}
        autoCapitalize="none"
        error={errores.email}
      />

      {/* Contraseña */}
      <ThemedForm
        label="Contraseña"
        secureTextEntry
        placeholder="Contraseña"
        value={password}
        onChangeText={(valor) => {
          setPassword(valor)
          limpiarError('password')
        }}
        autoCapitalize="none"
        error={errores.password}
      />

      {/* Repetir contraseña */}
      <ThemedForm
        label="Repite la contraseña"
        secureTextEntry
        placeholder="Repetir contraseña"
        value={repetirPassword}
        onChangeText={(valor) => {
          setRepetirPassword(valor)
          limpiarError('repetirPassword')
        }}
        autoCapitalize="none"
        error={errores.repetirPassword}
      />

      {/* Error general */}
      {errores.general !== '' && (
        <View className="mb-4 rounded-xl bg-red-50 p-3 dark:bg-red-950">
          <Text className="text-sm text-red-700 dark:text-red-300">
            {errores.general}
          </Text>
        </View>
      )}

      {/* Botón de registro */}
      <Pressable
        onPress={handleRegister}
        disabled={loading}
        className={`items-center rounded-xl py-4 ${
          loading ? 'bg-indigo-400' : 'bg-indigo-600'
        }`}
      >
        <Text className="font-bold text-white">
          {loading ? 'Creando cuenta...' : 'Crear cuenta'}
        </Text>
      </Pressable>
    </View>
  )
}
