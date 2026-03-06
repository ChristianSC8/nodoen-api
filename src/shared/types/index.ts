import { CEFRLevel, Lang } from '@shared/constants'
import type {
    Account,
    Databases,
    Storage,
    Models
} from 'node-appwrite'

export type AppContext = {
    Variables: {
        account: Account
        databases: Databases
        storage: Storage
        user: Models.User<Models.Preferences>
    }
}

export type Message = {
    role: 'user' | 'assistant'
    content: string
}

export type Session = {
    text: string
    level: CEFRLevel
    lang: Lang
    messages: Message[]
}

export type WritingSession = {
    text: string
    corrected: string
    natural_version: string
    level: CEFRLevel
    lang: Lang
    messages: Message[]
}
