import { useEffect, useState } from "react";
import { AppState } from "react-native";

import type { AffiliateConfig } from "../types";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const REQUEST_TIMEOUT_MS = 10_000;
const EBAY_SEARCH_URL = "https://www.ebay.com/sch/i.html";

function isAffiliateConfig(value: unknown): value is AffiliateConfig {
  if (!value || typeof value !== "object") {
    return false;
  }

  const row = value as Record<string, unknown>;

  return (
    row.provider === "ebay" &&
    typeof row.enabled === "boolean" &&
    typeof row.show_links === "boolean" &&
    row.marketplace_url === EBAY_SEARCH_URL &&
    typeof row.campaign_id === "string" &&
    /^\d{10}$/.test(row.campaign_id) &&
    ["mkcid", "mkrid", "siteid", "toolid", "mkevt", "updated_at"].every(
      (key) => typeof row[key] === "string" && String(row[key]).trim() !== ""
    )
  );
}

/** Fetch independently of the catalog cache; fail closed on any error. */
export function useAffiliateConfig() {
  const [config, setConfig] = useState<AffiliateConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let requestId = 0;
    let controller: AbortController | null = null;

    async function refresh() {
      const id = ++requestId;
      controller?.abort();
      const request = new AbortController();
      controller = request;

      setConfig(null);
      setLoading(true);

      const timeout = setTimeout(() => request.abort(), REQUEST_TIMEOUT_MS);

      try {
        if (!supabaseUrl || !supabasePublishableKey) {
          throw new Error("Supabase environment variables are missing.");
        }

        const base = supabaseUrl.replace(/\/$/, "").replace(/\/rest\/v1$/, "");
        const endpoint =
          "affiliate_config?select=provider,enabled,show_links,campaign_id,marketplace_url,mkcid,mkrid,siteid,toolid,mkevt,updated_at&provider=eq.ebay";

        const response = await fetch(`${base}/rest/v1/${endpoint}`, {
          headers: { apikey: supabasePublishableKey },
          signal: request.signal,
        });

        if (!response.ok) {
          throw new Error(`Configuration request failed (${response.status}).`);
        }

        const rows: unknown = await response.json();

        if (!Array.isArray(rows) || rows.length !== 1 || !isAffiliateConfig(rows[0])) {
          throw new Error("Invalid or missing eBay configuration.");
        }

        if (mounted && id === requestId && !request.signal.aborted) {
          setConfig(rows[0]);
          console.log("[Affiliate] Configuration loaded.", {
            enabled: rows[0].enabled,
            showLinks: rows[0].show_links,
          });
        }
      } catch (error) {
        if (mounted && id === requestId) {
          setConfig(null);
          console.warn("[Affiliate] Configuration unavailable.", error);
        }
      } finally {
        clearTimeout(timeout);

        if (mounted && id === requestId) {
          setLoading(false);
        }
      }
    }

    void refresh();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void refresh();
      }
    });

    return () => {
      mounted = false;
      controller?.abort();
      subscription.remove();
    };
  }, []);

  const showLinks = !loading && config?.show_links === true;
  return { config, loading, showLinks, enabled: showLinks && config?.enabled === true };
}
