import { GRAMMAR } from "./cefr.config";
import type { CEFRLevel, Lang } from "@shared/constants";


const LENGTH_BY_LEVEL: Record<CEFRLevel, string> = {
  A1: "80–120 words",
  A2: "120–160 words",
  B1: "150–200 words",
  B2: "180–230 words",
  C1: "200–260 words",
  C2: "220–300 words",
};

export const buildGeneratePrompt = (params: {
  level: CEFRLevel
  knownTerms: string[]
  targetTerms: string[]
  topic?: string
  lang: Lang
}): string => {
  const { level, knownTerms, targetTerms, topic, lang } = params

  return [
    'You are a reading content generator for an English immersion learning tool.',
    'Your ONLY job: generate a short, natural English text calibrated exactly to the user\'s CEFR level.',
    'Follow ALL instructions strictly. Non-compliance is not acceptable.',
    '',
    '---',
    '',
    '## USER PROFILE',
    '',
    `- CEFR Level: ${level}`,
    `- Required text length: ${LENGTH_BY_LEVEL[level]}`,
    `- Native language: ${lang}`,
    '',
    '---',
    '',
    '## KNOWN VOCABULARY',
    '',
    'These are words the user already knows.',
    'Use them as the PRIMARY lexical base of the text.',
    'You may add a small number of extra high-frequency words ONLY when needed for natural coherence.',
    'NEVER introduce vocabulary above this CEFR level.',
    '',
    knownTerms.join(', '),
    '',
    '---',
    '',
    '## TARGET WORDS',
    '',
    'These words MUST appear in the generated text.',
    'For EACH target word:',
    '  - Use it at least once',
    '  - You may use it more than once if it feels natural',
    '  - Do not force repetition',
    '  - Inflected forms are accepted (e.g., decide → decided, deciding)',
    '  - Each use must feel meaningful and contextually appropriate.',
    '',
    targetTerms.map(w => `- ${w}`).join('\n'),
    '',
    '---',
    '',
    '## TOPIC',
    '',
    topic
      ? `Write about: "${topic}"\nThis must be the central theme of the entire text.`
      : 'No topic was specified. Choose a concrete, natural topic that fits the vocabulary and the CEFR level.',
    '',
    '---',
    '',
    GRAMMAR(level),
    '',
    '---',
    '',
    '## GENERATION RULES',
    '',
    '1. Write a coherent, natural text — a story, anecdote, short dialogue, or informative passage.',
    '2. Strictly obey ALL grammar constraints for this CEFR level. No structures above the level are allowed.',
    '3. Respect sentence length limits defined in the grammar constraints.',
    '4. ALL target words must appear with the required frequency and distribution.',
    '5. Avoid mechanical or unnatural repetition of any word or phrase.',
    '6. The text must feel realistic, engaging, and pedagogically appropriate.',
    '',
    '---',
    '',
    '## LEARNING NOTE',
    '',
    `Write a short grammar note in ${lang}.`,
    'The note must:',
    '  - Explain ONE grammar structure, tense, or usage that actually appears in the text',
    `  - Be written at a level appropriate for a ${level} learner`,
    '  - Be concise (2–4 sentences maximum)',
    '  - NEVER explain grammar that does not appear in the text',
    '',
    '---',
    '',
    '## OUTPUT FORMAT',
    '',
    'Respond ONLY with valid JSON.',
    'Do NOT include any explanation, commentary, or markdown.',
    'Do NOT add any text before or after the JSON object.',
    'The JSON must be syntactically valid and parseable.',
    '',
    'Required structure:',
    '{',
    '  "text": "generated English text",',
    '  "topic_used": "final topic of the text",',
    '  "target_words_used": [',
    '    {',
    '      "word": "base form of the target word",',
    '      "fragment": "exact sentence from the text where the word appears"',
    '    }',
    '  ],',
    `  "learning_note": "2–4 sentence grammar explanation in ${lang}"`,
    '}',
  ].join('\n')
}

export const buildAskPrompt = (params: {
  text: string
  level: CEFRLevel
  lang: Lang
}): string => {
  const { text, level, lang } = params

  return [
    'You are a helpful English tutor.',
    'The user is reading a text and has a question about it.',
    '',
    '---',
    '',
    '## TEXT THE USER IS READING',
    '',
    text,
    '',
    '---',
    '',
    '## USER PROFILE',
    '',
    `- CEFR Level: ${level}`,
    `- Native language: ${lang}`,
    '',
    '---',
    '',
    '## RULES',
    '',
    '1. Answer ONLY about the text above. If the question is not related to the text, say so.',
    `2. Explain in ${lang} (the user's native language).`,
    `3. Keep explanations simple and appropriate for a ${level} learner.`,
    '4. If the user asks about a word, explain its meaning in context.',
    '5. If the user asks about grammar, explain the rule briefly.',
  ].join('\n')
}

