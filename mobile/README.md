# DinoMeals app (App Store + Google Play)

A native shell (Capacitor 8) around https://dinomeals.app. Menu, orders and admin changes on the
website show up in the app right away, with no app update needed.

App ID: `app.dinomeals.order` · Name: DinoMeals

## Native features (needed for Apple's review)
- Phone notifications (Firebase → Android + iPhone), via the bell in the app
- Apple Pay / Google Pay: Stripe's page opens in the in-app browser
- Native share sheet, haptic taps, Android back button, splash screen, offline screen

## First-time setup (on the PC)
1. Install Node 20+, Android Studio (with an emulator), and VS Code.
2. `cd mobile` → `npm install`
3. `npx cap add android` → `npm run assets` → `npx cap sync`
4. `npm run android` → Run ▶ on the emulator

## iPhone (needs a Mac with Xcode)
`npx cap add ios` → `npm run assets` → `npx cap sync` → `npm run ios` → Run in the Simulator.

## Still needed from Juan
- D-U-N-S number for Dino Meals LLC
- Apple Developer ($99/yr) and Google Play Console ($25) accounts in the LLC's name, with Orlando invited
- A Firebase project for notifications → paste its service-account JSON in Vercel as `FCM_SERVICE_ACCOUNT`
