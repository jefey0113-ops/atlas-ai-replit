/**
 * BeautySocialProofEngine.ts
 *
 * Provides dynamic, concern-specific social proof snippets that are woven
 * into the conversation at the right moment.  Every snippet is treated as a
 * decision signal — shown only when the relevant concern has been confirmed.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SocialProofSnippet {
  stat: string;      // headline statistic or quote
  source: string;    // attribution (survey, study, etc.)
  cta: string;       // contextual call-to-action
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const SOCIAL_PROOF_BY_CONCERN: Record<string, SocialProofSnippet[]> = {
  acne: [
    {
      stat: "85% of acne-prone customers who followed a targeted routine saw clearer skin within 6 weeks.",
      source: "Atlas AI Beauty Survey 2024 (n = 1,240)",
      cta: "Want to see the exact 3-step routine that worked for them?",
    },
    {
      stat: "Over 4,200 five-star reviews mention reduced breakouts after switching to a salicylic-acid cleanser.",
      source: "Atlas AI product review analysis",
      cta: "I can shortlist the top-rated options for your skin type.",
    },
  ],
  pigmentation: [
    {
      stat: "92% of users with hyperpigmentation reported visible fading in under 8 weeks with a Vitamin C serum.",
      source: "Atlas AI Beauty Survey 2024 (n = 980)",
      cta: "Shall I recommend a brightening routine tailored for you?",
    },
    {
      stat: "Niacinamide is the #1 ingredient recommended by skincare enthusiasts for uneven skin tone.",
      source: "Atlas AI trend report Q1 2025",
      cta: "I can include it in your personalised product list.",
    },
  ],
  aging: [
    {
      stat: "78% of customers using a retinol-based routine noticed firmer skin in 12 weeks.",
      source: "Atlas AI Beauty Survey 2024 (n = 1,560)",
      cta: "Ready to build your anti-aging starter kit?",
    },
    {
      stat: "Peptide moisturisers are the fastest-growing anti-aging category, up 67% YoY.",
      source: "Atlas AI market data 2025",
      cta: "I can match you with the best peptide formula for your skin.",
    },
  ],
  sensitivity: [
    {
      stat: "90% of users with sensitive skin reported less redness after switching to fragrance-free formulas.",
      source: "Atlas AI Beauty Survey 2024 (n = 820)",
      cta: "Want me to filter recommendations to fragrance-free only?",
    },
    {
      stat: "Centella Asiatica (Cica) is rated #1 by 3,800+ reviewers for calming reactive skin.",
      source: "Atlas AI review aggregation",
      cta: "Shall I add Cica-based products to your routine?",
    },
  ],
};

const GENERIC_PROOF: SocialProofSnippet = {
  stat: "9 out of 10 Atlas AI users found their perfect skincare routine in under 5 minutes.",
  source: "Atlas AI user study 2024",
  cta: "Let's keep going — you're almost at your personalised recommendation!",
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Return a concern-specific social proof snippet.
 * Falls back to a generic snippet when the concern is unknown.
 *
 * @param concern  - Concern label from detectSkinConcern (acne | pigmentation | aging | sensitivity)
 * @param index    - Rotate through available snippets (defaults to 0)
 */
export function getSocialProof(
  concern: string | null,
  index = 0
): SocialProofSnippet {
  if (!concern) return GENERIC_PROOF;

  const snippets = SOCIAL_PROOF_BY_CONCERN[concern];
  if (!snippets || snippets.length === 0) return GENERIC_PROOF;

  return snippets[index % snippets.length];
}

/**
 * Format a snippet into a short conversational string suitable for
 * embedding directly in an AI message.
 */
export function formatSocialProof(snippet: SocialProofSnippet): string {
  return `📊 *${snippet.stat}* (${snippet.source})\n\n${snippet.cta}`;
}
