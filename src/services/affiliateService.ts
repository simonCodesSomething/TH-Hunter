import { Linking } from "react-native";

import type { AffiliateConfig, Car } from "../types";

export type AffiliateSource = "browse" | "collection";

const EBAY_SEARCH_URL = "https://www.ebay.com/sch/i.html";

/** Use a catalog override when available, otherwise build a search. */
export function buildEbaySearchQuery(car: Car): string {
  const customQuery = car.ebaySearchQuery?.trim();

  if (customQuery) {
    return customQuery;
  }

  const huntType =
    car.type === "STH" ? "Super Treasure Hunt" : "Treasure Hunt";

  return `Hot Wheels ${car.year} ${car.name} ${huntType}`;
}

/** Track the source screen and catalog car, never an individual user. */
export function buildEbayCustomId(
  car: Car,
  source: AffiliateSource
): string {
  return `${source}-${car.id}`.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 256);
}

/** Build an untracked search URL when affiliate monetization is disabled. */
export function buildEbaySearchUrl(car: Car): string {
  return `${EBAY_SEARCH_URL}?_nkw=${encodeURIComponent(buildEbaySearchQuery(car))}`;
}

/** Fail closed if remote configuration is disabled or invalid. */
export function buildEbayAffiliateUrl(
  car: Car,
  config: AffiliateConfig | null | undefined,
  source: AffiliateSource
): string | null {
  if (
    !config ||
    config.enabled !== true ||
    config.show_links !== true ||
    config.provider !== "ebay" ||
    config.marketplace_url !== EBAY_SEARCH_URL ||
    !/^\d{10}$/.test(config.campaign_id)
  ) {
    return null;
  }

  const tracking = {
    mkcid: config.mkcid,
    mkrid: config.mkrid,
    siteid: config.siteid,
    campid: config.campaign_id,
    customid: buildEbayCustomId(car, source),
    toolid: config.toolid,
    mkevt: config.mkevt,
  };

  if (Object.values(tracking).some((value) => typeof value !== "string" || !value.trim())) {
    return null;
  }

  const query = Object.entries(tracking)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&");

  return `${buildEbaySearchUrl(car)}&${query}`;
}

/** Call only in response to an explicit user tap. */
export async function openEbayAffiliateLink(
  car: Car,
  config: AffiliateConfig | null | undefined,
  source: AffiliateSource
): Promise<boolean> {
  const url = buildEbayAffiliateUrl(car, config, source);

  if (!url) {
    return false;
  }

  await Linking.openURL(url);
  return true;
}
