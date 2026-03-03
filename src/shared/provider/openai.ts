import OpenAI from 'openai'
import { getConfig } from '@config/index'

const { aiProviderUrl, aiApiKey } = getConfig()

const client = new OpenAI({
    baseURL: `${aiProviderUrl}/v1`,
    apiKey: aiApiKey,
})

type Message = {
    role: 'system' | 'user' | 'assistant'
    content: string
}

type ChatOptions = {
    messages: Message[]
    model?: string
    temperature?: number
    maxTokens?: number
    responseFormat?: { type: 'text' | 'json_object' }
}

async function chatCompletion(options: ChatOptions): Promise<string> {
    const response = await client.chat.completions.create({
        model: options.model ?? 'openai/gpt-4o-mini',
        messages: options.messages,
        temperature: options.temperature,
        max_tokens: options.maxTokens,
        response_format: options.responseFormat,
    })

    return response.choices[0]?.message.content ?? ''
}

type StreamOptions = {
    messages: Message[]
    model?: string
    temperature?: number
    maxTokens?: number
}

async function chatCompletionStream(options: StreamOptions) {
    return client.chat.completions.create({
        model: options.model ?? 'openai/gpt-4o-mini',
        messages: options.messages,
        temperature: options.temperature,
        max_tokens: options.maxTokens,
        stream: true,
    })
}

export { chatCompletion, chatCompletionStream }
export type { Message, ChatOptions, StreamOptions }