# Diecast Treasure Hunter (TH Hunter)

<img src="docs/splash-icon.png" alt="TH Hunter app icon" width="96" />

**Find your next Treasure Hunt.** TH Hunter is an independent Android app for Hot Wheels collectors. Discover Treasure Hunts (TH) and Super Treasure Hunts (STH), organize your collection, track duplicates, and plan your next hunt.

[<img src="docs/assets/branding/google-play-badge.png" alt="Get it on Google Play" width="180" />](https://play.google.com/store/apps/details?id=com.simonreact.thhunter)

[Official website](https://simoncodessomething.github.io/TH-Hunter/) · [Support](https://simoncodessomething.github.io/TH-Hunter/support/) · [Privacy policy](https://simoncodessomething.github.io/TH-Hunter/privacy-policy/)

**Current Android release:** 1.3.0 (version code 20)

## App features

- **Hunt:** Browse confirmed TH and STH releases by year, case, and hunt type; see outstanding finds.
- **Browse:** Search the catalog, inspect car images and identification details, and filter by year or type.
- **Treasure Box:** Mark cars as collected, manage quantities and duplicates, and add personal car photos.
- **Progress:** View overall and year-specific collection completion.
- **Cheat Sheet:** Learn how to recognize Treasure Hunts and Super Treasure Hunts.
- **Find on eBay:** Open relevant eBay searches from car details, with affiliate attribution when enabled.
- **Catalog updates:** Receive refreshed reference data from Supabase. Previously downloaded catalog data is cached locally for offline use.

<p>
  <img src="docs/assets/screenshots/01-hunt.webp" alt="Hunt screen" width="210" />
  <img src="docs/assets/screenshots/02-browse.webp" alt="Browse screen" width="210" />
  <img src="docs/assets/screenshots/04-collection.webp" alt="Treasure Box" width="210" />
</p>
<p>
  <img src="docs/assets/screenshots/03-car-details.webp" alt="Car details" width="210" />
  <img src="docs/assets/screenshots/05-progress.webp" alt="Collection progress" width="210" />
  <img src="docs/assets/screenshots/06-cheat-sheet.webp" alt="Identification guide" width="210" />
</p>

## Platform and technology

| Component | Technology |
| --- | --- |
| Android app | React Native, Expo, TypeScript |
| Reference catalog | Supabase REST API and image storage |
| Local collection data | AsyncStorage and local photo storage |
| App analytics | Google Analytics for Firebase |
| Monetization | Google AdMob, approved eBay Partner Network integration, optional support purchases |
| Marketing website | Static HTML, CSS and JavaScript on GitHub Pages |

Android is the current public release platform. The website promotes the app and provides support and privacy information; it is not a browser-based collection manager.

## Local development

### Prerequisites

- Node.js and npm.
- Android Studio, Android SDK and an Android emulator or physical Android device with USB debugging enabled.
- Access to the project's Supabase catalog configuration.
- Native service configuration for Firebase and the other integrated SDKs as appropriate.

Clone the repository and install dependencies:

```bash
git clone https://github.com/simonCodesSomething/TH-Hunter.git
cd TH-Hunter
npm install
```

Create a local `.env` file with your Supabase project URL and publishable key:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Only use a client-safe publishable key. Never put a database password, service-role key, or other private credential in an `EXPO_PUBLIC_` variable or commit it to the repository.

Build and launch the Android development app:

```bash
npm run android
```

This app uses native Firebase, AdMob, and purchase modules, so use a native development build rather than Expo Go. For routine changes with an existing build, start Metro:

```bash
npm start
```

TypeScript check:

```bash
npx tsc --noEmit
```

### Website preview

From the repository root:

```bash
python3 -m http.server 8080 --directory docs
```

Open [http://localhost:8080](http://localhost:8080). The site is published from `main/docs` using GitHub Pages. Its analytics are optional and only load after the visitor accepts website analytics.

## Catalog and data management

The production catalog is managed in Supabase. At startup, TH Hunter checks the server catalog version and downloads updated data when required. A valid cached catalog can be used without re-downloading the full catalog.

Personal collection records, quantities, and photos stay on the user's device. No user account is required.

- `supabase/schema.sql` contains the original starter cars-table schema, not a complete production migration.
- `supabase/cars.csv` and `npm run export:cars` are catalog import/export tooling.
- Production catalog fields, metadata, affiliate configuration and app-version settings are managed separately. Review the live schema and use a non-production environment before applying imports or migrations.

## Analytics and affiliate links

The Android app records interaction events such as `view_car`, `collection_add`, `collection_remove`, `affiliate_click` and `share_app` through Firebase Analytics.

The eBay Partner Network integration is remotely configurable. Affiliate URLs include the campaign and catalog/source attribution, not individual-user identifiers. The app displays a commission disclosure near affiliate links.

The marketing website has a separate GA4 web data stream. Its opt-in `google_play_click` event identifies which download CTA was used. Website and Android analytics are separate streams.

## Repository structure

```text
TH-Hunter/
├── android/             Native Android project
├── ios/                 Native iOS project
├── src/
│   ├── components/      Reusable UI components
│   ├── data/            Catalog provider and reference data
│   ├── hooks/           Remote configuration, consent and app updates
│   ├── screens/         Hunt, Browse, Collection, Progress and About
│   ├── services/        Analytics, affiliate links and app version services
│   ├── styles/          App styles
│   └── utils/           Local storage and collection utilities
├── supabase/            Starter schema and catalog CSV
├── scripts/             Catalog maintenance tooling
└── docs/                Public marketing website, support and privacy policy
```

## Development priorities

- Maintain accurate, confirmed TH/STH catalog records.
- Improve Android acquisition and engagement.
- Monitor affiliate performance and site-to-app traffic.
- Evaluate notification and collection-sharing improvements based on user demand.

## Disclaimer

TH Hunter is an independent collector utility and is not affiliated with, endorsed by, or sponsored by Mattel or Hot Wheels. Hot Wheels is a trademark of Mattel, Inc. Some eBay links are affiliate links that may earn a commission from qualifying purchases.

For questions and feedback, visit the [support page](https://simoncodessomething.github.io/TH-Hunter/support/).
