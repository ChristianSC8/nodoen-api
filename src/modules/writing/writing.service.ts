import type { Databases } from "node-appwrite"
import type { FeedbackRequest } from "./writing.types"
import { feedbackResponseSchema } from "./writing.types"
import { buildFeedbackPrompt, buildAskPrompt } from "./writing.prompt"
import { tokenize } from "./writing.utils"
import * as vaultRepository from "../vault/vault.repository"
import * as engineService from "../engine/engine.service"
import { chatCompletion, chatCompletionStream } from "@shared/provider/openai"
import * as session from "./writing.session"
import { logger } from "@shared/monitoring"
import { ERRORS } from "@shared/errors"

const feedback = async (
    databases: Databases,
    userId: string,
    params: FeedbackRequest
) => {

    const { text, level, lang } = params

    const tokens = tokenize(text)
    const vaultDocs = await vaultRepository.findByUserAndTerms(databases, userId, tokens)
    const words = vaultDocs.map(doc => doc.term)

    const prompt = buildFeedbackPrompt({ text, level, lang, words })

    let result
    try {
        const raw = await chatCompletion({
            messages: [
                { role: 'system', content: prompt },
                { role: 'user', content: text },
            ],
            responseFormat: { type: 'json_object' },
        })
        result = feedbackResponseSchema.parse(JSON.parse(raw))
    } catch (e) {
        logger.error({ error: e }, 'writing: AI feedback failed')
        throw ERRORS.ExternalServiceError('AI provider', e instanceof Error ? e : undefined)
    }

    const productions = result.vault_words_detected
        .map(detected => {
            const vault = vaultDocs.find(doc => doc.term === detected.term)
            if (!vault) return null
            return {
                vault_id: vault.$id,
                term: detected.term,
                fragment: detected.fragment,
                is_correct: detected.is_correct,
                error_type: detected.error_type,
            }
        })
        .filter((p): p is NonNullable<typeof p> => p !== null)

    const sessionId = crypto.randomUUID()

    if (productions.length > 0) {
        engineService.processProductions(databases, {
            user_id: userId,
            module: 'writing',
            session_id: sessionId,
            words: productions,
        }).catch(error => logger.error(
            { error },
            'writing: error processing productions'
        ))
    }

    await session.createSession(userId, sessionId, {
        text,
        corrected: result.corrected,
        natural_version: result.natural_version,
        level,
        lang,
    })

    return {
        session_id: sessionId,
        ...result,
    }
}

const ask = async (userId: string, sessionId: string, message: string) => {
    let current
    try {
        current = await session.getSession(userId, sessionId)
    } catch (e) {
        logger.error({ error: e }, 'writing: Redis error fetching session')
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
        corrected: current.corrected,
        natural_version: current.natural_version,
        level: current.level,
        lang: current.lang,
    })

    let stream
    try {
        stream = await chatCompletionStream({
            messages: [
                { role: 'system', content: prompt },
                ...current.messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
                { role: 'user' as const, content: message },
            ],
        })
    } catch (e) {
        logger.error({ error: e }, 'writing: AI stream failed')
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
                'writing: error saving ask messages'
            ))
        }
    })
}

export { feedback, ask }
