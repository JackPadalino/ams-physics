# AMS Physics

Guided physics lessons built around a 3D sound wave simulator. Live at https://ams-physics.web.app.
The lessons and teacher pages are a React app in `src/`. The simulator is a separate page that lessons show in a frame.
Building makes `dist/`, which is the only folder published. Keep keys and class lists out of `src/` and `public/`.

| Path | What it does |
| --- | --- |
| `src/App.jsx` | Which page shows for each address |
| `src/pages/` | A folder for each page, with the smaller components it's made of |
| `src/components/` | Components more than one page uses, like the top bar and pop-ups |
| `src/hooks/` | Shared behavior: who is signed in, saved work, loading, dragging |
| `src/lib/` | The rules with no page in them: the database, marking answers, class versions of lessons |
| `src/content/sound.js` | The Sound unit: every word, task and question |
| `src/styles/` | One style file for each part of the site |
| `public/explore.html` | The simulator (Free explore, and the scene inside lessons) |
| `firestore.rules` | Who can read and write saved work |
| `scripts/create-accounts.mjs` | Makes accounts from a roster |

## Classes

A teacher makes classes on the My classes page, each with a name, a period and its own 6-character join code.
Put the site address and the code on the board: new students choose Join a class and enter the code, their name and
their school email. Next time they sign in with that email and the student password, which is the same for everyone
(`STUDENT_PASSWORD` in `src/lib/firebase.js`). Students who already have an
account type a new code on their home page. Deleting a class or taking a
student out of one keeps the student's account and work.

## Editing lessons

Each class can have its own version of a lesson. On a class's page, Edit lesson lets the teacher add, title, move and
delete sections (the lesson's steps), and add, change, move and delete questions. The originals stay in
`src/content/`. Only what a teacher changed is saved in the database, so a later change to `content/`
doesn't show up in the parts a class has already changed. `src/lib/versions.js` explains the format.

## Accounts

First get a key from the Firebase Console (Project settings > Service accounts > Generate new private key) and
save it here as `service-account.json`. Git ignores it. Never share it.

There is one teacher account. This makes it, or changes its password; it asks for the password privately:

    npm run teacher -- amsteacher

Students make their own accounts on the site with a join code. They all share one password, and anyone can read it in
the site's code, so a student who knows a classmate's email can sign in as them. Nothing checks that an email is really theirs.

There's also a script that makes student accounts from a list, if you ever want that instead. The roster file has the same format as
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
    npm run dev           # in a third: then open http://localhost:8347

## Putting it live

    npx firebase-tools@15.38.1 deploy --only hosting,firestore:rules     # builds first

The Firebase project is `ams-physics`.
