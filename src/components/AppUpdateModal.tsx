import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type {
  AppUpdateStatus,
  AppVersionConfig,
} from "../services/appVersionService";
import { styles } from "../styles/appUpdateModal.styles";

type Props = {
  visible: boolean;
  status: AppUpdateStatus;
  config: AppVersionConfig | null;
  onDismiss: () => void;
  onRetry: () => Promise<void>;
  isChecking: boolean;
};

const ANDROID_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.simonreact.thhunter";

function getStoreUrl(config: AppVersionConfig): string {
  // Android always targets TH Hunter's own listing, not an arbitrary URL.
  if (Platform.OS === "android") return ANDROID_STORE_URL;
  if (Platform.OS === "ios" && /^https:\/\/apps\.apple\.com\//i.test(config.store_url)) {
    return config.store_url;
  }
  throw new Error("The app store link is unavailable.");
}

export default function AppUpdateModal({
  visible,
  status,
  config,
  onDismiss,
  onRetry,
  isChecking,
}: Props) {
  const [openingStore, setOpeningStore] = useState(false);
  const [storeError, setStoreError] = useState<string | null>(null);
  const openingRef = useRef(false);
  const required = status === "required";

  useEffect(() => {
    setStoreError(null);
  }, [visible, config?.latest_version_code, status]);

  if (!config || status === "none") return null;

  const openStore = async () => {
    if (openingRef.current) return;
    openingRef.current = true;
    setOpeningStore(true);
    setStoreError(null);
    try {
      await Linking.openURL(getStoreUrl(config));
    } catch {
      setStoreError("Unable to open the app store. Please try again.");
    } finally {
      openingRef.current = false;
      setOpeningStore(false);
    }
  };

  const dismiss = () => {
    if (!required) onDismiss();
  };

  const retry = async () => {
    setStoreError(null);
    try {
      await onRetry();
    } catch {
      setStoreError("Unable to check for updates. Please try again.");
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={dismiss}
    >
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <View style={styles.iconContainer}>
              <Ionicons
                name={required ? "alert-circle-outline" : "cloud-download-outline"}
                size={32}
                color="#FBBF24"
              />
            </View>
            <Text style={styles.eyebrow}>
              {required ? "REQUIRED UPDATE" : "NEW VERSION"}
            </Text>
            <Text accessibilityRole="header" style={styles.title}>
              {required ? "Update required" : config.update_title.trim() || "Update available"}
            </Text>
            <Text style={styles.message}>
              {config.update_message.trim() || "A new version of TH Hunter is available."}
            </Text>
            {required && (
              <Text style={styles.message}>
                Please update TH Hunter to continue using the app.
              </Text>
            )}
            {!!config.latest_version_name.trim() && (
              <Text style={styles.version}>
                Version {config.latest_version_name.trim()}
              </Text>
            )}
            {storeError && (
              <Text accessibilityLiveRegion="polite" style={styles.error}>
                {storeError}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: openingStore, busy: openingStore }}
              disabled={openingStore}
              onPress={() => void openStore()}
              style={({ pressed }) => [styles.primaryButton, (pressed || openingStore) && styles.pressed]}
            >
              {openingStore ? (
                <ActivityIndicator color="#111111" />
              ) : (
                <>
                  <Ionicons name="download-outline" size={20} color="#111111" />
                  <Text style={styles.primaryText}>Update now</Text>
                </>
              )}
            </Pressable>
            {required ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isChecking, busy: isChecking }}
                disabled={isChecking}
                onPress={() => void retry()}
                style={({ pressed }) => [styles.secondaryButton, (pressed || isChecking) && styles.pressed]}
              >
                {isChecking ? (
                  <ActivityIndicator color="#FBBF24" />
                ) : (
                  <Text style={styles.secondaryText}>Check again</Text>
                )}
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={dismiss}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryText}>Maybe later</Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
