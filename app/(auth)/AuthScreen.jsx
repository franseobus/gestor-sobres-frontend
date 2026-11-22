import { useState } from 'react'
import {
  View,
  Text,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import LoginForm from '../../components/auth/LoginForm.jsx'
import RegisterForm from '../../components/auth/RegisterForm.jsx'

export default function AuthScreen() {
  const [modo, setModo] = useState('login')

  return (
    <SafeAreaView className="flex-1 bg-gray-100 dark:bg-slate-900">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            className="flex-1"
            contentContainerClassName="px-6 pt-8 pb-8"
            keyboardShouldPersistTaps="handled"
          >
            {/* Título */}
            <View className="mb-8">
              <Text className="text-3xl font-bold text-gray-900 dark:text-slate-50">
                Iniciar Sesión
              </Text>

              <Text className="mt-2 text-base text-gray-500 dark:text-slate-400">
                Gestiona tus gastos de forma sencilla
              </Text>
            </View>

            {/* Selector */}
            <View className="flex-row rounded-xl bg-indigo-100 dark:bg-slate-800 p-1">
              <Pressable
                onPress={() => setModo('login')}
                className={`flex-1 items-center rounded-lg py-3 ${
                  modo === 'login' ? 'bg-white dark:bg-slate-700' : ''
                }`}
              >
                <Text
                  className={`font-semibold ${
                    modo === 'login'
                      ? 'text-gray-900 dark:text-white'
                      : 'text-gray-500 dark:text-slate-400'
                  }`}
                >
                  Iniciar Sesión
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setModo('registro')}
                className={`flex-1 items-center rounded-lg py-3 ${
                  modo === 'registro' ? 'bg-white dark:bg-slate-700' : ''
                }`}
              >
                <Text
                  className={`font-semibold ${
                    modo === 'registro'
                      ? 'text-gray-900 dark:text-white'
                      : 'text-gray-500 dark:text-slate-400'
                  }`}
                >
                  Registrarse
                </Text>
              </Pressable>
            </View>

            {/* Formulario */}
            <View className="mt-8">
              {modo === 'login' ? <LoginForm /> : <RegisterForm />}
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
