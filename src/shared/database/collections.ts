import { getConfig } from '../../config'

const {
  appwriteDatabaseId,
  collectionPreferences,
  collectionVault,
  collectionVaultEvents,
  collectionVaultTransitions,
} = getConfig()

export const DB_ID = appwriteDatabaseId

export const COLLECTIONS = {
  PREFERENCES: collectionPreferences,
  VAULT: collectionVault,
  VAULT_EVENTS: collectionVaultEvents,
  VAULT_TRANSITIONS: collectionVaultTransitions,
} as const

