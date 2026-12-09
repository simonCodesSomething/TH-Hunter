import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  fetchAppVersionConfig,
  getAppUpdateStatus,
  type AppVersionConfig,
  type AppUpdateStatus,
} from "../services/appVersionService";

const CACHE_KEY = `th_hunter_app_version_config_v1_${Platform.OS}`;
const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

type CachedConfig = { config: AppVersionConfig; fetchedAt: number };

async function readCachedConfig(): Promise<AppVersionConfig | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { config, fetchedAt } = JSON.parse(raw) as CachedConfig;
    const age = Date.now() - fetchedAt;
    if (
      !config || !Number.isFinite(age) || age < 0 || age >= CACHE_MAX_AGE_MS ||
      config.platform !== Platform.OS ||
      !Number.isSafeInteger(config.latest_version_code) ||
      !Number.isSafeInteger(config.minimum_version_code) ||
      config.minimum_version_code <= 0 ||
      config.latest_version_code < config.minimum_version_code ||
      typeof config.latest_version_name !== "string" ||
      typeof config.update_title !== "string" ||
      typeof config.update_message !== "string" ||
      typeof config.store_url !== "string" ||
      !config.store_url.startsWith("https://") ||
      typeof config.is_enabled !== "boolean" ||
      typeof config.updated_at !== "string" ||
      Number.isNaN(Date.parse(config.updated_at))
    ) return null;
    return config;
  } catch {
    return null;
  }
}

export function useAppVersion() {
  const [config, setConfig] = useState<AppVersionConfig | null>(null);
  const [status, setStatus] = useState<AppUpdateStatus>("none");
  const [isChecking, setIsChecking] = useState(false);
  const [dismissedVersion, setDismissedVersion] = useState<number | null>(null);
  const mounted = useRef(false);
  const inFlight = useRef<Promise<void> | null>(null);
  const generation = useRef(0);

  const checkForUpdate = useCallback((): Promise<void> => {
    if (inFlight.current) return inFlight.current;
    const run = generation.current;
    const isCurrent = () => mounted.current && generation.current === run;
    if (isCurrent()) setIsChecking(true);
    const task = (async () => {
      try {
        const fresh = await fetchAppVersionConfig();
        if (!isCurrent()) return;
        if (fresh) {
          setConfig(fresh);
          setStatus(getAppUpdateStatus(fresh));
          try {
            await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({
              config: fresh, fetchedAt: Date.now(),
            } satisfies CachedConfig));
          } catch (error) {
            console.warn("[AppVersion] Could not save configuration cache.", error);
          }
          return;
        }
        const cached = await readCachedConfig();
        if (!isCurrent()) return;
        // Never enforce a mandatory update based solely on stale/offline data.
        const cachedStatus = getAppUpdateStatus(cached);
        setConfig(cachedStatus === "optional" ? cached : null);
        setStatus(cachedStatus === "optional" ? "optional" : "none");
      } catch (error) {
        console.warn("[AppVersion] Update check failed.", error);
        if (isCurrent()) {
          setConfig(null);
          setStatus("none");
        }
      } finally {
        if (isCurrent()) setIsChecking(false);
      }
    })();
    inFlight.current = task;
    void task.finally(() => {
      if (inFlight.current === task) inFlight.current = null;
    });
    return task;
  }, []);

  useEffect(() => {
    mounted.current = true;
    generation.current += 1;
    void checkForUpdate();
    let previousState = AppState.currentState;
    const subscription = AppState.addEventListener("change", (nextState) => {
      const becameActive = previousState !== "active" && nextState === "active";
      previousState = nextState;
      if (becameActive) void checkForUpdate();
    });
    return () => {
      mounted.current = false;
      generation.current += 1;
      inFlight.current = null;
      subscription.remove();
    };
  }, [checkForUpdate]);

  const dismissUpdate = useCallback(() => {
    if (status === "optional" && config) {
      setDismissedVersion(config.latest_version_code);
    }
  }, [status, config]);

  const visible = status === "required" || (
    status === "optional" && config !== null &&
    dismissedVersion !== config.latest_version_code
  );

  return { config, status, isChecking, visible, dismissUpdate, checkForUpdate };
}
