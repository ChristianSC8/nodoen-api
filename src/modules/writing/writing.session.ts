import { redis } from '@shared/redis'
import type { Message, WritingSession } from "@shared/types"

const TTL = 1800

const buildKey = (
    userId: string,
    sessionId: string
): string => {
    return `writing:${userId}:${sessionId}`
}

const serialize = (data: WritingSession): string => {
    return JSON.stringify(data)
}

const deserialize = (data: unknown): WritingSession => {
    return typeof data === 'string'
        ? JSON.parse(data)
        : (data as WritingSession)
}

export const createSession = async (
    userId: string,
    sessionId: string,
    data: Omit<WritingSession, 'messages'>
): Promise<void> => {
    const session: WritingSession = {
        ...data,
        messages: []
    }
    await redis.set(
        buildKey(userId, sessionId),
        serialize(session),
        { ex: TTL }
    )
}

export const getSession = async (
    userId: string,
    sessionId: string
): Promise<WritingSession | null> => {
    const data = await redis.get<string>(
        buildKey(userId, sessionId)
    )
    if (!data) {
        return null
    }
    return deserialize(data)
}

export const updateMessages = async (
    userId: string,
    sessionId: string,
    messages: Message[]
): Promise<void> => {
    const session = await getSession(
        userId,
        sessionId
    )
    if (!session) {
        return
    }
    await redis.set(
        buildKey(userId, sessionId),
        serialize({ ...session, messages }),
        { ex: TTL }
    )
}
