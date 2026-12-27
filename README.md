# AMS Physics

Guided physics lessons built around a 3D sound wave simulator. Live at https://ams-physics.web.app.
Only the `public/` folder is published. Keep keys and class lists out of it.

| Path | What it does |
| --- | --- |
| `public/course/content/sound.js` | The Sound unit: every word, task and question |
| `public/course/` | The lesson, sign-in and teacher pages |
| `public/explore.html` | The simulator (Free explore, and the scene inside lessons) |
| `firestore.rules` | Who can read and write saved work |
| `scripts/create-accounts.mjs` | Makes accounts from a roster |

## Classes

A teacher makes classes on the My classes page, each with a name, a period and its own 6-character join code.
Students need an account first; then they type the code on their home page. Deleting a class or taking a
student out of one keeps the student's account and work.

## Accounts

First get a key from the Firebase Console (Project settings > Service accounts > Generate new private key) and
save it here as `service-account.json`. Git ignores it. Never share it.

There is one teacher account. This makes it, or changes its password; it asks for the password privately:

    npm run teacher -- amsteacher

Students sign in with the part of their school email before the @. The roster file has the same format as
ticketapp's `roster.config.json` (see `scripts/roster.example.json`). Check it first; this changes nothing:

    npm run accounts -- path/to/roster.config.json --students-only --dry-run

To make the student accounts for real:

    GOOGLE_APPLICATION_CREDENTIALS=service-account.json npm run accounts -- path/to/roster.config.json --students-only --project ams-physics

Running it again is safe: accounts that exist are skipped. Add `--update-passwords` after changing passwords.

## Trying it on this computer

Needs Node and Java 21 or newer. On localhost the app uses local test accounts, never the real ones.

    npm install
    npm run emulators     # leave running
    npm run seed          # in a second terminal: makes the test accounts (listed in scripts/seed-emulators.mjs)
    npm run site          # then open http://localhost:8347

## Putting it live

    npx firebase-tools@15.38.1 deploy --only hosting,firestore:rules

The Firebase project is `ams-physics`.
