# Nearby Aid Now

An Expo React Native app for Android and iOS with an Express API and MongoDB. The native client uses RTK Query for authenticated requests, caching, invalidation and chat updates.

## Run locally

Use Node 22.13 or newer in the 22.x series. Install dependencies with `npm ci` and copy `.env.example` to `.env`. Set `MONGODB_URI` to a MongoDB Atlas database or a local replica set. Request messaging and account deletion use transactions.

Leave `EXPO_PUBLIC_API_URL` empty for local Expo development. The browser or Metro bundle hostname supplies the API host on port 4000. Set an explicit URL for a separately hosted API, an Expo tunnel, or a production mobile build.

Run `npm run web` to start the backend and Expo web together, or `npm start` for the Expo platform menu. Use Ctrl+C to stop both. If another service already uses the API port, the development launcher chooses a free port and passes it to Expo. Local verification codes appear in this terminal when `DEV_EMAIL_CONSOLE=true`.

## Deploy the web app

Use a Node web service that keeps a process running and restarts it after failures or deployments. Configure Node 22.13+ (22.x), a build command of `npm ci && npm run build`, and a start command of `npm run serve`. The service serves the exported website and its API on the same HTTPS domain. Leave `EXPO_PUBLIC_API_URL` empty for this setup. The host supplies `PORT`.

Set `MONGODB_URI`, `RESEND_API_KEY`, and a verified `MAIL_FROM` in the hosting service's environment. Allow the host's outbound IP to access Atlas. The production launcher disables console email verification. For continuous availability, choose a service configuration that stays awake between requests.

## Maps and notifications

Configure `ANDROID_MAPS_API_KEY` for the Android application and signing certificate. iOS uses Apple Maps. Supply your own Expo project ID in `EXPO_PUBLIC_EAS_PROJECT_ID`, configure FCM/APNs credentials, and set `GOOGLE_SERVICES_FILE` to your Android Firebase configuration before a native build. Enable nearby notifications in Profile on each device.

## Project layout

- `src/components` contains shared native screen, card, button, input and loading components.
- `src/screens` groups discovery, profile and account, chat, and moderation flows.
- `src/data` contains the Redux store, RTK Query endpoints, secure session storage and device integrations.
- `server/routes` groups the authenticated MongoDB API by feature. Moderator accounts require a server-managed boolean `moderator` field on the user document.

The application starts with an empty MongoDB database. Existing Supabase records, uploaded media and credentials require a separate data transfer before a production cutover.
