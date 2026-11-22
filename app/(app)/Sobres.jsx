import { useState } from 'react'
import { useRouter } from 'expo-router'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useSaldo } from '../../hooks/useSaldo.js'
import SobreCard from '../../components/sobres/SobreCard.jsx'
import ResumenMensual from '../../components/componentesMain/ResumenMensual.jsx'
import DistribucionPresupuestoModal from '../../components/componentesMain/DistribucionPresupuestoModal.jsx'

export default function Sobres() {
  const router = useRouter()

  const {
    sobres,
    saldoSinAsignar,
    ingresosMensuales,
    loading,
    error,
    actualizarResumen,
  } = useSaldo()

  const [distributionModalVisible, setDistributionModalVisible] =
    useState(false)

  const [distributionType, setDistributionType] = useState(null)
  const [distributionAmount, setDistributionAmount] = useState(0)

  const unassignedMoney = saldoSinAsignar ?? 0

  const openDistributionModal = (type, amount) => {
    setDistributionType(type)
    setDistributionAmount(amount)
    setDistributionModalVisible(true)
  }

  const handleOpenEnvelope = (sobre) => {
    router.push({
      pathname: '/(app)/sobre/[id]',
      params: { id: String(sobre.id) },
    })
  }

  const handleAddEnvelope = () => {
    console.log('Añadir sobre')
  }

  if (loading && sobres.length === 0) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-100 dark:bg-slate-900">
        <Text className="text-slate-600 dark:text-slate-300">
          Cargando sobres...
        </Text>
      </SafeAreaView>
    )
  }

  if (error && sobres.length === 0) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-100 px-6 dark:bg-slate-900">
        <Text className="text-center text-slate-700 dark:text-slate-300">
          {error}
        </Text>

        <Pressable
          onPress={actualizarResumen}
          className="mt-4 rounded-xl bg-indigo-600 px-5 py-3"
        >
          <Text className="font-semibold text-white">Reintentar</Text>
        </Pressable>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-100 dark:bg-slate-900">
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-6 pb-8"
        keyboardShouldPersistTaps="handled"
      >
        {/* Cabecera */}
        <View className="flex-row items-center justify-between">
          <View className="flex-1">
            <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
              Mis Sobres
            </Text>

            <Text className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Organiza tus ingresos por categorías
            </Text>
          </View>

          <Pressable
            onPress={handleAddEnvelope}
            className="rounded-xl bg-indigo-600 px-4 py-3 active:bg-indigo-700 dark:bg-indigo-500 dark:active:bg-indigo-600"
          >
            <Text className="font-semibold text-white">+ Añadir</Text>
          </Pressable>
        </View>

        {/* Resumen */}
        <ResumenMensual
          monthlyIncome={ingresosMensuales}
          unassignedMoney={unassignedMoney}
          sobres={sobres}
        />

        {/* Título */}
        <View className="mt-2 flex-row items-center justify-between">
          <Text className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Sobres
          </Text>

          <Text className="text-sm text-slate-500 dark:text-slate-400">
            {sobres.length} {sobres.length === 1 ? 'sobre' : 'sobres'}
          </Text>
        </View>

        {/* Sobres */}
        <View className="gap-3">
          {sobres.map((sobre) => (
            <SobreCard
              key={sobre.id}
              sobre={sobre}
              onPress={handleOpenEnvelope}
            />
          ))}
        </View>

        {/* Añadir otro sobre */}
        <Pressable
          onPress={handleAddEnvelope}
          className="items-center rounded-2xl border border-dashed border-slate-200 bg-white py-4 active:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:active:bg-slate-700"
        >
          <Text className="font-semibold text-indigo-600 dark:text-indigo-400">
            + Añadir otro sobre
          </Text>
        </Pressable>
      </ScrollView>

      {/* Modal de redistribución */}
      <DistribucionPresupuestoModal
        visible={distributionModalVisible}
        type={distributionType}
        amount={distributionAmount}
        sobres={sobres}
        unassignedMoney={unassignedMoney}
        onClose={() => setDistributionModalVisible(false)}
      />
    </SafeAreaView>
  )
}
