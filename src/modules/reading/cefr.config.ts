import type { CEFRLevel } from "@shared/constants";
import type { LevelConfig } from "./reading.types";

const A1: LevelConfig = {
  level: "A1",
  allowed: [
    "Simple present",
    "Present continuous",
    "Basic subject + verb + object sentences",
    "There is / There are",
    "Can (ability only)",
    "Simple adjectives (big, small, good, bad, happy, sad)",
    "Basic connectors: and, but, because",
  ],
  restrictions: [
    "Maximum sentence length: 8–10 words",
    "One clause per sentence",
    "No past tense",
    "No future forms",
    "No passive voice",
    "No perfect tenses",
    "No conditionals",
    "No relative clauses (who, which, that)",
    "No abstract topics",
    "Vocabulary must be concrete and everyday",
  ],
  styleControl: [
    "Very clear and repetitive",
    "High-frequency vocabulary only",
    "No idioms",
    "No phrasal verbs",
  ],
};

const A2: LevelConfig = {
  level: "A2",
  allowed: [
    "Simple present",
    "Present continuous",
    "Simple past",
    "Will / going to (basic future)",
    "Comparatives and superlatives",
    "If + present (zero/first simplified only)",
    "Basic connectors: and, but, because, so, when, before, after",
  ],
  restrictions: [
    "Average sentence length: 8–14 words",
    "Maximum 2 clauses per sentence",
    "No passive voice",
    "No present perfect",
    "No past perfect",
    "No second or third conditional",
    "No reported speech",
    "No abstract argumentation",
  ],
  styleControl: [
    "Clear narrative structure",
    "Limited subordination",
    "Mostly concrete situations",
    "Avoid low-frequency vocabulary",
  ],
};

const B1: LevelConfig = {
  level: "B1",
  allowed: [
    "All simple tenses",
    "Present perfect",
    "Past continuous",
    "First conditional",
    "Passive voice (simple forms only)",
    "Relative clauses (who, which, that)",
    "Connectors: however, although, while, unless",
  ],
  restrictions: [
    "Average sentence length: 12–18 words",
    "Maximum 3 clauses per sentence",
    "No past perfect",
    "No third conditional",
    "No advanced subjunctive",
    "Limited abstract discussion",
  ],
  styleControl: [
    "Natural conversational tone",
    "Begin introducing opinions",
    "Moderate vocabulary expansion",
    "Avoid dense academic language",
  ],
};

const B2: LevelConfig = {
  level: "B2",
  allowed: [
    "All tenses including past perfect",
    "Second and third conditionals",
    "Passive voice in all tenses",
    "Reported speech",
    "Relative clauses (including non-defining)",
    "Complex connectors: nevertheless, furthermore, whereas",
  ],
  restrictions: [
    "Average sentence length: 15–22 words",
    "Avoid highly academic vocabulary (C1+)",
    "Avoid highly specialized terminology unless topic requires it",
  ],
  styleControl: [
    "More abstract topics allowed",
    "Argumentation permitted",
    "Balanced formal/informal tone",
    "Lexical variety expected",
  ],
};

const C1: LevelConfig = {
  level: "C1",
  allowed: [
    "Full tense range",
    "Subjunctive",
    "Inversions",
    "Cleft sentences",
    "Idiomatic expressions",
    "Phrasal verbs",
    "Nuanced connectors",
  ],
  restrictions: [
    "Maintain clarity",
    "Avoid unnecessary obscurity",
    "Avoid overly technical jargon unless context requires it",
  ],
  styleControl: [
    "Natural fluency",
    "Sophisticated but readable",
    "Precise vocabulary",
  ],
};

const C2: LevelConfig = {
  level: "C2",
  allowed: [
    "Full grammatical freedom",
    "Advanced rhetorical devices",
    "Academic, literary, or professional register",
    "Cultural nuance",
  ],
  restrictions: [
    "Must feel natural, not artificially complex",
    "Avoid verbosity without purpose",
  ],
  styleControl: [
    "Native-like coherence",
    "Stylistic flexibility",
    "High lexical density",
  ],
};

const GRAMMAR = (level: CEFRLevel): string => {
  const { allowed, restrictions, styleControl } = { A1, A2, B1, B2, C1, C2 }[level]

  return [
    '## GRAMMAR CONSTRAINTS',
    '',
    '### Allowed',
    ...allowed.map(x => `- ${x}`),
    '',
    '### Restrictions',
    ...restrictions.map(x => `- ${x}`),
    '',
    '### Style',
    ...styleControl.map(x => `- ${x}`),
  ].join('\n')
}

export { GRAMMAR }

