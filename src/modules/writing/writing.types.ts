import z from "zod"
import { LEVELS, LANGS } from "@shared/constants"

export const feedbackRequestSchema = z.object({
  text: z.string().min(1).max(2000),
  level: z.enum(LEVELS),
  lang: z.enum(LANGS),
})

export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>

const vaultWordDetectedSchema = z.object({
  term: z.string(),
  fragment: z.string(),
  is_correct: z.boolean(),
  error_type: z.string().nullable(),
})

export const feedbackResponseSchema = z.object({
  original: z.string(),
  corrected: z.string(),
  natural_version: z.string(),
  vault_words_detected: z.array(vaultWordDetectedSchema),
  explanation: z.string().nullable(),
  fun_fact: z.string(),
})

export type FeedbackResponse = z.infer<typeof feedbackResponseSchema>

export const askRequestSchema = z.object({
  session_id: z.string().uuid(),
  message: z.string().min(1).max(500),
})
