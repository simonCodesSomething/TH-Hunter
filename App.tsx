
import React, { useEffect, useRef, useState } from "react";
import { Animated, Dimensions, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import AboutScreen from "./src/screens/AboutScreen";
import BrowseScreen from "./src/screens/BrowseScreen";
import CheatSheetScreen from "./src/screens/CheatSheetScreen";
import CollectionScreen from "./src/screens/CollectionScreen";
import HuntScreen from "./src/screens/HuntScreen";
import PrivacyPolicyScreen from "./src/screens/PrivacyPolicyScreen";
import ProgressScreen from "./src/screens/ProgressScreen";
import TermsOfUseScreen from "./src/screens/TermsOfUseScreen";

import AdBanner from "./src/components/AdBanner";
import AppUpdateModal from "./src/components/AppUpdateModal";
import BottomTabs from "./src/components/BottomTabs";
import { CarDataProvider, useCarData } from "./src/data/CarDataProvider";
import { useAdsConsent } from "./src/hooks/useAdsConsent";
import { useAppVersion } from "./src/hooks/useAppVersion";
import { useAppUsageTracker } from "./src/hooks/useAppUsageTracker";
import { useSupportPurchase } from "./src/hooks/useSupportPurchase";
import { trackScreen } from "./src/services/analytics";
import type { Tab } from "./src/types/tabs";
import { styles } from "./src/styles/app.styles";

const { width } = Dimensions.get("window");

type LegalScreen = "privacy" | "terms" | null;

type AppContentProps = {
  updateVisible: boolean;
  isCheckingUpdate: boolean;
};

function AppContent({ updateVisible, isCheckingUpdate }: AppContentProps) {
  const { loading, error } = useCarData();

  const { supportEnabled, purchaseSupport } = useSupportPurchase();

  const {
    canRequestAds,
    privacyOptionsRequired,
    showPrivacyOptions,
  } = useAdsConsent();

  const [activeTab, setActiveTab] = useState<Tab>("hunt");
  const [showProgress, setShowProgress] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [legalScreen, setLegalScreen] = useState<LegalScreen>(null);

  // Increment after a successful collection reset.
  // Collection-dependent screens reload their locally stored data.
  const [collectionRevision, setCollectionRevision] = useState(0);

  const onCollectionReset = () => {
    setCollectionRevision((revision) => revision + 1);
  };

  const progressTranslateX = useRef(
    new Animated.Value(width)
  ).current;

  const bannerPlacement =
    activeTab === "hunt" || activeTab === "browse" || activeTab === "collection"
      ? activeTab
      : null;

  const showBanner = !showProgress && !updateVisible && canRequestAds;

  // Track usable foreground time on every tab, independent of collected cars.
  const usageEnabled = !loading && !error && !updateVisible;

  // Firebase Analytics screen tracking.
  // Prevent duplicate events caused by ordinary component re-renders.
  const previousAnalyticsScreen = useRef<string | null>(null);

  const analyticsScreenName = showProgress
    ? "Progress"
    : activeTab === "about"
      ? legalScreen === "privacy"
        ? "PrivacyPolicy"
        : legalScreen === "terms"
          ? "TermsOfUse"
          : showCheatSheet
            ? "CheatSheet"
            : "About"
      : activeTab === "browse"
        ? "Browse"
        : activeTab === "collection"
          ? "Collection"
          : "Hunt";

  useEffect(() => {
    if (!usageEnabled) return;

    if (previousAnalyticsScreen.current === analyticsScreenName) {
      return;
    }

    previousAnalyticsScreen.current = analyticsScreenName;

    void trackScreen(analyticsScreenName);
  }, [analyticsScreenName, usageEnabled]);

  // Prefer the main Hunt screen for the native review prompt.
  // Do not prompt while an update check or root-level overlay is active.
  useAppUsageTracker({
    enabled: usageEnabled,
    canRequestReview:
      usageEnabled &&
      !isCheckingUpdate &&
      activeTab === "hunt" &&
      !showProgress &&
      !showCheatSheet &&
      legalScreen === null,
  });

  const openProgress = () => {
    progressTranslateX.setValue(width);
    setShowProgress(true);

    Animated.timing(progressTranslateX, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
  };

  const closeProgress = () => {
    Animated.timing(progressTranslateX, {
      toValue: width,
      duration: 250,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setShowProgress(false);
      }
    });
  };

  const handleTabChange = (tab: Tab) => {
    setShowCheatSheet(false);
    setLegalScreen(null);
    setActiveTab(tab);
  };

  const renderTabScreen = () => {
    switch (activeTab) {
      case "browse":
        return (
          <BrowseScreen
            key={`browse-${collectionRevision}`}
          />
        );

      case "hunt":
        return (
          <HuntScreen
            key={`hunt-${collectionRevision}`}
          />
        );

      case "collection":
        return (
          <CollectionScreen
            key={`collection-${collectionRevision}`}
            onProgressPress={openProgress}
          />
        );

      case "about":
        if (legalScreen === "privacy") {
          return (
            <PrivacyPolicyScreen
              onBack={() => setLegalScreen(null)}
            />
          );
        }

        if (legalScreen === "terms") {
          return (
            <TermsOfUseScreen
              onBack={() => setLegalScreen(null)}
            />
          );
        }

        if (showCheatSheet) {
          return (
            <CheatSheetScreen
              onBack={() => setShowCheatSheet(false)}
            />
          );
        }

        return (
          <AboutScreen
            onCheatSheetPress={() => setShowCheatSheet(true)}
            onPrivacyPress={() => setLegalScreen("privacy")}
            onTermsPress={() => setLegalScreen("terms")}
            onSupportPress={purchaseSupport}
            supportEnabled={supportEnabled}
            onPrivacyOptionsPress={showPrivacyOptions}
            privacyOptionsRequired={privacyOptionsRequired}
            onCollectionReset={onCollectionReset}
          />
        );

      default:
        return (
          <BrowseScreen
            key={`browse-${collectionRevision}`}
          />
        );
    }
  };

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#000000",
        }}
      />
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>
          CAR DATA UNAVAILABLE
        </Text>
        <Text style={styles.errorMessage}>
          {error}
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={styles.safeArea}
        edges={["top", "bottom"]}
      >
        <View style={styles.container}>
          <View style={styles.content}>
            {renderTabScreen()}
          </View>

          {showBanner && bannerPlacement && (
            <AdBanner
              key={bannerPlacement}
              placement={bannerPlacement}
              canRequestAds={canRequestAds}
            />
          )}

          {!showProgress && (
            <BottomTabs
              activeTab={activeTab}
              onTabChange={handleTabChange}
            />
          )}

          {showProgress && (
            <Animated.View
              style={[
                styles.progressOverlay,
                {
                  transform: [
                    { translateX: progressTranslateX },
                  ],
                },
              ]}
            >
              <ProgressScreen
                key={`progress-${collectionRevision}`}
                onClose={closeProgress}
              />

              <BottomTabs
                activeTab={activeTab}
                onTabChange={(tab) => {
                  handleTabChange(tab);
                  closeProgress();
                }}
              />
            </Animated.View>
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

export default function App() {
  // Version checks run independently of catalog initialization.
  const update = useAppVersion();

  return (
    <CarDataProvider>
      <AppContent
        updateVisible={update.visible}
        isCheckingUpdate={update.isChecking}
      />
      <AppUpdateModal
        visible={update.visible}
        status={update.status}
        config={update.config}
        onDismiss={update.dismissUpdate}
        onRetry={update.checkForUpdate}
        isChecking={update.isChecking}
      />
    </CarDataProvider>
  );
}
