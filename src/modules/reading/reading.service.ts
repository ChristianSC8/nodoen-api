import { Databases } from "node-appwrite"
import { GenerateRequest, GenerateResponse, generateResponseSchema } from "./reading.types"
import type { VaultTerm } from '../vault/vault.types'
import * as vaultRepository from '../vault/vault.repository'
import * as engineRepository from '../engine/engine.repository'
import { buildGeneratePrompt, buildAskPrompt } from "./reading.prompt"
import * as engineService from '../engine/engine.service'
import { logger } from "@shared/monitoring"
import { ERRORS } from "@shared/errors"
import type { VaultEmptyStatus } from "@shared/constants"
import * as session from './reading.session'
import { chatCompletion, chatCompletionStream } from "@shared/provider/openai"

const prioritizeTargetTerms = (
  terms: VaultTerm[],
  limit: number
): VaultTerm[] => {

  const lastSeen = (doc: VaultTerm) => {
    return doc.last_encounter
      ? new Date(doc.last_encounter).getTime()
      : 0
  }

  return [...terms]
    .sort((a, b) =>
      Number(a.encounter_count !== 0) - Number(b.encounter_count !== 0)
      || lastSeen(a) - lastSeen(b)
      || a.encounter_count - b.encounter_count
    )
    .slice(0, limit)
}

const formatTargetTerm = (
  term: VaultTerm,
  commonError: string | null
): string => {

  const msPerDay = 1000 * 60 * 60 * 24
  const days = term.last_encounter
    ? Math.floor((Date.now() - new Date(term.last_encounter).getTime()) / msPerDay)
    : -1

  const parts = [
    `state: ${term.state}`,
    `encounters: ${term.encounter_count}`,
    days >= 0 ? `last seen: ${days} days ago` : 'never seen before',
    term.production_count > 0 ? 'has attempted production' : null,
    commonError ? `frequent error: "${commonError}"` : null,
  ].filter(Boolean).join(', ')

  return `"${term.term}" (${parts})`
}

const generate = async (
  databases: Databases,
  userId: string,
  params: GenerateRequest
) => {

  const { level, topic, lang } = params

  const toVaultTerm = (doc: Record<string, any>): VaultTerm => ({
    id: doc.$id,
    term: doc.term,
    state: doc.state,
    encounter_count: doc.encounter_count,
    production_count: doc.production_count,
    last_encounter: doc.last_encounter,
  })

  const [knownDocs, candidateDocs] = await Promise.all([
    vaultRepository.findByUserAndStates(databases, userId, ['Active', 'Acquired'], 100),
    vaultRepository.findByUserAndStates(databases, userId, ['New', 'Receptive', 'Emerging']),
  ])

  if (knownDocs.length === 0 && candidateDocs.length === 0) {
    return { status: 'VAULT_EMPTY_READING' satisfies VaultEmptyStatus }
  }

  const knownTerms = knownDocs.map(doc => doc.term)
  const candidates = candidateDocs.map(toVaultTerm)
  const prioritized = prioritizeTargetTerms(candidates, 5)

  const targetTerms: string[] = []
  for (const term of prioritized) {
    const commonError = await
      engineRepository.getMostCommonError(
        databases, userId, term.id
      )
    targetTerms.push(formatTargetTerm(term, commonError))
  }

  const prompt = buildGeneratePrompt({
    level,
    knownTerms,
    targetTerms,
    topic,
    lang,
  })

  let result: GenerateResponse
  try {
    const raw = await chatCompletion({
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: 'Generate the text.' },
      ],
      responseFormat: { type: 'json_object' },
    })
    result = JSON.parse(raw) as GenerateResponse
  } catch (e) {
    logger.error({ error: e }, 'reading: AI generation failed')
    throw ERRORS.ExternalServiceError('AI provider', e instanceof Error ? e : undefined)
  }

  const encounters = result.target_words_used
    .map(tw => {
      const vault = prioritized.find(t => t.term === tw.word)
      if (!vault) {
        return null
      }
      return {
        vault_id: vault.id,
        word: tw.word,
        fragment: tw.fragment
      }
    })
    .filter((e): e is NonNullable<typeof e> => e !== null)

  logger.info(
    { encounters: encounters.map(e => ({ word: e.word, fragment: e.fragment })) },
    'reading: encounters to process'
  )

  engineService.processEncounters(databases, {
    user_id: userId,
    module: 'reading',
    words: encounters,
  }).catch(error => logger.error(
    { error },
    'reading: error processing encounters'
  ))

  const sessionId = crypto.randomUUID()
  await session.createSession(userId, sessionId, {
    text: result.text,
    level,
    lang,
  })

  return {
    session_id: sessionId,
    text: result.text,
    topic_used: result.topic_used,
    target_words_used: result.target_words_used,
    learning_note: result.learning_note,
  }
}

const ask = async (userId: string, sessionId: string, message: string) => {
  let current
  try {
    current = await session.getSession(userId, sessionId)
  } catch (e) {
    logger.error({ error: e }, 'reading: Redis error fetching session')
    throw ERRORS.ServiceUnavailable(
      'Session store',
      e instanceof Error ? e : undefined
    )
  }

  if (!current) {
    throw ERRORS.NotFound('Session')
  }

  const prompt = buildAskPrompt({
    text: current.text,
    level: current.level,
    lang: current.lang,
  })

  let stream
  try {
    stream = await chatCompletionStream({
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: message },
      ],
    })
  } catch (e) {
    logger.error({ error: e }, 'reading: AI stream failed')
    throw ERRORS.ExternalServiceError(
      'AI provider',
      e instanceof Error ? e : undefined
    )
  }

  return new ReadableStream({
    async start(controller) {
      let fullText = ''

      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content ?? ''
        if (text) {
          fullText += text
          controller.enqueue(new TextEncoder().encode(text))
        }
      }

      controller.close()

      session.updateMessages(userId, sessionId, [
        ...current.messages,
        { role: 'user' as const, content: message },
        { role: 'assistant' as const, content: fullText },
      ]).catch((error) => logger.error(
        { error },
        'reading: error saving ask messages'
      ))
    }
  })
}

export { generate, ask }