import type { Databases } from 'node-appwrite'
import * as repo from './preferences.repository'
import type { UpdatePreferencesRequest, Preferences } from './preferences.types'

export const getPreferences = async (
    databases: Databases,
    userId: string
): Promise<Preferences> => {
    let doc = await repo.findByUserId(databases, userId)

    if (!doc) {
        doc = await repo.create(databases, userId)
    }

    return { level: doc.level, lang: doc.lang }
}

export const updatePreferences = async (
    databases: Databases,
    userId: string,
    data: UpdatePreferencesRequest
): Promise<Preferences> => {
    const doc = await repo.findByUserId(databases, userId)

    if (!doc) {
        const newDoc = await repo.create(databases, userId)
        return { level: newDoc.level, lang: newDoc.lang }
    }

    const updated = await repo.update(databases, doc.$id, data)
    return { level: updated.level, lang: updated.lang }
}
