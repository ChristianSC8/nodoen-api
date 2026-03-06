import { Databases, Query, ID } from 'node-appwrite'
import { DB_ID, COLLECTIONS } from '@shared/database/collections'
import type { CreateVaultData, UpdateVaultData } from './vault.types'

const findAllByUserId = async (
    databases: Databases,
    userId: string,
    limit: number,
    offset: number
) => {
    const result = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT,
        [
            Query.equal('user_id', userId),
            Query.limit(limit),
            Query.offset(offset),
        ]
    )
    return result
}

const findById = async (
    databases: Databases,
    vaultId: string
) => {
    return databases.getDocument(
        DB_ID,
        COLLECTIONS.VAULT,
        vaultId
    )
}

const findByUserAndTerm = async (
    databases: Databases,
    userId: string,
    term: string
) => {
    const result = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT,
        [
            Query.equal('user_id', userId),
            Query.equal('term', term),
            Query.limit(1)
        ]
    )
    return result.documents[0] ?? null
}

const findByUserAndTerms = async (
    databases: Databases,
    userId: string,
    terms: string[]
) => {
    const result = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT,
        [
            Query.equal('user_id', userId),
            Query.equal('term', terms),
            Query.limit(terms.length),
        ]
    )
    return result.documents
}

const findByUserAndStates = async (
    databases: Databases,
    userId: string,
    states: string[],
    limit: number = 100
) => {
    const result = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT,
        [
            Query.equal('user_id', userId),
            Query.equal('state', states),
            Query.limit(limit),
        ]
    )
    return result.documents
}

const create = async (
    databases: Databases,
    data: CreateVaultData
) => {
    return databases.createDocument(
        DB_ID,
        COLLECTIONS.VAULT,
        ID.unique(),
        {
            ...data,
            state: 'New',
            encounter_count: 0,
            production_count: 0,
            correct_production_count: 0,
            sessions_with_production: 0,
        }
    )
}

const update = async (
    databases: Databases,
    vaultId: string,
    data: UpdateVaultData
) => {
    return databases.updateDocument(
        DB_ID,
        COLLECTIONS.VAULT,
        vaultId,
        data
    )
}

const remove = async (
    databases: Databases,
    vaultId: string
) => {
    return databases.deleteDocument(
        DB_ID,
        COLLECTIONS.VAULT,
        vaultId
    )
}

const removeEventsByVaultId = async (
    databases: Databases,
    vaultId: string
) => {
    const events = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT_EVENTS,
        [
            Query.equal('vault_id', vaultId),
            Query.limit(500)
        ]
    )
    await Promise.all(
        events.documents.map((doc) =>
            databases.deleteDocument(
                DB_ID,
                COLLECTIONS.VAULT_EVENTS,
                doc.$id
            )
        )
    )
}

const removeTransitionsByVaultId = async (
    databases: Databases,
    vaultId: string
) => {
    const transitions = await databases.listDocuments(
        DB_ID,
        COLLECTIONS.VAULT_TRANSITIONS,
        [
            Query.equal('vault_id', vaultId),
            Query.limit(500)
        ]
    )
    await Promise.all(
        transitions.documents.map((doc) =>
            databases.deleteDocument(
                DB_ID,
                COLLECTIONS.VAULT_TRANSITIONS,
                doc.$id
            )
        )
    )
}

export {
    findByUserAndTerms,
    findByUserAndStates,
    findAllByUserId,
    findById,
    findByUserAndTerm,
    create,
    update,
    remove,
    removeEventsByVaultId,
    removeTransitionsByVaultId,
}
