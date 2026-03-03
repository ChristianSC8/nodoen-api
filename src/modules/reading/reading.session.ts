import { redis } from '@shared/redis'
import type { Message, Session } from "@shared/types"

const TTL = 1800

const buildKey = (
    userId: string,
    sessionId: string
): string => {
    return `reading:${userId}:${sessionId}`
}

const serialize = (data: Session): string => {
    return JSON.stringify(data)
}

const deserialize = (data: unknown): Session => {
    return typeof data === 'string'
        ? JSON.parse(data)
        : (data as Session)
}

export const createSession = async (
    userId: string,
    sessionId: string,
    data: Omit<Session, 'messages'>
): Promise<void> => {
    const session: Session = {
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
): Promise<Session | null> => {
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