/**
 * skinDiagnosisFlow.ts
 *
 * Decision-Driven skin analysis using a weighted keyword scoring system.
 * Every keyword match is a decision signal; negation phrases cancel signals.
 * Returns concern/skinType alongside a confidence score (0–1).
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface DiagnosisResult {
  concern: string | null;
  skinType: string | null;
  concernConfidence: number;
  skinTypeConfidence: number;
}

interface ScoredCategory {
  label: string;
  score: number;
}

// ---------------------------------------------------------------------------
// Keyword definitions
// Weight > 0  →  positive signal
// Weight < 0  →  negative signal (applied when phrase is found negated)
// ---------------------------------------------------------------------------

const CONCERN_KEYWORDS: Record<string, Array<{ phrase: string; weight: number }>> = {
  acne: [
    { phrase: "acne", weight: 3 },
    { phrase: "pimple", weight: 2 },
    { phrase: "pimples", weight: 2 },
    { phrase: "breakout", weight: 2 },
    { phrase: "breakouts", weight: 2 },
    { phrase: "zit", weight: 2 },
    { phrase: "zits", weight: 2 },
    { phrase: "clogged pore", weight: 2 },
    { phrase: "clogged pores", weight: 2 },
    { phrase: "blemish", weight: 1 },
    { phrase: "blemishes", weight: 1 },
  ],
  pigmentation: [
    { phrase: "dark spot", weight: 3 },
    { phrase: "dark spots", weight: 3 },
    { phrase: "pigmentation", weight: 3 },
    { phrase: "hyperpigmentation", weight: 3 },
    { phrase: "melasma", weight: 3 },
    { phrase: "uneven skin tone", weight: 2 },
    { phrase: "discoloration", weight: 2 },
    { phrase: "sun spot", weight: 2 },
    { phrase: "sun spots", weight: 2 },
  ],
  aging: [
    { phrase: "wrinkle", weight: 3 },
    { phrase: "wrinkles", weight: 3 },
    { phrase: "aging", weight: 3 },
    { phrase: "ageing", weight: 3 },
    { phrase: "fine line", weight: 2 },
    { phrase: "fine lines", weight: 2 },
    { phrase: "sagging", weight: 2 },
    { phrase: "loss of elasticity", weight: 2 },
    { phrase: "crow's feet", weight: 2 },
  ],
  sensitivity: [
    { phrase: "sensitive", weight: 2 },
    { phrase: "redness", weight: 2 },
    { phrase: "irritation", weight: 2 },
    { phrase: "burning", weight: 2 },
    { phrase: "rosacea", weight: 3 },
    { phrase: "eczema", weight: 3 },
    { phrase: "itchy", weight: 1 },
    { phrase: "reactive skin", weight: 2 },
  ],
};

const SKIN_TYPE_KEYWORDS: Record<string, Array<{ phrase: string; weight: number }>> = {
  oily: [
    { phrase: "oily", weight: 3 },
    { phrase: "greasy", weight: 2 },
    { phrase: "shiny skin", weight: 2 },
    { phrase: "excess oil", weight: 2 },
    { phrase: "enlarged pores", weight: 1 },
  ],
  dry: [
    { phrase: "dry", weight: 3 },
    { phrase: "flaky", weight: 2 },
    { phrase: "tight skin", weight: 2 },
    { phrase: "dehydrated", weight: 2 },
    { phrase: "rough skin", weight: 1 },
    { phrase: "peeling", weight: 1 },
  ],
  combination: [
    { phrase: "combination", weight: 3 },
    { phrase: "t-zone", weight: 2 },
    { phrase: "oily in some areas", weight: 2 },
    { phrase: "dry in some areas", weight: 2 },
  ],
  sensitive: [
    { phrase: "sensitive skin", weight: 3 },
    { phrase: "very sensitive", weight: 3 },
    { phrase: "skin reacts easily", weight: 2 },
    { phrase: "easily irritated", weight: 2 },
  ],
};

// Patterns that negate the immediately following or surrounding keyword.
const NEGATION_PATTERNS = [
  /\bnot\s+/i,
  /\bno\s+/i,
  /\bwithout\s+/i,
  /\bnever\s+/i,
  /\bdon't\s+have\s+/i,
  /\bdo\s+not\s+have\s+/i,
  /\bdon't\s+get\s+/i,
  /\bdo\s+not\s+get\s+/i,
  /\bnot\s+really\s+/i,
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns true when the phrase appears in `text` preceded by a negation within
 * 30 characters, signalling the user is *denying* the trait.
 */
function isNegated(text: string, phrase: string): boolean {
  const idx = text.indexOf(phrase);
  if (idx === -1) return false;
  const prefix = text.slice(Math.max(0, idx - 30), idx);
  return NEGATION_PATTERNS.some((pattern) => pattern.test(prefix));
}

/**
 * Score `text` against a keyword map and return the best-matching label
 * together with its normalised confidence (0–1).
 */
function scoreCategories(
  text: string,
  keywordMap: Record<string, Array<{ phrase: string; weight: number }>>
): { label: string | null; confidence: number } {
  const lower = text.toLowerCase();
  const scores: ScoredCategory[] = [];

  for (const [label, keywords] of Object.entries(keywordMap)) {
    let raw = 0;
    let maxPossible = 0;

    for (const { phrase, weight } of keywords) {
      maxPossible += weight;
      if (lower.includes(phrase)) {
        if (isNegated(lower, phrase)) {
          // Negated match penalises this category.
          raw -= weight * 0.5;
        } else {
          raw += weight;
        }
      }
    }

    scores.push({ label, score: Math.max(0, raw) / maxPossible });
  }

  // Pick winner.
  scores.sort((a, b) => b.score - a.score);
  const winner = scores[0];
  return {
    label: winner && winner.score > 0 ? winner.label : null,
    confidence: winner ? winner.score : 0,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Analyse free-form user text and return a structured diagnosis with
 * confidence scores for each dimension.
 *
 * Confidence < 0.6 is treated as "ambiguous" by the conversation engine,
 * which will then trigger a validation follow-up question.
 */
export function detectSkinConcern(text: string): DiagnosisResult {
  const { label: concern, confidence: concernConfidence } = scoreCategories(
    text,
    CONCERN_KEYWORDS
  );
  const { label: skinType, confidence: skinTypeConfidence } = scoreCategories(
    text,
    SKIN_TYPE_KEYWORDS
  );

  return {
    concern,
    skinType,
    concernConfidence,
    skinTypeConfidence,
  };
}
