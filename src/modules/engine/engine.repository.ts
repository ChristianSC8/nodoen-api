import { Databases, ID, Query } from 'node-appwrite'
import { DB_ID, COLLECTIONS } from '@shared/database/collections'
import type { CreateEventData, CreateTransitionData, EventFilters } from './engine.types'

export const createEvent = async (
    databases: Databases,
    data: CreateEventData
): Promise<void> => {
    await databases.createDocument(
        DB_ID,
        COLLECTIONS.VAULT_EVENTS,
        ID.unique(),
        data
    )
}

export const createTransition = async (
    databases: Databases,
    data: CreateTransitionData
): Promise<void> => {
    await databases.createDocument(
        DB_ID,
        COLLECTIONS.VAULT_TRANSITIONS,
        ID.unique(),
        data
    )
}

export const getLastThreeProductions = async (
    databases: Databases,
    userId: string,
    vaultId: string
): Promise<{ is_correct: boolean }[]> => {
    const result = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT_EVENTS,
        [
            Query.equal('user_id', userId),
            Query.equal('vault_id', vaultId),
            Query.equal('type', 'production'),
            Query.orderDesc('$createdAt'),
            Query.limit(3),
        ]
    )

    return result.documents.map((doc) => ({
        is_correct: doc.is_correct,
    }))
}

export const findAllEvents = async (
    databases: Databases,
    userId: string,
    filters: EventFilters,
    limit: number,
    offset: number
) => {
    const queries = [
        Query.equal('user_id', userId),
        Query.orderDesc('$createdAt'),
        Query.limit(limit),
        Query.offset(offset),
    ]

    if (filters.vault_id) {
        queries.push(Query.equal('vault_id', filters.vault_id))
    }
    if (filters.type) {
        queries.push(Query.equal('type', filters.type))
    }
    if (filters.module) {
        queries.push(Query.equal('module', filters.module))
    }
    if (filters.is_correct !== undefined) {
        queries.push(Query.equal('is_correct', filters.is_correct === 'true'))
    }

    return databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT_EVENTS,
        queries
    )
}

export const findEventById = async (
    databases: Databases,
    eventId: string
) => {
    return databases.getDocument(
        DB_ID,
        COLLECTIONS.VAULT_EVENTS,
        eventId
    )
}

export const getMostCommonError = async (
    databases: Databases,
    userId: string,
    vaultId: string
): Promise<string | null> => {
    const result = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT_EVENTS,
        [
            Query.equal('user_id', userId),
            Query.equal('vault_id', vaultId),
            Query.equal('type', 'production'),
            Query.equal('is_correct', false),
            Query.limit(100),
        ]
    )

    if (result.documents.length === 0) {
        return null
    }

    const counts: Record<string, number> = {}

    for (const doc of result.documents) {
        if (!doc.error_type) {
            continue
        }
        counts[doc.error_type] = (counts[doc.error_type] ?? 0) + 1
    }

    const entries = Object.entries(counts)
    if (entries.length === 0) {
        return null
    }

    const top = entries.sort((a, b) => b[1] - a[1])[0]
    return top ? top[0] : null
}
