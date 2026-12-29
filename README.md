# FUASK Connect

FUASK Connect is the campus platform for the Federal University of Applied Sciences, Kachia.

## Frontend setup

1. Install dependencies: `npm ci`.
2. Copy `.env.example` to `.env`.
3. Set `EXPO_PUBLIC_API_URL` to the public HTTPS origin of the FUASK Connect API.
4. Start the app with `npx expo start`.

Only non-sensitive public configuration may use the `EXPO_PUBLIC_` prefix. Expo embeds these values in the client bundle. Never put passwords, access tokens, database URLs, signing secrets, service-role keys, or third-party secret keys in frontend environment variables or source code.

## Secret history warning

**If any credential or secret was ever committed to this repository, immediately revoke and rotate it.** Removing a secret from the current files does not remove it from Git history, forks, clones, release archives, or build logs. Review the full Git history with a secret scanner and rotate any exposed credentials at their issuing provider.

Never commit `.env`, local environment files, signing credentials, or service-account files. The committed `.env.example` contains placeholders only.
