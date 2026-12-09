import { useLayoutEffect, useRef } from "react";
import { AppState, Platform } from "react-native";
import {
  getReviewEligibility,
  recordForegroundUsage,
  recordReviewSession,
  requestUsageBasedReview,
} from "../services/appReview";

const CHECKPOINT_MS = 15_000;
const MAX_INTERVAL_MS = 30_000;
const REVIEW_RETRY_MS = 60_000;

export interface AppUsageTrackerOptions {
  /** True only while the app is ready and its content is usable. */
  enabled: boolean;
  /** True only at an appropriate, non-interruptive review opportunity. */
  canRequestReview: boolean;
}

/** Mount once at application level. Usage and sessions persist locally. */
export function useAppUsageTracker(options: AppUsageTrackerOptions): void {
  const flags = useRef(options);
  const reconcileRef = useRef<(() => void) | null>(null);
  // Keep this across effect replays; only a real background transition resets it.
  const countedSession = useRef(false);
  const lastReviewCheck = useRef<number | null>(null);

  useLayoutEffect(() => {
    flags.current = options;
    reconcileRef.current?.();
  }, [options.enabled, options.canRequestReview]);

  useLayoutEffect(() => {
    let mounted = true;
    let appState = AppState.currentState;
    let focused = true;
    let startedAt: number | null = null;

    const isUsable = () =>
      mounted && appState === "active" && focused && flags.current.enabled;

    const canPrompt = () =>
      isUsable() && AppState.currentState === "active" &&
      flags.current.canRequestReview;

    function checkpoint(allowPrompt: boolean) {
      if (startedAt === null) return;
      const now = performance.now();
      // Bound delayed callbacks so a suspended JS timer cannot credit a long gap.
      const elapsed = Math.min(MAX_INTERVAL_MS, Math.max(0, now - startedAt));
      startedAt = now;
      if (elapsed < 1) return;

      void recordForegroundUsage(elapsed).then((state) => {
        if (!mounted) return;
        const eligibility = getReviewEligibility(state);
        if (__DEV__) {
          console.log("[AppUsage] Checkpoint:", {
            foregroundSeconds: Math.floor(state.totalForegroundMs / 1000),
            sessions: state.sessionCount,
            usageReady: eligibility.usageReady,
            sessionsReady: eligibility.sessionsReady,
            ageReady: eligibility.ageReady,
            cooldownReady: eligibility.cooldownReady,
            annualLimitReady: eligibility.annualLimitReady,
            eligible: eligibility.eligible,
          });
        }
        if (!allowPrompt || !eligibility.eligible || !canPrompt()) return;
        const checkAt = performance.now();
        if (lastReviewCheck.current !== null &&
            checkAt - lastReviewCheck.current < REVIEW_RETRY_MS) return;
        lastReviewCheck.current = checkAt;
        void requestUsageBasedReview(canPrompt);
      }).catch((error: unknown) => {
        console.warn("[AppUsage] Checkpoint failed:", error);
      });
    }

    function pause() {
      checkpoint(false);
      startedAt = null;
    }

    function reconcile() {
      if (!isUsable()) {
        pause();
        return;
      }
      if (startedAt !== null) return;
      startedAt = performance.now();
      if (!countedSession.current) {
        countedSession.current = true;
        void recordReviewSession().then((state) => {
          if (__DEV__) console.log("[AppUsage] Session:", state.sessionCount);
        }).catch((error: unknown) => {
          console.warn("[AppUsage] Session recording failed:", error);
        });
      }
    }

    reconcileRef.current = reconcile;
    const change = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") pause();
      if (nextState === "background") countedSession.current = false;
      if (nextState === "active" && appState !== "active") focused = true;
      appState = nextState;
      reconcile();
    });

    // Android can lose focus (e.g. notification shade) without changing AppState.
    const blur = Platform.OS === "android"
      ? AppState.addEventListener("blur", () => {
          focused = false;
          reconcile();
        })
      : null;
    const focus = Platform.OS === "android"
      ? AppState.addEventListener("focus", () => {
          focused = true;
          reconcile();
        })
      : null;

    const timer = setInterval(() => {
      if (isUsable() && AppState.currentState === "active") checkpoint(true);
      else pause();
    }, CHECKPOINT_MS);

    reconcile();

    return () => {
      pause();
      mounted = false;
      reconcileRef.current = null;
      clearInterval(timer);
      change.remove();
      blur?.remove();
      focus?.remove();
    };
  }, []);
}
