export const tokenize = (text: string): string[] => {
    const words = text
        .toLowerCase()
        .replace(/[^a-z\s'-]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 1)

    return [...new Set(words)]
}