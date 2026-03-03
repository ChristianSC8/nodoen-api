type AppConfigType = {
  // Server
  isProduction: boolean
  port: number
  host: string

  // Appwrite
  appwriteEndpoint: string
  appwriteProjectId: string
  appwriteApiKey: string
  appwriteDatabaseId: string

  // Appwrite Collections
  collectionPreferences: string
  collectionVault: string
  collectionVaultEvents: string
  collectionVaultTransitions: string

  // AI Provider
  aiProviderUrl: string
  aiApiKey: string

  // Redis (Upstash)
  upstashRedisUrl: string
  upstashRedisToken: string

  // Monitoring
  logLevel: string
  logTransport: string
  otelExporterEndpoint: string
}

function getConfigFromEnv(key: string, fallbackEnv?: string): string {
  const value = getOptionalConfigFromEnv(key)
  if (!value) {
    if (fallbackEnv) {
      return getConfigFromEnv(fallbackEnv)
    }
    throw new Error(`${key} is undefined`)
  }
  return value
}

function getOptionalConfigFromEnv(key: string, fallback?: string): string | undefined {
  const envValue = process.env[key]

  if (!envValue && fallback) {
    return getOptionalConfigFromEnv(fallback)
  }

  return envValue
}

let config: AppConfigType | undefined

export function getConfig(options?: { reload?: boolean }): AppConfigType {
  if (config && !options?.reload) {
    return config
  }

  config = {
    // Server
    isProduction: process.env.NODE_ENV === 'production',
    port: Number(getOptionalConfigFromEnv('PORT') || '3000'),
    host: getOptionalConfigFromEnv('HOST') || '0.0.0.0',

    // Appwrite
    appwriteEndpoint: getConfigFromEnv('APPWRITE_ENDPOINT'),
    appwriteProjectId: getConfigFromEnv('APPWRITE_PROJECT_ID'),
    appwriteApiKey: getConfigFromEnv('APPWRITE_API_KEY'),
    appwriteDatabaseId: getConfigFromEnv('APPWRITE_DATABASE_ID'),

    // Appwrite Collections
    collectionPreferences: getOptionalConfigFromEnv('APPWRITE_COLLECTION_PREFERENCES') || '',
    collectionVault: getOptionalConfigFromEnv('APPWRITE_COLLECTION_VAULT') || '',
    collectionVaultEvents: getOptionalConfigFromEnv('APPWRITE_COLLECTION_VAULT_EVENTS') || '',
    collectionVaultTransitions: getOptionalConfigFromEnv('APPWRITE_COLLECTION_VAULT_TRANSITIONS') || '',

    // AI Provider
    aiProviderUrl: getOptionalConfigFromEnv('AI_PROVIDER') || '',
    aiApiKey: getOptionalConfigFromEnv('AI_API_KEY') || '',

    // Redis (Upstash)
    upstashRedisUrl: getConfigFromEnv('UPSTASH_REDIS_REST_URL'),
    upstashRedisToken: getConfigFromEnv('UPSTASH_REDIS_REST_TOKEN'),

    // Monitoring
    logLevel: getOptionalConfigFromEnv('LOG_LEVEL') || 'info',
    logTransport: getOptionalConfigFromEnv('LOG_TRANSPORT') || 'stdout',
    otelExporterEndpoint: getOptionalConfigFromEnv('OTEL_EXPORTER_OTLP_ENDPOINT') || '',
  }

  return config
}
