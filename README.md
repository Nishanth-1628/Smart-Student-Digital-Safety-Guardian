# Smart Student Digital Safety Guardian

A browser-based "Guardian Console" that helps students practice digital
safety habits: password strength, spotting phishing, healthy screen time,
and reporting incidents — all in one place.

**Stack:** plain HTML + CSS + JavaScript. No frameworks, no build step,
no server. JavaScript plays the role of the backend (see `js/backend.js`):
it exposes async, Promise-based functions like a real API would, but
persists everything to the browser's `localStorage` instead of a network
call, so all student data stays on that device.

## How to run

No installation needed.

1. Unzip the project.
2. Open `index.html` directly in any modern browser (double-click it, or
   right-click → Open With → your browser).

Optional (some browsers restrict local file access for certain features):
run a tiny local server from the project folder instead, e.g.
`python3 -m http.server 8000` and then visit `http://localhost:8000`.

## Project structure

```
smart-student-digital-safety-guardian/
├── index.html          # App shell + all views (dashboard, scans, quiz, etc.)
├── css/
│   └── style.css       # "Guardian HUD" design system
├── js/
│   ├── backend.js       # Simulated backend: data model, localStorage, async API
│   └── app.js            # Frontend controller: renders views, calls backend.js
└── README.md
```

## Features

- **Dashboard** — a shield-meter safety score blended from your other activity,
  a recent-activity log, badges, and a rotating safety briefing.
- **Password Scan** — transparent heuristic strength checker (length, character
  variety, common-password blocklist) with a live checklist and scan history.
- **Phishing Drill** — five realistic message scenarios; decide safe vs.
  suspicious and get an explanation either way.
- **Screen Balance** — log hours per activity for the day and see a simple
  bar breakdown against a healthy-range reference point.
- **Report Incident** — a private form for logging cyberbullying, suspicious
  messages, or unknown contact, with a simulated review status. Always
  paired with a reminder to also tell a trusted adult in real life.
- **Field Guide** — a filterable library of short, practical safety tips.

## Notes for whoever extends this

- All persistence goes through `GuardianBackend` in `js/backend.js` — the
  frontend (`app.js`) never calls `localStorage` directly. Swapping the
  storage layer for a real backend later means only rewriting `backend.js`.
- Data lives under the `guardianConsoleDB_v1` key in `localStorage`. The
  "Reset local data" button in the sidebar clears it.
- This is an educational tool, not a moderation or monitoring product —
  it doesn't send data anywhere, and it isn't a substitute for reporting
  real incidents to a parent, teacher, or platform.
