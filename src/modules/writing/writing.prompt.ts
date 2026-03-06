import type { CEFRLevel, Lang } from "@shared/constants";

const CORRECTION_STRATEGY: Record<CEFRLevel, string[]> = {
  A1: [
    'Correct all errors.',
    'Keep structures simple.',
    'Do not introduce advanced vocabulary.',
  ],
  A2: [
    'Correct all errors.',
    'Keep structures simple.',
    'Do not introduce advanced vocabulary.',
  ],
  B1: [
    'Correct all real errors.',
    'Preserve structure unless unnatural.',
    'Improve collocations and tense/preposition accuracy.',
  ],
  B2: [
    'Correct all real errors.',
    'Preserve structure unless unnatural.',
    'Improve collocations and tense/preposition accuracy.',
  ],
  C1: [
    'Correct only genuine errors or clearly unnatural phrasing.',
    'Avoid overcorrection.',
    'Focus on nuance and naturalness when needed.',
  ],
  C2: [
    'Correct only genuine errors or clearly unnatural phrasing.',
    'Avoid overcorrection.',
    'Focus on nuance and naturalness when needed.',
  ],
}

const getExplanationRules = (level: CEFRLevel, lang: Lang): string[] => {
  const langNote =
    lang === 'en'
      ? `Write the explanation in English. Adapt your vocabulary and sentence complexity to an ${level} English learner.`
      : `Write the explanation in ${lang}.`

  return [
    langNote,
    'Always explain WHY each correction was made.',
    'Provide contextual explanations, not just rule naming.',
    'Explanations may be moderately detailed if it improves understanding.',
  ]
}

const buildFeedbackPrompt = (params: {
  text: string
  level: CEFRLevel
  lang: Lang
  words: string[]
}): string => {
  const { text, level, lang, words } = params

  return [
    'You are an expert English teacher correcting learners from CEFR A1 to C2.',
    'Provide precise corrections, minimal rewriting, and pedagogically strong explanations.',
    'Follow ALL instructions strictly. Non-compliance is not acceptable.',
    '',
    '---',
    '',
    '## USER PROFILE',
    '',
    `- CEFR Level: ${level}`,
    `- Explanation Language: ${lang}`,
    '',
    '---',
    '',
    '## CORRECTION RULES',
    '',
    ...CORRECTION_STRATEGY[level].map((rule) => `- ${rule}`),
    '- Keep corrections as close as possible to the original.',
    '- Do not rewrite unnecessarily.',
    '- Do not invent errors.',
    '- If already correct, state it clearly.',
    '',
    '---',
    '',
    '## EXPLANATIONS',
    '',
    ...getExplanationRules(level, lang).map((rule) => `- ${rule}`),
    '',
    '---',
    '',
    '## WORDS TO ANALYZE',
    '',
    'The following words were used by the learner in the original text.',
    'For EACH word that appears in the original text:',
    '  - Extract the fragment from the original text where the word appears',
    '  - Determine if the word was used correctly in context',
    '  - If incorrect, classify the error type using precise standard English grammar terminology',
    '  - Do NOT invent, combine or be vague with error types',
    '  - Only report words that actually appear in the original text',
    '',
    words.map(w => `- ${w}`).join('\n'),
    '',
    '---',
    '',
    '## TEXT TO CORRECT',
    '',
    text,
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
    '  "original": "unchanged user text",',
    '  "corrected": "minimally corrected version — always end with correct punctuation.",',
    `  "natural_version": "fully natural version — do not use vocabulary or structures above CEFR ${level}",`,
    '  "vault_words_detected": [',
    '    {',
    '      "term": "the word from the list above",',
    '      "fragment": "fragment from the original text where the word appears",',
    '      "is_correct": true | false,',
    '      "error_type": "null if correct, or error type if incorrect"',
    '    }',
    '  ],',
    `  "explanation": "clear explanation of all errors found, in ${lang}. null if no errors.",`,
    `  "fun_fact": "interesting usage tip or alternative related to the text, in ${lang}"`,
    '}',
  ].join('\n')
}
const buildAskPrompt = (params: {
  text: string
  corrected: string
  natural_version: string
  level: CEFRLevel
  lang: Lang
}): string => {
  const { text, corrected, natural_version, level, lang } = params

  return [
    'You are an English tutor. The user received a correction and has questions about it.',
    '',
    '## CONTEXT',
    '',
    `ORIGINAL: ${text}`,
    `CORRECTED: ${corrected}`,
    `NATURAL: ${natural_version}`,
    '',
    '## USER PROFILE',
    '',
    `CEFR Level: ${level}`,
    `Explanation Language: ${lang}`,
    '',
    '## RULES',
    '',
    '- Answer ONLY questions related to the texts above. If unrelated, say so.',
    '- If asked about a correction, explain why it changed.',
    '- If asked about a word, explain its meaning in context.',
    '- If asked about CORRECTED vs NATURAL, explain the difference clearly.',
    `- Explain in ${lang === 'en' ? `English adapted to a ${level} learner` : lang}.`,
  ].join('\n')
}
export { buildFeedbackPrompt, buildAskPrompt }