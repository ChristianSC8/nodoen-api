import type { VaultState } from '../vault/vault.types'
import type { AppModule, EventType } from '@shared/constants'

export type CreateEventData = {
    user_id: string
    vault_id: string
    type: EventType
    module: AppModule
    fragment: string
    is_correct: boolean | null
    error_type: string | null
}

export type CreateTransitionData = {
    user_id: string
    vault_id: string
    from_state: VaultState
    to_state: VaultState
}

export type VaultCounters = {
    encounter_count: number
    production_count: number
    correct_production_count: number
    sessions_with_production: number
}

//-------------------------

export type EncounterWordEntry = {
    vault_id: string
    fragment: string   
}

export type ProcessEncountersPayload = {
    user_id: string
    module: 'reading' | 'lyrics'
    words: EncounterWordEntry[]
}

export type ProductionWordEntry = {
    vault_id: string
    term: string
    fragment: string
    is_correct: boolean
    error_type: string | null
}

export type ProcessProductionsPayload = {
    user_id: string
    module: 'writing' | 'journal'
    session_id: string
    words: ProductionWordEntry[]
}

export type EventFilters = {
    vault_id?: string
    type?: string
    module?: string
    is_correct?: string
}