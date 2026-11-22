import { useContext } from 'react'
import { SaldoContext } from '../context/SaldoContext.jsx'

export function useSaldo() {
  const context = useContext(SaldoContext)

  if (!context) {
    throw new Error('useSaldo debe ser utilizado dentro de un SaldoProvider')
  }

  return context
}
