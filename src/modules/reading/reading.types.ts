import z from "zod";
import { LEVELS, LANGS } from "@shared/constants";
import type { CEFRLevel } from "@shared/constants";

export interface LevelConfig {
  level: CEFRLevel;
  allowed: string[];
  restrictions: string[];
  styleControl: string[];
}


export const generateRequestSchema = z.object({
  topic: z.string().min(1).max(255).optional(),
  level: z.enum(LEVELS),
  lang: z.enum(LANGS),
})

export type GenerateRequest = z.infer<typeof generateRequestSchema>

export const generateResponseSchema = z.object({
  text: z.string(),
  topic_used: z.string(),
  target_words_used: z.array(z.object({
    word: z.string(),
    fragment: z.string(),
  })),
  learning_note: z.string(),
})

export type GenerateResponse = z.infer<typeof generateResponseSchema>

export const askRequestSchema = z.object({
  session_id: z.string().uuid(),
  message: z.string().min(1).max(500),
})

export type AskRequest = z.infer<typeof askRequestSchema>

