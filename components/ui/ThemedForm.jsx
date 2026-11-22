import { View, Text, TextInput, useColorScheme } from 'react-native'

const ThemedForm = ({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  autoCapitalize = 'sentences',
  keyboardType = 'default',
  error = '',
}) => {
  const colorScheme = useColorScheme()

  return (
    <View className="mb-4">
      <Text className="mb-2 font-medium text-gray-700 dark:text-slate-300">
        {label}
      </Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colorScheme === 'dark' ? '#94A3B8' : '#6B7280'}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        className={`rounded-xl
          border
          ${error ? 'border-red-500' : 'border-gray-200 dark:border-slate-700'}
          bg-white
          dark:bg-slate-800
          text-gray-900
          dark:text-white
          px-4
          py-3`}
      />

      {error !== '' && (
        <Text className="mt-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </Text>
      )}
    </View>
  )
}

export default ThemedForm
