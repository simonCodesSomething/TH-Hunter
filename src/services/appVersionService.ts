import * as Application from "expo-application";
import { Platform } from "react-native";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const REQUEST_TIMEOUT_MS = 5000;

export interface AppVersionConfig {
  platform: "android" | "ios";
  latest_version_code: number;
  minimum_version_code: number;
  latest_version_name: string;
  update_title: string;
  update_message: string;
  store_url: string;
  is_enabled: boolean;
  updated_at: string;
}

export type AppUpdateStatus = "none" | "optional" | "required";

/** Retrieve the actual installed native build version. */
export function getInstalledVersionCode(): number | null {
  const nativeVersion = Application.nativeBuildVersion;
  if (!nativeVersion || !/^\d+$/.test(nativeVersion)) {
    return null;
  }
  const versionCode = Number(nativeVersion);
  return Number.isSafeInteger(versionCode) && versionCode > 0
    ? versionCode
    : null;
}

export function getInstalledVersionName(): string {
  return Application.nativeApplicationVersion ?? "";
}

/** Validate the configuration received from Supabase. */
function isValidConfig(value: unknown): value is AppVersionConfig {
  if (!value || typeof value !== "object") {
    return false;
  }
  const config = value as AppVersionConfig;
  return (
    config.platform === Platform.OS &&
    Number.isSafeInteger(config.latest_version_code) &&
    Number.isSafeInteger(config.minimum_version_code) &&
    config.minimum_version_code > 0 &&
    config.latest_version_code >= config.minimum_version_code &&
    typeof config.latest_version_name === "string" &&
    typeof config.update_title === "string" &&
    typeof config.update_message === "string" &&
    typeof config.store_url === "string" &&
    config.store_url.startsWith("https://") &&
    typeof config.is_enabled === "boolean" &&
    typeof config.updated_at === "string" &&
    !Number.isNaN(Date.parse(config.updated_at))
  );
}

/** Retrieve platform-specific configuration without requiring startup to wait. */
export async function fetchAppVersionConfig(): Promise<AppVersionConfig | null> {
  if (Platform.OS !== "android" && Platform.OS !== "ios") {
    return null;
  }
  if (!supabaseUrl || !supabasePublishableKey) {
    console.warn("[AppVersion] Supabase configuration missing.");
    return null;
  }
  const restUrl = `${supabaseUrl
    .replace(/\/$/, "")
    .replace(/\/rest\/v1$/, "")}/rest/v1`;
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    console.log("[AppVersion] Checking update configuration...");
    const response = await fetch(
      `${restUrl}/app_version_config?select=*&platform=eq.${Platform.OS}`,
      {
        headers: { apikey: supabasePublishableKey },
        signal: controller.signal,
      }
    );
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    const rows: unknown = await response.json();
    if (!Array.isArray(rows) || rows.length !== 1 || !isValidConfig(rows[0])) {
      console.warn("[AppVersion] Invalid or missing configuration.");
      return null;
    }
    const config = rows[0];
    console.log("[AppVersion] Configuration received.", {
      installedVersionCode: getInstalledVersionCode(),
      installedVersionName: getInstalledVersionName(),
      latestVersionCode: config.latest_version_code,
      minimumVersionCode: config.minimum_version_code,
      enabled: config.is_enabled,
    });
    return config;
  } catch (error) {
    console.warn("[AppVersion] Update check unavailable.", error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/** Determine whether an update is necessary. */
export function getAppUpdateStatus(
  config: AppVersionConfig | null
): AppUpdateStatus {
  if (!config || !config.is_enabled) {
    return "none";
  }
  const installedVersionCode = getInstalledVersionCode();
  if (installedVersionCode === null) {
    return "none";
  }
  if (installedVersionCode < config.minimum_version_code) {
    return "required";
  }
  if (installedVersionCode < config.latest_version_code) {
    return "optional";
  }
  return "none";
}
