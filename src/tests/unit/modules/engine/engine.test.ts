import { describe, it, expect, mock, beforeEach } from 'bun:test'
import type { ProcessEncountersPayload } from '@modules/engine/engine.types'

// --- Mocks ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockFindByIdFn = mock((_db: any, _id: any) => Promise.resolve({} as any))
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockUpdate = mock((_db: any, _id: any, _data: any) => Promise.resolve({} as any))
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockCreateEvent = mock((_db: any, _data: any) => Promise.resolve())
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockCreateTransition = mock((_db: any, _data: any) => Promise.resolve())

const defaultVaultDoc = {
    $id: 'vault-1',
    user_id: 'user-1',
    term: 'go',
    translation: 'ir',
    state: 'New',
    encounter_count: 0,
    production_count: 0,
    correct_production_count: 0,
    sessions_with_production: 0,
    last_encounter: null,
    last_production: null,
    $createdAt: '2026-01-01T00:00:00.000Z',
}

const setMockVault = (overrides = {}) => {
    mockFindByIdFn.mockImplementation(() =>
        Promise.resolve({ ...defaultVaultDoc, ...overrides })
    )
}

mock.module('@modules/vault/vault.repository', () => ({
    findById: mockFindByIdFn,
    update: mockUpdate,
}))

mock.module('@modules/engine/engine.repository', () => ({
    createEvent: mockCreateEvent,
    createTransition: mockCreateTransition,
}))

mock.module('@shared/monitoring', () => ({
    logger: {
        info: () => {},
        warn: () => {},
        error: () => {},
    },
}))

const { processEncounters } = await import('@modules/engine/engine.service')

const mockDatabases = {} as any

// --- Tests ---

describe('processEncounters', () => {
    beforeEach(() => {
        mockFindByIdFn.mockClear()
        mockUpdate.mockClear()
        mockCreateEvent.mockClear()
        mockCreateTransition.mockClear()
        setMockVault()
    })

    it('should update counters and create event', async () => {
        const payload: ProcessEncountersPayload = {
            user_id: 'user-1',
            module: 'reading',
            words: [{ vault_id: 'vault-1', fragment: 'I usually go to the park' }],
        }

        await processEncounters(mockDatabases, payload)

        // counters update + state update (New → Receptive)
        expect(mockUpdate).toHaveBeenCalledTimes(2)
        expect(mockCreateEvent).toHaveBeenCalledTimes(1)

        const eventData = mockCreateEvent.mock.calls[0]![1]
        expect(eventData).toMatchObject({
            user_id: 'user-1',
            vault_id: 'vault-1',
            type: 'encounter',
            module: 'reading',
            fragment: 'I usually go to the park',
            is_correct: null,
            error_type: null,
        })
    })

    it('should transition New → Receptive on first encounter', async () => {
        setMockVault({ state: 'New', encounter_count: 0 })

        const payload: ProcessEncountersPayload = {
            user_id: 'user-1',
            module: 'reading',
            words: [{ vault_id: 'vault-1', fragment: 'I usually go to the park' }],
        }

        await processEncounters(mockDatabases, payload)

        expect(mockUpdate).toHaveBeenCalledTimes(2)

        // First call: counters
        const countersData = mockUpdate.mock.calls[0]![2]
        expect(countersData).toMatchObject({ encounter_count: 1 })

        // Second call: state
        const stateData = mockUpdate.mock.calls[1]![2]
        expect(stateData).toMatchObject({ state: 'Receptive' })

        expect(mockCreateTransition).toHaveBeenCalledTimes(1)
        const transitionData = mockCreateTransition.mock.calls[0]![1]
        expect(transitionData).toMatchObject({
            user_id: 'user-1',
            vault_id: 'vault-1',
            from_state: 'New',
            to_state: 'Receptive',
        })
    })

    it('should NOT transition if state is already Receptive', async () => {
        setMockVault({ state: 'Receptive', encounter_count: 3 })

        const payload: ProcessEncountersPayload = {
            user_id: 'user-1',
            module: 'lyrics',
            words: [{ vault_id: 'vault-1', fragment: 'Let her go' }],
        }

        await processEncounters(mockDatabases, payload)

        expect(mockUpdate).toHaveBeenCalledTimes(1) // only counters
        expect(mockCreateTransition).toHaveBeenCalledTimes(0)
    })

    it('should skip word if ownership does not match', async () => {
        setMockVault({ user_id: 'other-user' })

        const payload: ProcessEncountersPayload = {
            user_id: 'user-1',
            module: 'reading',
            words: [{ vault_id: 'vault-1', fragment: 'some text' }],
        }

        await processEncounters(mockDatabases, payload)

        expect(mockUpdate).toHaveBeenCalledTimes(0)
        expect(mockCreateEvent).toHaveBeenCalledTimes(0)
        expect(mockCreateTransition).toHaveBeenCalledTimes(0)
    })

    it('should process multiple words independently', async () => {
        setMockVault({ state: 'Receptive', encounter_count: 5 })

        const payload: ProcessEncountersPayload = {
            user_id: 'user-1',
            module: 'reading',
            words: [
                { vault_id: 'vault-1', fragment: 'I go to school' },
                { vault_id: 'vault-2', fragment: 'She runs fast' },
                { vault_id: 'vault-3', fragment: 'They play music' },
            ],
        }

        await processEncounters(mockDatabases, payload)

        expect(mockFindByIdFn).toHaveBeenCalledTimes(3)
        expect(mockUpdate).toHaveBeenCalledTimes(3)
        expect(mockCreateEvent).toHaveBeenCalledTimes(3)
    })

    it('should continue processing if one word fails', async () => {
        let callCount = 0
        mockFindByIdFn.mockImplementation(() => {
            callCount++
            if (callCount === 2) return Promise.reject(new Error('DB error'))
            return Promise.resolve({
                ...defaultVaultDoc,
                state: 'Receptive',
                encounter_count: 2,
            })
        })

        const payload: ProcessEncountersPayload = {
            user_id: 'user-1',
            module: 'reading',
            words: [
                { vault_id: 'vault-1', fragment: 'word one' },
                { vault_id: 'vault-2', fragment: 'word two' },
                { vault_id: 'vault-3', fragment: 'word three' },
            ],
        }

        await processEncounters(mockDatabases, payload)

        expect(mockUpdate).toHaveBeenCalledTimes(2)
        expect(mockCreateEvent).toHaveBeenCalledTimes(2)
    })
})
