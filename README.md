# LUGHATANA mobile app and translation service

Native Android and iPhone project with a Node translation API. Translation projects stay on the phone. When a user confirms an AI request, the API sends the request to OpenAI and returns a draft; the server does not intentionally store translation text.

## Current setup

- GitHub source: https://github.com/jamea1784/lughatana-localization-app
- Translation API: https://lughatana-translation-api.onrender.com
- API health check: https://lughatana-translation-api.onrender.com/health
- Privacy policy: https://jamea1784.github.io/lughatana-localization-app/privacy.html
- The OpenAI key is stored as the private OPENAI_API_KEY environment variable in Render. Never put it in the app or GitHub.
- The API uses Render's free service tier. It can sleep when idle, so the first request after inactivity may take 50 seconds or more.

## What is implemented

- 22 Arabic-speaking markets, country-aware dialect notes, audience and tone choices.
- App string-key editor, on-device persistence, nested and flat JSON import, per-market JSON export, and reviewed status.
- Confirm-before-send AI translation. Source, context, glossary, and market settings go to the configured API.
- Backend proxy using the OpenAI Responses API. The secret key stays on the server.
- AI brief sharing, in-app privacy information, and local-data deletion.
- Public privacy policy at the link above and at the API's /privacy route.

## Run the mobile app

Install Node.js LTS (which includes npm), then run from this folder:

npm install
npx expo start

The app defaults to the live API URL. For a different API host, copy .env.example to .env and set EXPO_PUBLIC_API_URL to that host's origin. Never put an OpenAI key in .env or app code.

## Build for Google Play

Configure Expo Application Services (EAS):

npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android --profile production

Create the app in Google Play Console with package ID com.lughatana.localization, upload the signed Android App Bundle, complete the store listing, Data safety and content rating, and use the privacy policy URL above. Start with a testing track before requesting production rollout.

## Before public launch

- Build and test the Android App Bundle on a physical device. This workspace does not have npm or EAS available, so that build has not been generated here.
- Review dialect output with qualified in-market linguists. AI output is a draft, not certified localization.
- Keep the privacy policy aligned with actual data flows and providers.
- The API has an in-memory per-IP rate limit but no user authentication or persistent quotas. Add durable abuse limits and monitoring before promoting beyond a controlled launch, and set provider-side spend limits.
