import { Databases, Query } from 'node-appwrite'
import { DB_ID, COLLECTIONS } from '@shared/database/collections'

export const findAllVaultTerms = async (
    databases: Databases,
    userId: string
) => {
    const all: any[] = []
    let offset = 0
    const limit = 100

    while (true) {
        const result = await databases.listDocuments(
            DB_ID,
            COLLECTIONS.VAULT,
            [
                Query.equal('user_id', userId),
                Query.limit(limit),
                Query.offset(offset),
            ]
        )
        all.push(...result.documents)
        if (all.length >= result.total) break
        offset += limit
    }

    return all
}

export const findEventsSince = async (
    databases: Databases,
    userId: string,
    since: string
) => {
    const all: any[] = []
    let offset = 0
    const limit = 100

    while (true) {
        const result = await databases.listDocuments(
            DB_ID,
            COLLECTIONS.VAULT_EVENTS,
            [
                Query.equal('user_id', userId),
                Query.greaterThanEqual('$createdAt', since),
                Query.orderDesc('$createdAt'),
                Query.limit(limit),
                Query.offset(offset),
            ]
        )
        all.push(...result.documents)
        if (all.length >= result.total) break
        offset += limit
    }

    return all
}

export const findAllEvents = async (
    databases: Databases,
    userId: string
) => {
    const all: any[] = []
    let offset = 0
    const limit = 100

    while (true) {
        const result = await databases.listDocuments(
            DB_ID,
            COLLECTIONS.VAULT_EVENTS,
            [
                Query.equal('user_id', userId),
                Query.orderDesc('$createdAt'),
                Query.limit(limit),
                Query.offset(offset),
            ]
        )
        all.push(...result.documents)
        if (all.length >= result.total) break
        offset += limit
    }

    return all
}

export const findRecentTransitions = async (
    databases: Databases,
    userId: string,
    limit: number = 20
) => {
    return databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT_TRANSITIONS,
        [
            Query.equal('user_id', userId),
            Query.orderDesc('$createdAt'),
            Query.limit(limit),
        ]
    )
}

export const findAllTransitions = async (
    databases: Databases,
    userId: string
) => {
    const all: any[] = []
    let offset = 0
    const limit = 100

    while (true) {
        const result = await databases.listDocuments(
            DB_ID,
            COLLECTIONS.VAULT_TRANSITIONS,
            [
                Query.equal('user_id', userId),
                Query.orderDesc('$createdAt'),
                Query.limit(limit),
                Query.offset(offset),
            ]
        )
        all.push(...result.documents)
        if (all.length >= result.total) break
        offset += limit
    }

    return all
}

export const countEvents = async (
    databases: Databases,
    userId: string,
    type?: string
) => {
    const queries = [
        Query.equal('user_id', userId),
        Query.limit(1),
    ]
    if (type) {
        queries.push(Query.equal('type', type))
    }
    const result = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT_EVENTS,
        queries
    )
    return result.total
}
