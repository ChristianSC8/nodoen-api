import { Client, Account, Databases, Storage, Users } from 'node-appwrite'
import { getConfig } from '../../config'

const { appwriteEndpoint, appwriteProjectId, appwriteApiKey } = getConfig()

export function createSessionClient(session: string) {
    const client = new Client()
        .setEndpoint(appwriteEndpoint)
        .setProject(appwriteProjectId)
        .setSession(session)

    return {
        get account() {
            return new Account(client)
        },
        get databases() {
            return new Databases(client)
        },
        get storage() {
            return new Storage(client)
        }
    }
}

export function createAdminClient() {
    const client = new Client()
        .setEndpoint(appwriteEndpoint)
        .setProject(appwriteProjectId)
        .setKey(appwriteApiKey)

    return {
        get account() {
            return new Account(client)
        },
        get databases() {
            return new Databases(client)
        },
        get users() {
            return new Users(client)
        }
    }
}
