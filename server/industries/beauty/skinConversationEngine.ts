/**
 * skinConversationEngine.ts
 *
 * Decision-Driven Beauty Conversation Engine.
 *
 * Core principle: "Every Interaction is a Decision Signal."
 * Each user reply is analysed, scored, and appended to a DecisionSignal log
 * before the engine decides on the next conversational step.
 *
 * Flow:
 *   concern_check → skin_type_check → [validation_loop?] → history_check
 *   → social_proof → recommendation
 */

import { detectSkinConcern, DiagnosisResult } from "./skinDiagnosisFlow";
import {
  getSocialProof,
  formatSocialProof,
  SocialProofSnippet,
} from "./BeautySocialProofEngine";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A single piece of evidence collected during the conversation. */
export interface DecisionSignal {
  turn: number;              // which conversational turn produced this signal
  inputText: string;         // raw user text
  field: string;             // which state field was being evaluated
  detectedValue: string | null;
  confidence: number;        // 0–1
  wasAmbiguous: boolean;     // true when confidence < AMBIGUITY_THRESHOLD
}

export type ConversationStep =
  | "concern_check"
  | "skin_type_check"
  | "skin_type_validation"  // validation loop when skin-type confidence is low
  | "history_check"
  | "social_proof"
  | "recommendation"
  | "done";

export interface ConversationState {
  step: ConversationStep;
  turn: number;
  concern: string | null;
  concernConfidence: number;
  skinType: string | null;
  skinTypeConfidence: number;
  skinHistory: string | null;
  socialProofShown: boolean;
  socialProofSnippet: SocialProofSnippet | null;
  validationAttempts: number;       // how many times we've asked the follow-up
  signals: DecisionSignal[];        // every interaction logged here
}

export interface EngineResponse {
  message: string;
  state: ConversationState;
  isComplete: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const AMBIGUITY_THRESHOLD = 0.6;
const MAX_VALIDATION_ATTEMPTS = 2;

// ---------------------------------------------------------------------------
// State factory
// ---------------------------------------------------------------------------

export function createInitialState(): ConversationState {
  return {
    step: "concern_check",
    turn: 0,
    concern: null,
    concernConfidence: 0,
    skinType: null,
    skinTypeConfidence: 0,
    skinHistory: null,
    socialProofShown: false,
    socialProofSnippet: null,
    validationAttempts: 0,
    signals: [],
  };
}

// ---------------------------------------------------------------------------
// Signal logger
// ---------------------------------------------------------------------------

function recordSignal(
  state: ConversationState,
  field: string,
  inputText: string,
  diagnosis: DiagnosisResult
): DecisionSignal {
  const isSkiType = field === "skinType";
  const detectedValue = isSkiType ? diagnosis.skinType : diagnosis.concern;
  const confidence = isSkiType
    ? diagnosis.skinTypeConfidence
    : diagnosis.concernConfidence;

  const signal: DecisionSignal = {
    turn: state.turn,
    inputText,
    field,
    detectedValue,
    confidence,
    wasAmbiguous: confidence < AMBIGUITY_THRESHOLD,
  };

  state.signals.push(signal);
  return signal;
}

// ---------------------------------------------------------------------------
// Step handlers
// ---------------------------------------------------------------------------

function handleConcernCheck(
  userMessage: string,
  state: ConversationState
): EngineResponse {
  const diagnosis = detectSkinConcern(userMessage);
  recordSignal(state, "concern", userMessage, diagnosis);

  if (diagnosis.concern && diagnosis.concernConfidence >= AMBIGUITY_THRESHOLD) {
    state.concern = diagnosis.concern;
    state.concernConfidence = diagnosis.concernConfidence;
    state.step = "skin_type_check";

    return {
      message:
        `Thanks for sharing that — I can see your primary concern is **${diagnosis.concern}** ` +
        `(confidence ${Math.round(diagnosis.concernConfidence * 100)}%).\n\n` +
        `To tailor the best routine for you, could you describe your skin type? ` +
        `For example: oily, dry, combination, or sensitive?`,
      state,
      isComplete: false,
    };
  }

  // Low-confidence / no concern detected — ask to clarify.
  return {
    message:
      "I want to make sure I fully understand your skin situation. " +
      "Could you tell me more about your main skin concern? " +
      "For example, do you experience acne, dark spots, signs of aging, or sensitivity/redness?",
    state,
    isComplete: false,
  };
}

function handleSkinTypeCheck(
  userMessage: string,
  state: ConversationState
): EngineResponse {
  const diagnosis = detectSkinConcern(userMessage);
  const signal = recordSignal(state, "skinType", userMessage, diagnosis);

  state.skinType = diagnosis.skinType;
  state.skinTypeConfidence = diagnosis.skinTypeConfidence;

  // === VALIDATION LOOP ===
  if (signal.wasAmbiguous && state.validationAttempts < MAX_VALIDATION_ATTEMPTS) {
    state.validationAttempts += 1;
    state.step = "skin_type_validation";

    return {
      message:
        `I want to make sure I get this right — your answer gave me a confidence of only ` +
        `${Math.round(diagnosis.skinTypeConfidence * 100)}%, which is a bit low.\n\n` +
        followUpForSkinType(state.concern),
      state,
      isComplete: false,
    };
  }

  // Confidence is sufficient (or we've exhausted validation attempts).
  if (state.skinType) {
    state.step = "history_check";
    return {
      message:
        `Got it — **${state.skinType}** skin noted.\n\n` +
        `Have you tried any treatments or products for your ` +
        `${state.concern ?? "skin concern"} before? ` +
        `What worked, and what didn't?`,
      state,
      isComplete: false,
    };
  }

  // Still no skin type after max validation — move on gracefully.
  state.step = "history_check";
  return {
    message:
      "No worries — I'll keep the recommendations flexible across skin types.\n\n" +
      `Have you tried any products or treatments for your ` +
      `${state.concern ?? "skin concern"} before?`,
    state,
    isComplete: false,
  };
}

function handleSkinTypeValidation(
  userMessage: string,
  state: ConversationState
): EngineResponse {
  // Re-run diagnosis with the clarification answer.
  const diagnosis = detectSkinConcern(userMessage);
  recordSignal(state, "skinType_clarification", userMessage, diagnosis);

  // Accept whatever we get now — even if still low confidence.
  if (diagnosis.skinType) {
    state.skinType = diagnosis.skinType;
    state.skinTypeConfidence = diagnosis.skinTypeConfidence;
  }

  state.step = "history_check";
  const typeStr = state.skinType ? `**${state.skinType}** skin` : "your skin type";

  return {
    message:
      `Thank you for clarifying! I've logged ${typeStr}.\n\n` +
      `Have you tried any treatments or products for your ` +
      `${state.concern ?? "skin concern"} before? ` +
      `What worked, and what didn't?`,
    state,
    isComplete: false,
  };
}

function handleHistoryCheck(
  userMessage: string,
  state: ConversationState
): EngineResponse {
  recordSignal(state, "skinHistory", userMessage, { concern: null, skinType: null, concernConfidence: 0, skinTypeConfidence: 0 });

  state.skinHistory = userMessage;
  state.step = "social_proof";

  // Pull concern-specific social proof as a decision signal.
  const snippet = getSocialProof(state.concern, 0);
  state.socialProofSnippet = snippet;
  state.socialProofShown = true;

  return {
    message:
      `Noted — that's really helpful context.\n\n` +
      formatSocialProof(snippet),
    state,
    isComplete: false,
  };
}

function handleSocialProof(
  _userMessage: string,
  state: ConversationState
): EngineResponse {
  state.step = "recommendation";

  const routineSummary = buildRoutineSummary(state);

  return {
    message:
      `Based on everything you've shared, here is your personalised recommendation:\n\n` +
      routineSummary +
      `\n\nWould you like me to explain any of these steps in more detail?`,
    state,
    isComplete: false,
  };
}

function handleRecommendation(
  _userMessage: string,
  state: ConversationState
): EngineResponse {
  state.step = "done";

  return {
    message:
      "You're all set! Remember — consistency is the key to great skin. " +
      "Come back anytime if you want to refine your routine or have new questions. 💚",
    state,
    isComplete: true,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Context-aware follow-up question for ambiguous skin-type answers. */
function followUpForSkinType(concern: string | null): string {
  switch (concern) {
    case "acne":
      return (
        "When you wake up in the morning, does your T-zone (forehead, nose, chin) " +
        "feel oily or shiny? Or does your skin feel tight and dry? " +
        "This will help me pick the right acne-fighting formula for you."
      );
    case "pigmentation":
      return (
        "Do you notice your skin feels tight or flaky after cleansing (dry/sensitive), " +
        "or does it look shiny a few hours later (oily/combination)? " +
        "This affects which brightening ingredients I recommend."
      );
    case "aging":
      return (
        "As your skin matures, does it tend to be drier and more sensitive, " +
        "or do you still see some shine in the T-zone? " +
        "Anti-aging formulations differ significantly between the two."
      );
    case "sensitivity":
      return (
        "Would you say your skin feels tight and dry most of the time, " +
        "or is the sensitivity on top of oiliness? " +
        "I want to avoid ingredients that could worsen reactivity."
      );
    default:
      return (
        "Could you describe how your skin feels a few hours after washing it " +
        "— does it feel oily/shiny, dry/tight, or somewhere in between?"
      );
  }
}

/** Build a simple routine summary from the collected state. */
function buildRoutineSummary(state: ConversationState): string {
  const lines: string[] = [];

  // Concern-specific steps
  if (state.concern === "acne") {
    lines.push("1. **Cleanser** — Gentle, salicylic acid (BHA) formula, morning & evening.");
    lines.push("2. **Treatment** — Benzoyl peroxide or niacinamide spot treatment at night.");
    lines.push("3. **Moisturiser** — Oil-free, non-comedogenic hydrator.");
    lines.push("4. **SPF** — Broad-spectrum SPF 30+ every morning (essential with BHA).");
  } else if (state.concern === "pigmentation") {
    lines.push("1. **Cleanser** — Mild, pH-balanced cleanser.");
    lines.push("2. **Serum** — Vitamin C (AM) and/or Niacinamide (PM) to brighten.");
    lines.push("3. **Moisturiser** — Hydrating formula with antioxidants.");
    lines.push("4. **SPF** — SPF 50 daily to prevent further pigmentation.");
  } else if (state.concern === "aging") {
    lines.push("1. **Cleanser** — Creamy, non-stripping cleanser.");
    lines.push("2. **Retinol** — Low-strength retinol serum 2–3× per week at night.");
    lines.push("3. **Peptide moisturiser** — Morning and evening for firmness.");
    lines.push("4. **SPF** — SPF 50 every morning.");
  } else if (state.concern === "sensitivity") {
    lines.push("1. **Cleanser** — Fragrance-free, soap-free gentle cleanser.");
    lines.push("2. **Serum** — Centella Asiatica (Cica) or Ceramide serum to calm.");
    lines.push("3. **Moisturiser** — Rich, barrier-repair cream without fragrance.");
    lines.push("4. **SPF** — Mineral SPF 30 (zinc oxide) for minimal irritation.");
  } else {
    lines.push("1. **Cleanser** — Gentle daily cleanser suited to your skin.");
    lines.push("2. **Serum** — Hyaluronic acid for baseline hydration.");
    lines.push("3. **Moisturiser** — Balanced hydrator, morning & evening.");
    lines.push("4. **SPF** — SPF 30+ every morning.");
  }

  // Skin-type modifier note
  if (state.skinType === "dry") {
    lines.push("\n> 💧 **Dry skin tip:** Layer a hydrating toner before your serum.");
  } else if (state.skinType === "oily") {
    lines.push("\n> ✨ **Oily skin tip:** Use gel-based, water-light textures throughout.");
  } else if (state.skinType === "combination") {
    lines.push("\n> 🔄 **Combination skin tip:** Apply lighter products on the T-zone and richer ones on drier areas.");
  }

  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

/**
 * Process a user message given the current conversation state and return
 * the next message + updated state.
 */
export function processMessage(
  userMessage: string,
  state: ConversationState
): EngineResponse {
  state.turn += 1;

  switch (state.step) {
    case "concern_check":
      return handleConcernCheck(userMessage, state);

    case "skin_type_check":
      return handleSkinTypeCheck(userMessage, state);

    case "skin_type_validation":
      return handleSkinTypeValidation(userMessage, state);

    case "history_check":
      return handleHistoryCheck(userMessage, state);

    case "social_proof":
      return handleSocialProof(userMessage, state);

    case "recommendation":
      return handleRecommendation(userMessage, state);

    case "done":
      return {
        message:
          "We've completed your skin diagnosis. " +
          "Feel free to start a new session if you'd like to explore another concern!",
        state,
        isComplete: true,
      };

    default:
      return {
        message: "Something went wrong. Let's start fresh — what is your main skin concern?",
        state: { ...createInitialState(), signals: state.signals },
        isComplete: false,
      };
  }
}

/**
 * Kick off a new conversation and return the opening message + fresh state.
 */
export function startConversation(): EngineResponse {
  const state = createInitialState();
  return {
    message:
      "Hello! I'm your Atlas AI Beauty Advisor. 🌿\n\n" +
      "To personalise your skincare routine, I'll ask you a few quick questions.\n\n" +
      "**What is your main skin concern right now?** " +
      "(e.g. acne/breakouts, dark spots, wrinkles, redness/sensitivity)",
    state,
    isComplete: false,
  };
}
