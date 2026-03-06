import { z } from 'zod'

export const VAULT_STATES = [
    'New',
    'Receptive',
    'Emerging',
    'Active',
    'Acquired'
] as const

export type VaultState = (typeof VAULT_STATES)[number]

export const addVaultSchema = z.object({
    term: z.string().min(1).max(255).regex(/^\S+$/, 'Term must be a single word without spaces'),
    translation: z.string().min(1).max(255),
})

export type AddVaultRequest = z.infer<typeof addVaultSchema>

export const updateVaultSchema = z.object({
    term: z.string().min(1).max(255).regex(/^\S+$/, 'Term must be a single word without spaces').optional(),
    translation: z.string().min(1).max(255).optional(),
})

export type UpdateVaultRequest = z.infer<typeof updateVaultSchema>

export type CreateVaultData = {
    user_id: string
    term: string
    translation: string
}

export type UpdateVaultData = Partial<{
    term: string
    translation: string
    state: VaultState
    encounter_count: number
    production_count: number
    correct_production_count: number
    sessions_with_production: number
    last_encounter: string
    last_production: string
}>

export type VaultTerm = {
    id: string
    term: string
    state: string
    encounter_count: number
    production_count: number
    last_encounter: string | null
}

export type VaultResponse = {
    id: string
    term: string
    translation: string
    state: VaultState
    encounter_count: number
    production_count: number
    correct_production_count: number
    sessions_with_production: number
    last_encounter: string | null
    last_production: string | null
    added_at: string
}
