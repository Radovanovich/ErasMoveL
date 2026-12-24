# ErasMoveL — Native Android (Kotlin + Jetpack Compose)

ErasMoveL is a native Android application for Erasmus+ KA1 & KA2 project design, 2026/2027 Programme Guide consistency validation, European partner discovery, and collaborative proposal drafting.

## Tech Stack
- **Language & UI**: Kotlin, Jetpack Compose, Material Design 3, adaptive navigation (`NavigationBar` on compact screens, `NavigationRail` on tablets/foldables)
- **Architecture**: MVVM + Repository Pattern, Kotlin Coroutines & `StateFlow`, Navigation Compose
- **Backend & Security**:
  - Firebase Authentication via Android Jetpack `CredentialManager` (Google Sign-In)
  - Cloud Firestore (non-default database configured via `res/values/firebase_applet_config.xml`) with zero-trust `firestore.rules`
  - Firebase AI Logic (`gemini-4-hydrogen` + `gemini-3.5-flash-lite` fallback + offline deterministic rule engine fallback) & Firebase App Check
- **Local Preferences**: Jetpack DataStore (`erasmovel_local_prefs`) + offline network monitoring (`NetworkObserver`)

## Key Capabilities & Screens
1. **Auth (`AuthScreen`)**: Animated Erasmus+ gallery backdrop, 33 programme country selector, 29 UI language selector, Google Sign-In via Credential Manager.
2. **Studio (`StudioScreen`)**: Quick wizard for 6 KA1/KA2 action codes, target age groups, team participants, AI or manual workflow entry, mini European partner map, 2027 calendar, and live Erasmus+ updates.
3. **Interactive Europe Map (`EuropeMapScreen` + `EuropeVectorMap`)**: Lambert Azimuthal Equal-Area vector map with zoom/pan/tap pins, 33 programme + 8 conditional countries eligibility checker, partner announcement composer with 81 Turkish provinces/districts + EU cities geo-resolution.
4. **Co-Development Studio (`CoDevelopmentScreen`)**:
   - Full 10-step official KA1 (`KA122-SCH`, `KA122-ADU`, `KA121-VET`) & KA2 (`KA210-SCH`, `KA210-ADU`, `KA210-YOU`, `KA220-SCH`) form workflow with character counters, work package %100 allocator, KA1 unit-cost travel band calculator, and EU pre-submission legal declarations.
   - AI 10-Step Proposal Builder with missing-context clarification gate and per-section coherent regeneration.
   - Project Canvas with real-time `ConsistencyEngine` checks.
   - Strategy Review (Accept/Reject prediction) & 10-Expert Council with one-tap auto-enhancements.
   - Shared Room Tasks & 2027 Calendar, Version Snapshots & Room Comments.
   - Native Android export & share sheet (`erasmovel.euWebformSchemaV1` JSON and Markdown).
5. **Partners, Messages, Resources, Setup, Notifications, Settings, Help & Legal**: Full partner directory & colleague invites, adaptive 1/2-pane thread messaging, 33 National Agencies directory, institution OID & map pin setup, GDPR JSON export & full reset, dark/light theme & 29-language switcher.

## Opening & Building in Android Studio
1. Open the repository root in **Android Studio** (AGP 9.1.1+, JDK 17+).
2. Ensure `app/google-services.json` and `app/src/main/res/values/firebase_applet_config.xml` match your Firebase project.
3. Build or run with Gradle:
   ```bash
   ./gradlew :app:assembleDebug
   ./gradlew :app:bundleRelease
   ```
4. Verify Firestore security rules locally (with Firestore Emulator running on `127.0.0.1:8085`):
   ```bash
   FIRESTORE_EMULATOR_HOST="127.0.0.1:8085" node --test firestore.test.js
   ```
