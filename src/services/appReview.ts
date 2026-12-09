import AsyncStorage from "@react-native-async-storage/async-storage";
import * as StoreReview from "expo-store-review";

const LEGACY_KEY = "@thhunter_app_review_v1";
const STORAGE_KEY = "@thhunter_app_review_v2";
const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_FOREGROUND_MS = 15 * 60 * 1000;
const MIN_SESSIONS = 3;
const MIN_TRACKING_AGE_MS = DAY_MS;
const COOLDOWN_MS = 90 * DAY_MS;
const HISTORY_WINDOW_MS = 365 * DAY_MS;
const MAX_ATTEMPTS = 3;

export type ReviewState = {
  firstLaunchAt: number;
  totalForegroundMs: number;
  sessionCount: number;
  lastRequestAt: number | null;
  requestHistory: number[];
};

// Serialize reads and writes so a usage checkpoint cannot overwrite a review attempt.
let queue: Promise<unknown> = Promise.resolve();
let requestInProgress = false;
function serialized<T>(operation: () => Promise<T>): Promise<T> {
  const next = queue.then(operation, operation);
  queue = next.catch(() => undefined);
  return next;
}

function timestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function counter(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

async function saveState(state: ReviewState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

async function loadState(): Promise<ReviewState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw !== null) {
    const state = JSON.parse(raw) as ReviewState;
    if (!state || !timestamp(state.firstLaunchAt) ||
        !counter(state.totalForegroundMs) || !counter(state.sessionCount) ||
        !(state.lastRequestAt === null || timestamp(state.lastRequestAt)) ||
        !Array.isArray(state.requestHistory) || !state.requestHistory.every(timestamp)) {
      throw new Error("Invalid saved review state");
    }
    return state;
  }

  const legacyRaw = await AsyncStorage.getItem(LEGACY_KEY);
  const legacy = legacyRaw === null ? null : JSON.parse(legacyRaw);
  const lastRequestAt = timestamp(legacy?.lastRequestAt) ? legacy.lastRequestAt : null;
  const state: ReviewState = {
    firstLaunchAt: Date.now(),
    totalForegroundMs: 0,
    sessionCount: 0,
    lastRequestAt,
    requestHistory: lastRequestAt === null ? [] : [lastRequestAt],
  };
  await saveState(state);
  return state;
}

/** Called once when a qualifying foreground session begins. */
export function recordReviewSession(): Promise<ReviewState> {
  return serialized(async () => {
    const state = await loadState();
    state.sessionCount += 1;
    await saveState(state);
    return state;
  });
}

/** Pass only newly elapsed foreground time, never the lifetime total. */
export function recordForegroundUsage(elapsedMs: number): Promise<ReviewState> {
  return serialized(async () => {
    const state = await loadState();
    if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
      throw new Error("Invalid foreground usage interval");
    }
    state.totalForegroundMs += Math.floor(elapsedMs);
    await saveState(state);
    return state;
  });
}

export function getReviewEligibility(state: ReviewState, now = Date.now()) {
  const recentAttempts = [...new Set([
    ...state.requestHistory,
    ...(state.lastRequestAt === null ? [] : [state.lastRequestAt]),
  ])].filter((at) => now - at < HISTORY_WINDOW_MS);
  const lastAttempt = Math.max(0, ...recentAttempts);
  const usageReady = state.totalForegroundMs >= MIN_FOREGROUND_MS;
  const sessionsReady = state.sessionCount >= MIN_SESSIONS;
  const ageReady = now - state.firstLaunchAt >= MIN_TRACKING_AGE_MS;
  const cooldownReady = lastAttempt === 0 || now - lastAttempt >= COOLDOWN_MS;
  const annualLimitReady = recentAttempts.length < MAX_ATTEMPTS;
  return {
    eligible: usageReady && sessionsReady && ageReady && cooldownReady && annualLimitReady,
    usageReady, sessionsReady, ageReady, cooldownReady, annualLimitReady,
    recentAttempts,
  };
}

/** The application-level tracker must supply a live foreground/idle guard. */
export async function requestUsageBasedReview(canPrompt: () => boolean): Promise<void> {
  if (requestInProgress || !canPrompt()) return;
  requestInProgress = true;
  try {
    await serialized(async () => {
      const state = await loadState();
      const now = Date.now();
      const eligibility = getReviewEligibility(state, now);
      if (__DEV__) {
        console.log("[AppReview] Eligibility:", {
          foregroundSeconds: Math.floor(state.totalForegroundMs / 1000),
          sessions: state.sessionCount,
          ...eligibility,
        });
      }
      if (!eligibility.eligible || !canPrompt()) return;
      if (!(await StoreReview.isAvailableAsync()) || !canPrompt()) return;
      // Persist before invoking the native API to prevent duplicate attempts after a crash.
      // An attempt is not proof that the operating system showed a review dialog.
      const attemptAt = Date.now();
      state.lastRequestAt = attemptAt;
      state.requestHistory = [...eligibility.recentAttempts, attemptAt];
      await saveState(state);
      if (!canPrompt()) return;
      await StoreReview.requestReview();
    });
  } catch (error) {
    console.warn("[AppReview] Review check failed:", error);
  } finally {
    requestInProgress = false;
  }
}

