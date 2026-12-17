
import React, { useRef, useState } from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { Car } from "../types";
import { useAffiliateConfig } from "../hooks/useAffiliateConfig";
import {
  buildEbayAffiliateUrl,
  buildEbaySearchUrl,
  openEbayAffiliateLink,
  type AffiliateSource,
} from "../services/affiliateService";
import { trackEvent } from "../services/analytics";
import { affiliateLinksStyles as styles } from "../styles/affiliateLinks.styles";

interface AffiliateLinksProps {
  car: Car;
  source: AffiliateSource;
}

export default function AffiliateLinks({
  car,
  source,
}: AffiliateLinksProps) {
  const { config, loading, showLinks, enabled } =
    useAffiliateConfig();

  const [opening, setOpening] = useState(false);
  const openingLock = useRef(false);

  // Visibility and affiliate attribution are independently controlled.
  const affiliateUrl = enabled
    ? buildEbayAffiliateUrl(car, config, source)
    : null;

  const regularSearch = showLinks && config?.enabled === false;

  if (loading || !showLinks || (!affiliateUrl && !regularSearch)) {
    return null;
  }

  async function handlePress() {
    if (openingLock.current) return;

    openingLock.current = true;
    setOpening(true);

    try {
      if (regularSearch) {
        await Linking.openURL(buildEbaySearchUrl(car));
      } else {
        const opened = await openEbayAffiliateLink(
          car,
          config,
          source
        );

        if (!opened) {
          Alert.alert(
            "eBay unavailable",
            "Please try again later."
          );
        } else {
          // Track successfully opened affiliate links only.
          void trackEvent("affiliate_click", {
            car_id: car.id,
            year: car.year,
            hunt_type: car.type,
            provider: "ebay",
            source,
          });
        }
      }
    } catch {
      Alert.alert(
        "Unable to open eBay",
        "Please try again later."
      );
    } finally {
      openingLock.current = false;
      setOpening(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.disclosure}>
        {regularSearch
          ? "Opens eBay. No affiliate commission is earned."
          : "As an eBay Partner, we may earn a commission from qualifying purchases."}
      </Text>

      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Find ${car.name} on eBay`}
        accessibilityHint="Opens an external eBay search"
        accessibilityState={{
          disabled: opening,
          busy: opening,
        }}
        disabled={opening}
        onPress={() => void handlePress()}
        style={({ pressed }) => [
          styles.button,
          (pressed || opening) && styles.buttonPressed,
        ]}
      >
        <Ionicons
          name="bag-handle-outline"
          size={18}
          color="#FBBF24"
        />

        <Text style={styles.buttonText}>
          FIND ON EBAY
        </Text>

        <Ionicons
          name="open-outline"
          size={15}
          color="#A1A1A6"
        />
      </Pressable>
    </View>
  );
}
