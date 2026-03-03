import type { Databases } from 'node-appwrite'
import * as repository from './vault.repository'
import type { AddVaultRequest, UpdateVaultRequest, VaultResponse } from './vault.types'
import { ERRORS } from '@shared/errors'
import type { PaginationParams } from '@shared/utils/pagination'
import { buildOffset, buildPaginatedResponse } from '@shared/utils/pagination'

const getAllTerms = async (
    databases: Databases,
    userId: string,
    params: PaginationParams
) => {

    const offset = buildOffset(params)

    const result = await repository.findAllByUserId(
        databases,
        userId,
        params.per_page,
        offset
    )

    const terms = result.documents.map((doc) => ({
        id: doc.$id,
        term: doc.term,
        translation: doc.translation,
        state: doc.state,
        encounter_count: doc.encounter_count,
        production_count: doc.production_count,
        correct_production_count: doc.correct_production_count,
        sessions_with_production: doc.sessions_with_production,
        last_encounter: doc.last_encounter,
        last_production: doc.last_production,
        added_at: doc.$createdAt,
    }))

    return buildPaginatedResponse(
        terms,
        result.total,
        params
    )
}

const getTermById = async (
    databases: Databases,
    userId: string,
    termId: string
): Promise<VaultResponse> => {

    const doc = await repository.findById(
        databases,
        termId
    ).catch(() => null)

    if (!doc) {
        throw ERRORS.NotFound('Term')
    }

    if (doc.user_id !== userId) {
        throw ERRORS.Forbidden('Only the owner can view this term')
    }

    return {
        id: doc.$id,
        term: doc.term,
        translation: doc.translation,
        state: doc.state,
        encounter_count: doc.encounter_count,
        production_count: doc.production_count,
        correct_production_count: doc.correct_production_count,
        sessions_with_production: doc.sessions_with_production,
        last_encounter: doc.last_encounter,
        last_production: doc.last_production,
        added_at: doc.$createdAt,
    }
}

const addTerm = async (
    databases: Databases,
    userId: string,
    data: AddVaultRequest
): Promise<VaultResponse> => {

    const existing = await repository.findByUserAndTerm(
        databases,
        userId,
        data.term
    )

    if (existing) {
        throw ERRORS.ResourceAlreadyExists('Term')
    }

    const doc = await repository.create(databases,
        {
            user_id: userId,
            term: data.term,
            translation: data.translation
        }
    )

    return {
        id: doc.$id,
        term: doc.term,
        translation: doc.translation,
        state: doc.state,
        encounter_count: doc.encounter_count,
        production_count: doc.production_count,
        correct_production_count: doc.correct_production_count,
        sessions_with_production: doc.sessions_with_production,
        last_encounter: doc.last_encounter,
        last_production: doc.last_production,
        added_at: doc.$createdAt,
    }
}

const updateTerm = async (
    databases: Databases,
    userId: string,
    termId: string,
    data: UpdateVaultRequest
): Promise<VaultResponse> => {

    const doc = await repository.findById(
        databases,
        termId
    ).catch(() => null)

    if (!doc) {
        throw ERRORS.NotFound('Term')
    }

    if (doc.user_id !== userId) {
        throw ERRORS.Forbidden('Only the owner can edit this term')
    }

    if (data.term) {
        const duplicate = await repository.findByUserAndTerm(
            databases,
            userId,
            data.term
        )
        if (duplicate && duplicate.$id !== termId) {
            throw ERRORS.ResourceAlreadyExists('Term')
        }
    }

    const updated = await repository.update(
        databases,
        termId,
        data
    )

    return {
        id: updated.$id,
        term: updated.term,
        translation: updated.translation,
        state: updated.state,
        encounter_count: updated.encounter_count,
        production_count: updated.production_count,
        correct_production_count: updated.correct_production_count,
        sessions_with_production: updated.sessions_with_production,
        last_encounter: updated.last_encounter,
        last_production: updated.last_production,
        added_at: updated.$createdAt,
    }
}

const deleteTerm = async (
    databases: Databases,
    userId: string,
    termId: string
) => {

    const doc = await repository.findById(
        databases,
        termId
    ).catch(() => null)

    if (!doc) {
        throw ERRORS.NotFound('Term')
    }

    if (doc.user_id !== userId) {
        throw ERRORS.Forbidden('Only the owner can delete this term')
    }

    // Cascade delete: events and transitions first, then the term
    await repository.removeEventsByVaultId(databases, termId)
    await repository.removeTransitionsByVaultId(databases, termId)
    await repository.remove(databases, termId)
}

export {
    getAllTerms,
    getTermById,
    addTerm,
    updateTerm,
    deleteTerm
}
