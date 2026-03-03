export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export type CEFRLevel = (typeof LEVELS)[number]

export const LANGS = ['en', 'es'] as const
export type Lang = (typeof LANGS)[number]

export const APP_MODULES = [
    'reading',
    'writing',
    'journal',
    'lyrics'
] as const

export type AppModule = (typeof APP_MODULES)[number]

export const EVENT_TYPES = [
    'encounter',
    'production'
] as const

export type EventType = (typeof EVENT_TYPES)[number]

export const VAULT_EMPTY_STATUSES = [
    'VAULT_EMPTY_READING',
    'VAULT_EMPTY_WRITING',
    'VAULT_EMPTY_LYRICS'
] as const

export type VaultEmptyStatus = (typeof VAULT_EMPTY_STATUSES)[number]
