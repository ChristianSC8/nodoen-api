import { Databases, Query, ID } from 'node-appwrite'
import { DB_ID, COLLECTIONS } from '@shared/database/collections'
import type { Preferences } from './preferences.types'

export const findByUserId = async (
    databases: Databases,
    userId: string
) => {
    const result = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.PREFERENCES,
        [
            Query.equal('user_id', userId),
            Query.limit(1)
        ]
    )

    return result.documents[0] ?? null
}

export const create = async (
    databases: Databases, 
    userId: string
) => {
    return databases.createDocument(
        DB_ID,
        COLLECTIONS.PREFERENCES,
        ID.unique(),
        {
            user_id: userId,
            level: 'A1',
            lang: 'es',
        }
    )
}

export const update = async (
    databases: Databases,
    documentId: string,
    data: Partial<Preferences>
) => {
    return databases.updateDocument(
        DB_ID,
        COLLECTIONS.PREFERENCES,
        documentId,
        data
    )
}


