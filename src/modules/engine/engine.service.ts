import { Databases } from "node-appwrite"
import { ProcessEncountersPayload, ProcessProductionsPayload, VaultCounters } from "./engine.types"
import type { EventFilters } from "./engine.types"
import type { PaginationParams } from "@shared/utils/pagination"
import { buildOffset, buildPaginatedResponse } from "@shared/utils/pagination"
import { ERRORS } from "@shared/errors"
import type { VaultState } from "@modules/vault/vault.types"
import * as vaultRepository from '../vault/vault.repository'
import * as engineRepository from './engine.repository'
import { logger } from "@shared/monitoring"

const processEncounters = async (
    databases: Databases,
    payload: ProcessEncountersPayload
): Promise<void> => {

    const { user_id, module, words } = payload

    for (const word of words) {
        try {

            const vault = await vaultRepository.findById(
                databases,
                word.vault_id
            )

            if (vault.user_id !== user_id) {
                logger.warn({ vault_id: word.vault_id, user_id }, 'engine: ownership mismatch, skipping')
                continue
            }

            const newEncounterCount = vault.encounter_count + 1

            await vaultRepository.update(
                databases,
                word.vault_id,
                {
                    encounter_count: newEncounterCount,
                    last_encounter: new Date().toISOString(),
                }
            )

            await engineRepository.createEvent(databases, {
                user_id,
                vault_id: word.vault_id,
                type: 'encounter',
                module,
                fragment: word.fragment,
                is_correct: null,
                error_type: null,
            })

            const newState = await evaluateTransition(
                databases,
                user_id,
                word.vault_id,
                vault.state,
                {
                    encounter_count: newEncounterCount,
                    production_count: vault.production_count,
                    correct_production_count: vault.correct_production_count,
                    sessions_with_production: vault.sessions_with_production,
                }
            )

            if (newState) {
                await vaultRepository.update(
                    databases,
                    word.vault_id,
                    { state: newState }
                )
                await engineRepository.createTransition(databases, {
                    user_id,
                    vault_id: word.vault_id,
                    from_state: vault.state,
                    to_state: newState,
                })
            }
        } catch (e) {
            logger.error({ vault_id: word.vault_id, error: e }, 'engine: error processing encounter')
        }
    }
}

const processProductions = async (
    databases: Databases,
    payload: ProcessProductionsPayload
): Promise<void> => {
    const { user_id, module, session_id, words } = payload

    for (const word of words) {
        try {
            const vault = await vaultRepository.findById(
                databases,
                word.vault_id
            )

            if (vault.user_id !== user_id) {
                logger.warn({ vault_id: word.vault_id, user_id }, 'engine: ownership mismatch, skipping')
                continue
            }

            const newProductionCount = vault.production_count + 1

            let newCorrectCount = vault.correct_production_count
            if (word.is_correct) {
                newCorrectCount += 1
            }

            await vaultRepository.update(
                databases,
                word.vault_id,
                {
                    production_count: newProductionCount,
                    correct_production_count: newCorrectCount,
                    last_production: new Date().toISOString(),
                }
            )

            await engineRepository.createEvent(databases, {
                user_id,
                vault_id: word.vault_id,
                type: 'production',
                module,
                fragment: word.fragment,
                is_correct: word.is_correct,
                error_type: word.error_type,
            })

            // TODO: sessions_with_production
            // Incrementar sessions_with_production solo si esta palabra NO fue producida
            // en esta misma sesión. Requiere consultar vault_events para verificar si ya
            // existe un evento con este vault_id + session_id + type "production".
            // El session_id viene del módulo de Writing/Journal — su origen depende de
            // cómo se implemente la integración con la IA (puede ser el thread/conversation ID
            // de la API de IA, o un ID generado por el backend).

            const newState = await evaluateTransition(
                databases,
                user_id,
                word.vault_id,
                vault.state,
                {
                    encounter_count: vault.encounter_count,
                    production_count: newProductionCount,
                    correct_production_count: newCorrectCount,
                    sessions_with_production: vault.sessions_with_production,
                }
            )

            if (newState) {
                await vaultRepository.update(
                    databases,
                    word.vault_id,
                    { state: newState }
                )
                await engineRepository.createTransition(
                    databases,
                    {
                        user_id,
                        vault_id: word.vault_id,
                        from_state: vault.state,
                        to_state: newState,
                    }
                )
            }

        } catch (e) {
            logger.error({ vault_id: word.vault_id, error: e }, 'engine: error processing production')
        }
    }
}

const evaluateTransition = async (
    databases: Databases,
    userId: string,
    vaultId: string,
    currentState: VaultState,
    counters: VaultCounters
): Promise<VaultState | null> => {

    switch (currentState) {

        case 'New':
            if (counters.encounter_count >= 1) {
                return 'Receptive'
            }
            break

        case 'Receptive':
            if (counters.production_count >= 1) {
                return 'Emerging'
            }
            break

        case 'Emerging':
            if (counters.correct_production_count >= 3) {
                if (counters.sessions_with_production >= 2) {
                    return 'Active'
                }
            }
            break

        case 'Active':
            if (
                counters.correct_production_count >= 7 &&
                counters.sessions_with_production >= 4
            ) {

                const lastThree = await engineRepository.getLastThreeProductions(
                    databases,
                    userId,
                    vaultId
                )

                if (
                    lastThree.length === 3 &&
                    lastThree.every(e => e.is_correct)
                ) {
                    return 'Acquired'
                }

            }
            break
    }

    return null
}

const getAllEvents = async (
    databases: Databases,
    userId: string,
    filters: EventFilters,
    params: PaginationParams
) => {
    const offset = buildOffset(params)

    const result = await engineRepository.findAllEvents(
        databases,
        userId,
        filters,
        params.per_page,
        offset
    )

    const events = result.documents.map(doc => ({
        id: doc.$id,
        vault_id: doc.vault_id,
        type: doc.type,
        module: doc.module,
        fragment: doc.fragment,
        is_correct: doc.is_correct,
        error_type: doc.error_type,
        created_at: doc.$createdAt,
    }))

    return buildPaginatedResponse(events, result.total, params)
}

const getEventById = async (
    databases: Databases,
    userId: string,
    eventId: string
) => {
    const doc = await engineRepository.findEventById(
        databases,
        eventId
    ).catch(() => null)

    if (!doc) {
        throw ERRORS.NotFound('Event')
    }

    if (doc.user_id !== userId) {
        throw ERRORS.Forbidden('Only the owner can view this event')
    }

    return {
        id: doc.$id,
        vault_id: doc.vault_id,
        type: doc.type,
        module: doc.module,
        fragment: doc.fragment,
        is_correct: doc.is_correct,
        error_type: doc.error_type,
        created_at: doc.$createdAt,
    }
}

export {
    processEncounters,
    processProductions,
    getAllEvents,
    getEventById
}