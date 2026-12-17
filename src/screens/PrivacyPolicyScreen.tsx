
import React from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { styles } from "../styles/privacyPolicy.styles";

interface PrivacyPolicyScreenProps {
  onBack: () => void;
}

const PRIVACY_EMAIL = "developerSims@icloud.com";
const GOOGLE_PRIVACY_URL = "https://policies.google.com/privacy";
const FIREBASE_PRIVACY_URL = "https://firebase.google.com/support/privacy";

export default function PrivacyPolicyScreen({
  onBack,
}: PrivacyPolicyScreenProps) {
  const openPrivacyEmail = () => {
    void Linking.openURL(
      `mailto:${PRIVACY_EMAIL}?subject=TH%20Hunter%20Privacy%20Inquiry`
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>TH HUNTER</Text>
            <Text style={styles.title}>PRIVACY POLICY</Text>
          </View>

          <Pressable
            style={styles.closeButton}
            onPress={onBack}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close privacy policy"
          >
            <Ionicons name="close" size={28} color="#FFFFFF" />
          </Pressable>
        </View>

        <Text style={styles.updated}>
          Last updated: December 17, 2026
        </Text>

        <Text style={styles.body}>
          TH Hunter helps users browse Hot Wheels Treasure Hunt and Super
          Treasure Hunt cars and track their personal collections. This
          Privacy Policy explains how information is stored, collected,
          accessed, and processed when you use the app.
        </Text>

        <Section title="Collection information">
          Your collected-car selections, collection progress, duplicate
          quantities, and collection photos are stored locally on your
          device. TH Hunter does not require an account or upload your
          complete personal collection to our backend.
          {"\n\n"}
          Certain interactions with collection features, such as adding
          or removing a car, may be recorded through Firebase Analytics
          as described below.
          {"\n\n"}
          Removing the app or clearing its data may delete locally stored
          collection information.
        </Section>

        <Section title="Photos">
          You may choose photos from your device's photo library to
          associate with cars in your collection. These photos are used
          locally within the app and are not uploaded to our servers or
          analytics providers.
          {"\n\n"}
          Photo library access is requested only when you use this feature.
          You can decline photo access and continue using other app features.
        </Section>

        <Section title="Catalog and backend services">
          TH Hunter uses Supabase to retrieve reference information,
          including car listings and catalog updates. The app does not
          send your personal collection or selected photos to Supabase.
          Network requests may involve technical information such as
          IP addresses and request metadata processed by the service
          provider.
        </Section>

        <Section title="Analytics and app usage">
          TH Hunter uses Google Analytics for Firebase to understand how
          users interact with the app, measure engagement, evaluate
          features, and improve the overall user experience.
          {"\n\n"}
          Firebase Analytics may automatically collect information such
          as app instance identifiers, device identifiers, device model,
          operating system, app version, language, approximate geographic
          location, session activity, screen views, and other technical
          or usage information.
          {"\n\n"}
          TH Hunter may also record custom interaction events, including:
          {"\n\n"}
          • App screens visited.
          {"\n"}
          • Cars viewed within the catalog or collection.
          {"\n"}
          • Cars marked as found or removed from a collection.
          {"\n"}
          • Selected catalog years, case letters, and hunt types.
          {"\n"}
          • Interactions with affiliate links.
          {"\n"}
          • App sharing and optional support purchase interactions.
          {"\n"}
          • Collection reset actions.
          {"\n\n"}
          These events may include catalog car identifiers, release years,
          hunt types, case identifiers, and the relevant app screen or
          interaction source.
          {"\n\n"}
          TH Hunter does not intentionally include your name, email
          address, personal collection photos, duplicate quantities,
          payment card details, or account credentials in custom
          analytics events.
          {"\n\n"}
          Analytics events are transmitted to Google and may be associated
          with app instance or device identifiers. Firebase Analytics
          is linked with Google AdMob to help measure advertising
          performance, engagement, and monetization.
          {"\n\n"}
          Learn more about how Google Firebase processes information:
        </Section>

        <Pressable
          onPress={() => void Linking.openURL(FIREBASE_PRIVACY_URL)}
          accessibilityRole="link"
          accessibilityLabel="Open Firebase Privacy and Security information"
        >
          <Text style={styles.link}>
            Firebase Privacy and Security
          </Text>
        </Pressable>

        <Section title="Advertising">
          TH Hunter displays advertisements provided by Google AdMob.
          Google and its advertising partners may collect or process
          advertising identifiers, IP addresses, device information,
          interactions with advertisements, and diagnostic information.
          {"\n\n"}
          This information may be used to deliver advertisements, measure
          advertising performance, prevent fraud, and maintain advertising
          services. Depending on applicable laws, your location, device
          settings, and available privacy choices, ads may be personalized
          or non-personalized. Choosing non-personalized advertising does
          not necessarily prevent all data collection or processing.
          {"\n\n"}
          Learn more about Google's data practices:
        </Section>

        <Pressable
          onPress={() => void Linking.openURL(GOOGLE_PRIVACY_URL)}
          accessibilityRole="link"
          accessibilityLabel="Open Google Privacy Policy"
        >
          <Text style={styles.link}>Google Privacy Policy</Text>
        </Pressable>

        <Section title="Advertising privacy choices">
          Depending on your location and applicable privacy laws, Google
          may provide additional choices about how your information is used
          for advertising.
          {"\n\n"}
          Where available, these controls can be accessed through the
          Privacy choices option in TH Hunter's About screen. You may
          also manage certain advertising preferences through your
          device and Google account settings.
          {"\n\n"}
          Advertising privacy choices do not necessarily disable all
          analytics collection or other technical processing.
        </Section>

        <Section title="Affiliate Links and External Marketplaces">
          TH Hunter may provide links to eBay through the eBay Partner
          Network. We may earn a commission when users make qualifying
          purchases through these affiliate links.
          {"\n\n"}
          When you choose to open an affiliate link, the destination URL may
          include search keywords, campaign identifiers, and car-specific
          tracking identifiers. These identifiers are used for affiliate
          attribution and performance reporting.
          {"\n\n"}
          TH Hunter may also record affiliate link interactions through
          Firebase Analytics to understand interest in catalog items and
          measure feature usage.
          {"\n\n"}
          eBay and its partners may process information such as IP addresses,
          device information, cookies, browsing activity, and transaction
          information according to their own privacy policies.
          {"\n\n"}
          TH Hunter does not include your personal collection photos,
          collection quantities, account credentials, or payment information
          in these links.
          {"\n\n"}
          Purchases are completed directly through eBay or its sellers. TH
          Hunter does not process marketplace payments or receive your full
          payment card details.
        </Section>

        <Pressable
          onPress={() =>
            void Linking.openURL(
              "https://www.ebay.com/help/policies/member-behaviour-policies/user-privacy-notice-privacy-policy?id=4260"
            )
          }
          accessibilityRole="link"
          accessibilityLabel="Open eBay Privacy Notice"
        >
          <Text style={styles.link}>eBay Privacy Notice</Text>
        </Pressable>

        <Section title="Optional support purchases">
          TH Hunter offers an optional one-time support purchase processed
          through Google Play Billing. This contribution supports app
          development and does not unlock additional features or remove
          advertisements.
          {"\n\n"}
          Google Play processes payment and transaction information under
          its own policies. TH Hunter receives purchase status and
          transaction information needed to complete the purchase. We do
          not directly receive or store your full payment card details.
          {"\n\n"}
          Interactions with the support purchase feature may be recorded
          through Firebase Analytics. Google services may also process
          purchase-related information for transaction and measurement
          purposes.
        </Section>

        <Section title="Accounts and personal information">
          TH Hunter does not require account creation, and we do not
          operate a user account database for the app.
          {"\n\n"}
          Third-party services such as Google AdMob, Firebase Analytics,
          and Google Play may process information as described in this
          policy, including device and app instance identifiers.
        </Section>

        <Section title="Data sharing">
          TH Hunter does not sell your personal collection records
          or upload your collection photos to third parties.
          {"\n\n"}
          Advertising, analytics, billing, affiliate, and backend
          providers may process usage, technical, or transaction
          information to provide their services, subject to their
          privacy policies and applicable laws.
          {"\n\n"}
          Analytics and advertising information may be exchanged between
          linked Google services for measurement, reporting, and
          monetization purposes.
        </Section>

        <Section title="Data security">
          TH Hunter uses HTTPS connections to communicate with its
          backend and integrated services.
          {"\n\n"}
          Personal collection records and photos are stored locally on
          your device. Their protection also depends on your device's
          security settings and operating system. No method of electronic
          storage or transmission can be guaranteed completely secure.
        </Section>

        <Section title="Data retention and deletion">
          Collection records and photos stored locally remain on your
          device until you remove them through available app controls,
          clear the app's data, or uninstall the app, subject to your
          device's backup settings.
          {"\n\n"}
          The Reset Entire Collection feature removes collected-car
          records and duplicate quantities while retaining personal
          photos and catalog data.
          {"\n\n"}
          Resetting your collection, clearing app data, or uninstalling
          the app does not necessarily delete previously transmitted
          analytics, advertising, or transaction information.
          {"\n\n"}
          Data processed by Google and other providers may be retained
          according to applicable service settings, their respective
          policies, and legal requirements.
          {"\n\n"}
          You may contact us to request information about your data,
          exercise applicable privacy rights, or request deletion of
          information associated with TH Hunter. Our ability to identify
          individual analytics records may be limited because the app
          does not require user accounts.
        </Section>

        <Section title="Children's privacy">
          TH Hunter is intended for collectors and is not specifically
          directed toward children. We do not knowingly request personal
          information directly from children.
          {"\n\n"}
          Advertising, analytics, and purchase functionality are provided
          through Google services and are subject to applicable platform
          policies and legal requirements.
        </Section>

        <Section title="Changes to this policy">
          We may update this Privacy Policy to reflect changes in
          TH Hunter, its services, or applicable requirements. Updated
          versions will include a revised date and will be made available
          through the app.
        </Section>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact</Text>
          <Text style={styles.body}>
            If you have questions about this Privacy Policy or TH Hunter's
            data practices, contact:
          </Text>

          <Pressable
            onPress={openPrivacyEmail}
            accessibilityRole="link"
            style={styles.emailButton}
          >
            <Ionicons name="mail-outline" size={17} color="#FBBF24" />
            <Text style={styles.emailText}>{PRIVACY_EMAIL}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.body}>{children}</Text>
    </View>
  );
}
