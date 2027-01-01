# LUGHATANA mobile app and translation service

Native Android and iPhone project, with a Node translation API. The app stores translation projects on-device. The API sends a confirmed request to OpenAI and returns a draft; it does not intentionally persist text. The policy page is served at `/privacy` after API deployment.

## What is implemented
- 22 Arabic-speaking markets, country-aware dialect notes, audience and tone choices.
- App string-key editor, local persistence, nested/flat JSON import, per-market JSON export and reviewed status.
- Confirm-before-send AI translation button. Source, context, glossary and market settings are sent to the configured API.
- Backend proxy using the OpenAI Responses API. The secret key stays on the server, never in the app package.
- AI brief share flow, in-app privacy policy and local-data deletion.
- Privacy policy at `api/public/privacy.html`, served from the API as `/privacy`.

## Required external setup before the AI button can work
1. Install Node.js LTS (which includes npm) on the build computer.
2. Create an OpenAI API key with billing and limits in your own API project. **Do not send the key in chat or put it in the app.**
3. Push this `mobile-app` folder to a private or public GitHub repository you control.
4. In Render, create a Web Service from that repository. Set the root directory to `api`, build command to `npm install`, and start command to `npm start`. Add `OPENAI_API_KEY` as a secret environment variable, and `OPENAI_MODEL=gpt-6.2-sol`.
5. After deployment, open `https://YOUR-RENDER-SERVICE.onrender.com/health` and `/privacy`. Put the first URL's origin in a local `.env` file as `EXPO_PUBLIC_API_URL=https://YOUR-RENDER-SERVICE.onrender.com`. Do not include `.env` in source control.
6. Give the same public `/privacy` URL to Google Play Console. The API and mobile app must be released from the same source version.

## Run the mobile app
From this folder:

```sh
npm install
npx expo start
```

For Google Play production builds, configure an Expo account and EAS CLI:

```sh
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android --profile production
```

Create the app in Play Console with package ID `com.lughatana.localization`, upload the signed Android App Bundle, complete the store listing, Data safety, content rating and privacy policy fields, then use a testing track before requesting production rollout.

## Release risks / remaining production work
- The OpenAI key, Render service and Play Console cannot be configured from source alone. The app will show “AI service not connected” until the API is deployed and its URL is included in a new app build.
- The API has a small in-memory per-IP rate limit, but no user authentication or persistent quotas. Add authentication, durable abuse limits and monitoring before promoting beyond a controlled launch. Set provider-side spend limits.
- The privacy policy must stay accurate if the data flows, provider, hosting, storage or account features change. It needs an active public HTTPS URL; the local file itself is not sufficient for Play Console.
- The app has not been built into a signed Android App Bundle or tested on a physical device in this environment because npm/EAS are not installed here.
- Get native in-market review for dialect outputs. AI output is a draft, not certified localization.
