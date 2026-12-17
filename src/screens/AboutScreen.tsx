import React, { useCallback, useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { styles } from "../styles/about.styles";
import { resetStyles } from "../styles/aboutReset.styles";
import { resetEntireCollection } from "../utils/storage";
import { trackEvent } from "../services/analytics";

const ANDROID_PACKAGE_ID = "com.simonreact.thhunter";
const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE_ID}`;
const SHARE_MESSAGE = [
  "Discover TH Hunter — your Hot Wheels treasure hunting companion!",
  "",
  "🔥 Identify Treasure Hunts and Super Treasure Hunts",
  "🚗 Browse cars by year and case",
  "📋 Track your personal collection",
  "",
  "Download TH Hunter for free:",
  PLAY_STORE_URL,
  "",
  "Happy hunting!",
].join("\n");

interface AboutScreenProps {
  onCheatSheetPress: () => void;
  onPrivacyPress: () => void;
  onTermsPress: () => void;
  onSupportPress?: () => void;
  supportEnabled?: boolean;
  onPrivacyOptionsPress?: () => void;
  privacyOptionsRequired?: boolean;
  /** Optional: refresh collection-related screens immediately after reset. */
  onCollectionReset?: () => void;
}

export default function AboutScreen({
  onCheatSheetPress,
  onPrivacyPress,
  onTermsPress,
  onSupportPress,
  supportEnabled = false,
  onPrivacyOptionsPress,
  privacyOptionsRequired = false,
  onCollectionReset,
}: AboutScreenProps) {
  const [resetting, setResetting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const shareLock = React.useRef(false);

  const canSupport = supportEnabled && !!onSupportPress;
  const showPrivacyOptions = privacyOptionsRequired && !!onPrivacyOptionsPress;

  // Open the Google Play listing for manual reviews.
  // iOS can be enabled after the App Store listing is available.
  const handleRateApp = useCallback(async () => {
    if (Platform.OS === "ios") {
      Alert.alert(
        "Coming Soon",
        "App Store ratings will be available when TH Hunter is released on iOS."
      );
      return;
    }

    try {
      await Linking.openURL(PLAY_STORE_URL);
    } catch (error) {
      console.error("[About] Unable to open store:", error);
      Alert.alert("Unable to Open Google Play", "Please try again later.");
    }
  }, []);

  const handleShareApp = useCallback(async () => {
    if (shareLock.current) return;
    shareLock.current = true;
    setSharing(true);
    try {
      void trackEvent("share_app");
      await Share.share({ title: "TH Hunter", message: SHARE_MESSAGE });
    } catch (error) {
      console.error("[About] Unable to share app:", error);
      Alert.alert("Unable to Share TH Hunter", "Please try again later.");
    } finally {
      shareLock.current = false;
      setSharing(false);
    }
  }, []);

  const confirmReset = useCallback(() => {
    if (resetting) return;

    Alert.alert(
      "Reset Entire Collection?",
      "This will permanently clear all collected TH and STH cars and duplicate quantities across every year. Your personal photos and catalog data will be kept. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset Collection",
          style: "destructive",
          onPress: () => {
            setResetting(true);

            void (async () => {
              try {
                await resetEntireCollection();
                void trackEvent("collection_reset");
                onCollectionReset?.();
                Alert.alert(
                  "Collection Reset",
                  "All collected cars and saved quantities have been cleared. Your photos were kept."
                );
              } catch (error) {
                console.error("[About] Collection reset failed:", error);
                Alert.alert("Reset Failed", "Could not reset the collection. Please try again.");
              } finally {
                setResetting(false);
              }
            })();
          },
        },
      ]
    );
  }, [resetting, onCollectionReset]);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>TH HUNTER</Text>
            <Text style={styles.title}>APP INFO</Text>
            <Text style={styles.subtitle}>
              Your pocket guide for Treasure Hunt collecting.
            </Text>
          </View>
          <View style={styles.infoButton}>
            <Ionicons name="information-circle-outline" size={31} color="#FBBF24" />
          </View>
        </View>

        {/* SUPPORT */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SUPPORT THE APP</Text>
          <View style={styles.menuCard}>
            <SupportItem
              icon="star-outline"
              label="Rate TH Hunter"
              description="Share your feedback on Google Play."
              onPress={() => void handleRateApp()}
            />
            <View style={styles.supportDivider} />
            <SupportItem
              icon="share-social-outline"
              label="Share TH Hunter"
              description="Spread the word to fellow collectors."
              disabled={sharing}
              onPress={() => void handleShareApp()}
            />
            <View style={styles.supportDivider} />
            <SupportItem
              icon="heart-outline"
              label="Support TH Hunter"
              description="Help keep TH Hunter updated with new Treasure Hunts."
              highlighted
              disabled={!canSupport}
              onPress={() => {
                void trackEvent("support_click");
                onSupportPress?.();
              }}
            />
          </View>
        </View>

        {/* ABOUT */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ABOUT</Text>
          <View style={styles.menuCard}>
            <MenuItem icon="list-outline" label="Treasure Hunt Cheat Sheet" onPress={onCheatSheetPress} />
            <View style={styles.itemDivider} />
            <MenuItem icon="shield-checkmark-outline" label="Privacy Policy" onPress={onPrivacyPress} />
            {showPrivacyOptions && (
              <>
                <View style={styles.itemDivider} />
                <MenuItem icon="options-outline" label="Privacy choices" onPress={onPrivacyOptionsPress!} />
              </>
            )}
            <View style={styles.itemDivider} />
            <MenuItem icon="document-text-outline" label="Terms of Use" onPress={onTermsPress} />
          </View>
        </View>

        {/* DATA MANAGEMENT */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>DATA MANAGEMENT</Text>
          <View style={resetStyles.card}>
            <Pressable
              onPress={confirmReset}
              disabled={resetting}
              accessibilityRole="button"
              accessibilityLabel="Reset entire collection"
              accessibilityHint="Clears found cars and quantities across all years, but retains your photos"
              accessibilityState={{ disabled: resetting }}
              style={({ pressed }) => [
                resetStyles.action,
                pressed && resetStyles.actionPressed,
                resetting && resetStyles.disabled,
              ]}
            >
              <View style={resetStyles.iconWrap}>
                <Ionicons name="trash-outline" size={22} color="#EF4444" />
              </View>
              <View style={resetStyles.info}>
                <Text style={resetStyles.label}>
                  {resetting ? "Resetting Collection…" : "Reset Entire Collection"}
                </Text>
                <Text style={resetStyles.description}>
                  Clear all found cars and duplicate quantities.
                  Photos are kept.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color="#64748B" />
            </Pressable>
          </View>
        </View>
        <Text style={styles.footer}>Your collection data stays on this device.</Text>
      </ScrollView>
    </View>
  );
}

function SupportItem({ icon, label, description, onPress, highlighted = false, disabled = false }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
  onPress: () => void;
  highlighted?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.supportItem, pressed && !disabled && styles.pressed, disabled && styles.disabled]}
    >
      <View style={[styles.supportIcon, !highlighted && styles.supportIconMuted]}>
        <Ionicons name={icon} size={23} color={highlighted ? "#111111" : "#FBBF24"} />
      </View>
      <View style={styles.linkInfo}>
        <Text style={styles.linkTitle}>{label}</Text>
        <Text style={styles.linkSubtitle}>{description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color="#64748B" />
    </Pressable>
  );
}

function MenuItem({ icon, label, onPress }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
    >
      <View style={styles.menuIcon}>
        <Ionicons name={icon} size={23} color="#FBBF24" />
      </View>
      <Text style={styles.menuText}>{label}</Text>
      <Ionicons name="chevron-forward" size={22} color="#64748B" />
    </Pressable>
  );
}
