import {
  getAnalytics,
  logEvent,
  logScreenView,
} from "@react-native-firebase/analytics";
import { Platform } from "react-native";

type CarAnalyticsParams = {
  car_id: string;
  year: number;
  hunt_type: string;
};

type AnalyticsEvents = {
  view_car: CarAnalyticsParams;

  collection_add: CarAnalyticsParams;

  collection_remove: CarAnalyticsParams;

  select_year: {
    year: number;
    source: string;
  };

  select_case: {
    case_code: string;
    source: string;
  };

  select_hunt_type: {
    hunt_type: string;
    source: string;
  };

  affiliate_click: CarAnalyticsParams & {
    provider: string;
    source: string;
  };

  share_app: undefined;

  support_click: undefined;

  collection_reset: undefined;
};

export type AnalyticsEventName = keyof AnalyticsEvents;

function isSupported(): boolean {
  return Platform.OS === "android";
}

export async function trackEvent<T extends AnalyticsEventName>(
  eventName: T,
  ...args: AnalyticsEvents[T] extends undefined
    ? [params?: undefined]
    : [params: AnalyticsEvents[T]]
): Promise<void> {
  if (!isSupported()) return;

  try {
    await logEvent(getAnalytics(), eventName, args[0] ?? {});

    if (__DEV__) {
      console.log("[Analytics]", eventName, args[0] ?? {});
    }
  } catch (error) {
    if (__DEV__) {
      console.warn("[Analytics] Event failed:", eventName, error);
    }
  }
}

export async function trackScreen(screenName: string): Promise<void> {
  if (!isSupported()) return;

  try {
    await logScreenView(getAnalytics(), {
      screen_name: screenName,
      screen_class: screenName,
    });

    if (__DEV__) {
      console.log("[Analytics] Screen:", screenName);
    }
  } catch (error) {
    if (__DEV__) {
      console.warn("[Analytics] Screen tracking failed:", error);
    }
  }
}
