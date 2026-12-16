# The Bullpen

A shared quiet indicator for 22 desks. Each desk can request quiet voices or silence, extend a timer, change levels or end early. The highest active level wins. The banner shows the latest end time for that level. Expired requests are ignored using Firebase server time offset. The last expired record per desk stays in the database until replaced or cleared. No microphone access.

## Handoff and first deployment

Target **etcbullpen** only. Anonymous Authentication was enabled in the console. No production deploy was verified. The rules and two simultaneous browser sessions were tested locally with Firebase emulators. Production CLI setup still needs a smoke test.

1. Use an authorized Google account for [etcbullpen](https://console.firebase.google.com/project/etcbullpen/overview). Confirm this is a dedicated project before deploying. Use numbered data for the pilot until cleared for institutional use.
2. In Firebase Console open Realtime Database, create the default database in Iowa (us-central1) in locked mode if missing. Do not use Firestore or test mode. In Project Overview register a Web app named The Bullpen if absent. No SDK snippet needed. Verify Authentication → Sign-in method → Anonymous is enabled. Stay on Spark. No Functions, Analytics or billing upgrade needed.
3. Install Node 22 or 24 and npm. From a private checkout run the following on your own Mac. GitHub Desktop or Download ZIP also works. No global CLI installation needed.

~~~sh
npm ci
npx firebase login
npx firebase apps:list --project etcbullpen
npx firebase database:instances:list --project etcbullpen
npm run launch
~~~

Launch builds the site, checks existing passes, creates private invitations, deploys rules, seeds desk labels and deploys Hosting. It replaces the database rules, room roster and default Hosting site. Use only with this dedicated project. For names, put a 22-string JSON array in roster.private.json beside package.json before launch. The default roster.json contains only numbered labels. Check spelling and order. Desks 1–3 are the end nook and student desk, 4–10 are glass offices, 11–20 run along the windows, 21–22 are near the entrance.

4. Open links.private.txt locally. Open one link in a normal browser profile and another in a separate profile. Enable alerts in one, start quiet in the other and check both screens. Request silence, end silence and verify quiet returns. End the remaining call. Check that a fresh unauthenticated browser sees only the gate and sample mode at https://etcbullpen.web.app. If setup fails check /__/firebase/init.json on Hosting for a databaseURL and verify the default RTDB exists.
5. Share each individual link privately with its desk owner. Never share the whole file or paste invitations into AI tools. Each reusable URL is a bearer credential, not verified employee identity. Anonymous auth alone cannot read the room. Anyone with a valid invitation can read the roster and requests and write the associated desk. Leave this desk signs out locally. To revoke a link remove the matching entry under /passes in the Firebase console and clear the desk call. Keep desk.private.json and links.private.txt backed up privately. Launch refuses to overwrite mismatched passes.
6. For code updates run npm run deploy. For a custom domain use Hosting → Add custom domain, apply the displayed DNS records, wait for TLS, then replace the hostname in your private invitations. Sign in again at the new origin and enable alerts there. Run npx firebase logout when done.

## Development

Use npm test with Java 21 or newer for database rules tests. The browser emulator route is http://127.0.0.1:8080/?emulator with the local Auth and Realtime Database emulators and a seeded desk invitation fragment. Build with npm run build and serve public locally. The office opens directly for joined members. First-time users open their desk invitation.

Desk owners can set a display name and a role-inspired accessory, or upload an optional image. Uploaded images are cropped and re-encoded as small JPEGs before being stored with the desk profile. Profile data and optional call notes are visible to members. Names in roster.private.json are optional prefilled labels. Existing users can choose a name under Customize my desk without reseeding desk invitations. Notes are limited to 160 characters and appear in the desk details.

main.js handles Firebase Auth, Realtime Database subscriptions, meetings and browser notifications. office.js draws the rotated SVG floor plan. public contains Hosting assets. Generated app.js is excluded from Git and rebuilt by npm. database.rules.json denies access by default. Member records map anonymous user IDs to private keys, passes map keys to desks, and room contains roster and calls. Only the CLI operator provisions passes. The displayed desk comes from the invitation prefix and authorization is enforced by the key in database rules.

Desktop alerts require permission, HTTPS and a running tab. Alerts fire on a rise in room level caused by another desk. Sleeping or closed tabs may miss alerts. No push service, Slack, extension or calendar integration yet. The favicon and tab title reflect the requested level. Review pilot permissions, expired record cleanup and link rotation before wider use.
