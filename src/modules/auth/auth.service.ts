import { ID } from 'node-appwrite'

import type { RegisterRequest, LoginRequest } from './auth.types'
import { createAdminClient, createSessionClient } from '@shared/database/appwrite'
import { create as createPreferences } from '../preferences/preferences.repository'
import { ERRORS, AppBackendError } from '@shared/errors'

const register = async (request: RegisterRequest) => {

    const { name, email, password } = request
    const { account, users, databases } = createAdminClient()

    try {
        const user = await users.create(
            ID.unique(),
            email,
            undefined,
            password,
            name
        )
        await createPreferences(
            databases,
            user.$id
        )
        const session = await account.createEmailPasswordSession(
            email,
            password
        )
        return session
    } catch (error: any) {
        if (error?.type === 'user_already_exists') {
            throw ERRORS.ResourceAlreadyExists('User')
        }
        throw AppBackendError.fromError(error)
    }
}

const login = async (request: LoginRequest) => {

    const { email, password } = request
    const { account } = createAdminClient()

    try {
        const session = await account.createEmailPasswordSession(
            email,
            password
        )
        return session
    } catch (error: any) {
        if (error?.code === 401) {
            throw ERRORS.Unauthorized('Invalid email or password')
        }
        throw AppBackendError.fromError(error)
    }
}

const logout = async (sessionToken: string) => {
    const { account } = createSessionClient(sessionToken)
    await account.deleteSession('current')
}

export {
    register,
    login,
    logout
}