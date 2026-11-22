import { View, useColorScheme } from 'react-native'
import { Colors } from '../src/constants/Colors.js'
import { SafeAreaView } from 'react-native-safe-area-context'

const ThemedView = ({ style, safe = false, ...props }) => {
  const colorScheme = useColorScheme()
  const theme = Colors[colorScheme] ?? Colors.light

  if (!safe)
    return (
      <View style={[{ backgroundColor: theme.background }, style]} {...props} />
    )

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[
        {
          backgroundColor: theme.background,
        },
        style,
      ]}
      {...props}
    />
  )
}

export default ThemedView
