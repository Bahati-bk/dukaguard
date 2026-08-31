import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

// ============================================================================
// DukaGuard USSD Gateway API (FR10)
// Simulates text-based product verification via USSD sessions
// ============================================================================

// ---------- Types ----------

interface UssdRequestBody {
  sessionId?: string;
  input?: string;
  phone?: string;
}

/** Standard USSD gateway response */
interface UssdResponse {
  /** The text to display on the user's phone screen */
  text: string;
  /** Session type: CON = keep session open, END = close session */
  type: 'CON' | 'END';
  /** Unique session identifier for subsequent requests */
  sessionId: string;
}

/** In-memory session store mapping sessionId → current state */
interface SessionState {
  sessionId: string;
  phone: string;
  step: 'WELCOME' | 'BATCH_ENTRY' | 'RESULT' | 'CONFIRM_NEW' | 'ENDED';
  lastBatchCode?: string;
  lastResult?: {
    status: 'valid' | 'invalid' | 'not_found';
    productName: string;
    brandName: string;
    isRecalled: boolean;
  };
  createdAt: number;
}

// ---------- In-Memory Session Cache ----------

/** TTL in ms for USSD sessions (5 minutes) */
const SESSION_TTL = 5 * 60 * 1000;
const sessionCache = new Map<string, SessionState>();

/** Generate a unique session ID */
function generateSessionId(): string {
  return `USSD-${Date.now()}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
}

/** Clean up expired sessions from the cache */
function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [sid, state] of sessionCache) {
    if (now - state.createdAt > SESSION_TTL) {
      sessionCache.delete(sid);
    }
  }
}

/** Get or create a session, returning the current state */
function getOrCreateSession(
  sessionId: string | undefined,
  phone: string,
): { session: SessionState; isNew: boolean } {
  pruneExpiredSessions();

  if (sessionId) {
    const existing = sessionCache.get(sessionId);
    if (existing) {
      return { session: existing, isNew: false };
    }
  }

  const newSession: SessionState = {
    sessionId: generateSessionId(),
    phone,
    step: 'WELCOME',
    createdAt: Date.now(),
  };
  sessionCache.set(newSession.sessionId, newSession);
  return { session: newSession, isNew: true };
}

// ---------- Database Helpers ----------

/**
 * Look up a batch by its code across all products.
 * Returns batch details or null if not found.
 */
async function lookupBatch(batchCode: string) {
  const batch = await db.productBatch.findFirst({
    where: { batchCode },
    include: {
      product: {
        include: { brand: true },
      },
    },
  });
  return batch;
}

/**
 * Persist the USSD session result to the database for analytics.
 */
async function persistUssdSession(state: SessionState): Promise<void> {
  try {
    await db.ussdSession.create({
      data: {
        phoneNumber: state.phone,
        sessionId: state.sessionId,
        batchCodeEntered: state.lastBatchCode ?? null,
        result: state.lastResult?.status ?? null,
      },
    });
  } catch (error) {
    // Log but don't fail the USSD response for a DB write error
    console.error('[USSD] Failed to persist session:', error);
  }
}

/**
 * Find or create a user record for the phone number.
 */
async function ensureUser(phone: string): Promise<string> {
  const normalized = phone.replace(/\s+/g, '');
  const existing = await db.user.findUnique({
    where: { phoneNumber: normalized },
  });
  if (existing) return existing.id;

  const user = await db.user.create({
    data: {
      phoneNumber: normalized,
      role: 'farmer',
      language: 'en',
    },
  });
  return user.id;
}

// ---------- USSD Menu Text ----------

const WELCOME_TEXT =
  'CON Welcome to DukaGuard!\n' +
  'Verify your agricultural inputs.\n' +
  '\n' +
  '1. Check Product Code\n' +
  '2. About DukaGuard\n' +
  '0. Exit';

const BATCH_PROMPT =
  'CON Enter the batch/lot code found on the product packaging.';

const ABOUT_TEXT =
  'CON DukaGuard helps Ugandan farmers verify that seeds, fertilizers, and pesticides are genuine.\n' +
  '\n' +
  'A verified product means it is from an authorized brand and not recalled.\n' +
  '\n' +
  '0. Back';

const INVALID_INPUT_TEXT =
  'CON Invalid choice. Please try again.\n' +
  '\n' +
  '1. Check Product Code\n' +
  '2. About DukaGuard\n' +
  '0. Exit';

const THANK_YOU_TEXT = 'END Thank you for using DukaGuard. Stay safe, grow sure!';

// ---------- Step Handlers ----------

/**
 * Handle the WELCOME step — user sees the main menu.
 */
function handleWelcome(input: string): { text: string; nextStep: SessionState['step'] } {
  const trimmed = input.trim();

  if (trimmed === '1') {
    return { text: BATCH_PROMPT, nextStep: 'BATCH_ENTRY' };
  }

  if (trimmed === '2') {
    return { text: ABOUT_TEXT, nextStep: 'WELCOME' };
  }

  if (trimmed === '0') {
    return { text: THANK_YOU_TEXT, nextStep: 'ENDED' };
  }

  // Empty input or unrecognized — show welcome menu again
  if (trimmed === '') {
    return { text: WELCOME_TEXT, nextStep: 'WELCOME' };
  }

  return { text: INVALID_INPUT_TEXT, nextStep: 'WELCOME' };
}

/**
 * Handle the BATCH_ENTRY step — user submits a batch code.
 */
async function handleBatchEntry(
  input: string,
  state: SessionState,
): Promise<{ text: string; nextStep: SessionState['step'] }> {
  const trimmed = input.trim();

  // User wants to go back
  if (trimmed === '0') {
    return { text: WELCOME_TEXT, nextStep: 'WELCOME' };
  }

  // Empty input — re-prompt
  if (trimmed === '') {
    return { text: BATCH_PROMPT, nextStep: 'BATCH_ENTRY' };
  }

  // Look up the batch code in the database
  const batch = await lookupBatch(trimmed);
  state.lastBatchCode = trimmed;

  if (!batch) {
    // Batch code not found in the system
    state.lastResult = {
      status: 'not_found',
      productName: 'Unknown',
      brandName: 'Unknown',
      isRecalled: false,
    };

    const resultText =
      'CON Product NOT FOUND in DukaGuard registry.\n' +
      `Code: ${trimmed}\n` +
      '\n' +
      'This product may be counterfeit or not registered.\n' +
      'Please contact your local agricultural officer.\n' +
      '\n' +
      '1. Check another code\n' +
      '0. Exit';

    return { text: resultText, nextStep: 'CONFIRM_NEW' };
  }

  // Batch found — determine result
  const productName = batch.product.productName;
  const brandName = batch.product.brand?.name ?? 'Unknown Brand';

  if (batch.isRecalled) {
    // Recalled product
    state.lastResult = {
      status: 'invalid',
      productName,
      brandName,
      isRecalled: true,
    };

    const resultText =
      'CON WARNING: RECALLED PRODUCT!\n' +
      `Product: ${productName}\n` +
      `Brand: ${brandName}\n` +
      `Batch: ${trimmed}\n` +
      '\n' +
      'This batch has been recalled. Do NOT use it.\n' +
      'Return it to the dealer or report it.\n' +
      '\n' +
      '1. Check another code\n' +
      '0. Exit';

    return { text: resultText, nextStep: 'CONFIRM_NEW' };
  }

  if (batch.officialCodeVerified) {
    // Valid product
    state.lastResult = {
      status: 'valid',
      productName,
      brandName,
      isRecalled: false,
    };

    const resultText =
      'CON Product VERIFIED!\n' +
      `Product: ${productName}\n` +
      `Brand: ${brandName}\n` +
      `Batch: ${trimmed}\n` +
      '\n' +
      'This product is genuine and safe to use.\n' +
      '\n' +
      '1. Check another code\n' +
      '0. Exit';

    return { text: resultText, nextStep: 'CONFIRM_NEW' };
  }

  // Batch exists but not officially verified
  state.lastResult = {
    status: 'invalid',
    productName,
    brandName,
    isRecalled: false,
  };

  const resultText =
    'CON Product NOT VERIFIED.\n' +
    `Product: ${productName}\n` +
    `Brand: ${brandName}\n` +
    `Batch: ${trimmed}\n` +
    '\n' +
    'This product could not be verified.\n' +
    'It may be counterfeit.\n' +
    '\n' +
    '1. Check another code\n' +
    '0. Exit';

  return { text: resultText, nextStep: 'CONFIRM_NEW' };
}

/**
 * Handle the CONFIRM_NEW step — user chooses to verify another or exit.
 */
function handleConfirmNew(input: string): { text: string; nextStep: SessionState['step'] } {
  const trimmed = input.trim();

  if (trimmed === '1') {
    return { text: BATCH_PROMPT, nextStep: 'BATCH_ENTRY' };
  }

  // Any other input (including '0' or empty) ends the session
  return { text: THANK_YOU_TEXT, nextStep: 'ENDED' };
}

// ---------- Main Route Handler ----------

/**
 * POST /api/v1/ussd
 *
 * Simulates a USSD gateway session for text-based product verification.
 *
 * Request body:
 *   sessionId?: string  — Existing session ID (omit for new session)
 *   input?: string      — User's input (omit for first menu display)
 *   phone?: string      — User's phone number in E.164 or local format
 *
 * Response body:
 *   text: string        — Text to display on the phone
 *   type: 'CON'|'END'  — Whether to keep the session open
 *   sessionId: string   — Session identifier for next request
 */
export async function POST(request: NextRequest) {
  try {
    let body: UssdRequestBody;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_BODY',
            message: 'Request body must be valid JSON.',
          },
        },
        { status: 400 },
      );
    }

    const { sessionId, input = '', phone = 'unknown' } = body;

    // Resolve or create session
    const { session, isNew } = getOrCreateSession(sessionId, phone);

    let responseText: string;
    let shouldEnd = false;

    // ------ Determine step logic ------

    if (isNew || !sessionId || input.trim() === '') {
      // First interaction: show the welcome menu
      responseText = WELCOME_TEXT;
      session.step = 'WELCOME';
    } else {
      // Route to the appropriate step handler
      switch (session.step) {
        case 'WELCOME': {
          const result = handleWelcome(input);
          responseText = result.text;
          session.step = result.nextStep;
          break;
        }

        case 'BATCH_ENTRY': {
          const result = await handleBatchEntry(input, session);
          responseText = result.text;
          session.step = result.nextStep;
          break;
        }

        case 'CONFIRM_NEW': {
          const result = handleConfirmNew(input);
          responseText = result.text;
          session.step = result.nextStep;
          break;
        }

        case 'RESULT': {
          // Fallback — should not normally be reached
          const result = handleConfirmNew(input);
          responseText = result.text;
          session.step = result.nextStep;
          break;
        }

        case 'ENDED':
        default: {
          responseText = THANK_YOU_TEXT;
          session.step = 'ENDED';
          shouldEnd = true;
          break;
        }
      }
    }

    // Determine session type from the response text prefix
    const isEndResponse = responseText.startsWith('END');
    shouldEnd = shouldEnd || isEndResponse;

    // If session is ending, persist to DB and clean up cache
    if (shouldEnd || session.step === 'ENDED') {
      // Ensure user exists, then persist
      const userId = await ensureUser(session.phone);

      // If we have a batch result, also create a verification record
      if (session.lastBatchCode && session.lastResult) {
        const batch = await lookupBatch(session.lastBatchCode);
        if (batch) {
          try {
            await db.verification.create({
              data: {
                userId,
                productId: batch.productId,
                batchId: batch.id,
                method: 'official_code',
                officialCodeResult: session.lastResult.isRecalled
                  ? 'invalid'
                  : session.lastResult.status === 'valid'
                    ? 'valid'
                    : session.lastResult.status === 'invalid'
                      ? 'invalid'
                      : 'not_found',
                syncedAt: new Date(),
              },
            });
          } catch (error) {
            console.error('[USSD] Failed to create verification record:', error);
          }
        }
      }

      await persistUssdSession(session);
      sessionCache.delete(session.sessionId);
    }

    // Build the USSD gateway response
    const ussdResponse: UssdResponse = {
      text: responseText.replace(/^(CON|END)\s?/, ''),
      type: shouldEnd ? 'END' : 'CON',
      sessionId: session.sessionId,
    };

    return NextResponse.json({
      success: true,
      data: ussdResponse,
    });
  } catch (error) {
    console.error('[USSD] Unhandled error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'USSD_INTERNAL_ERROR',
          message: 'An internal error occurred processing your USSD session.',
        },
      },
      { status: 500 },
    );
  }
}
