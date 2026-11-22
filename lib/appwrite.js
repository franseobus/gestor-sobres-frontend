import { Client, Account, Databases } from 'react-native-appwrite'
import 'react-native-url-polyfill/auto'
import storage from 'local-storage-fallback'

if (typeof window !== 'undefined' && !window.localStorage) {
  window.localStorage = storage
}

console.log('localStorage:', window.localStorage)

export const client = new Client()

client
  .setEndpoint('https://fra.cloud.appwrite.io/v1')
  .setProject('6ab2cda20016432ea9ac')
  .setPlatform('dev.fran.cursonative')

export const account = new Account(client)
export const databases = new Databases(client)
