import { z } from 'zod'
import { LEVELS, LANGS } from '@shared/constants'
import type { CEFRLevel, Lang } from '@shared/constants'

export const updatePreferencesSchema = z.object({
    level: z.enum(LEVELS).optional(),
    lang: z.enum(LANGS).optional(),
})

export type UpdatePreferencesRequest = z.infer<typeof updatePreferencesSchema>

export type Preferences = {
    level: CEFRLevel
    lang: Lang
}
