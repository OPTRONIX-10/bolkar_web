# Bolkar officials' dashboard

The web dashboard of **Bolkar**, a voice-first app that helps Indian citizens apply for government schemes by
speaking. Block office officials use it to publish schemes and review applications.

| Project | Repository |
| --- | --- |
| Backend (FastAPI) | https://github.com/OPTRONIX-10/bolkar_backend |
| Citizen app (Flutter) | https://github.com/OPTRONIX-10/bolkar_mobile |
| **Officials' dashboard (this one)** | https://github.com/OPTRONIX-10/bolkar_web |

## Run everything with Docker

The [submission repository](https://github.com/OPTRONIX-10/scaler-x-whisperflow-hack) starts the backend, citizen app
and dashboard with `docker compose up --build`, at http://localhost:3000. No keys are needed.

## Run

Needs Node.js 22.12 or newer. Start the [backend](https://github.com/OPTRONIX-10/bolkar_backend) first.

```bash
git clone https://github.com/OPTRONIX-10/bolkar_web.git
cd bolkar_web
npm install
npm run dev
```

Open http://localhost:5173 and enter the demo access code `block-office-demo`.

To use another backend, copy `.env.example` to `.env` and set `VITE_API_URL` (default `http://localhost:8000`) and add this site's origin to the
backend's `BOLKAR_CORS_ORIGINS`.

## Features

**Applications**
- Sorted into Eligible, Needs correction and Not eligible by the published rules.
- Each failed rule is shown with the document it came from and the value found.
- Approve, reject or request a correction. The official previews what the citizen will hear, in their language.
- A decision on an outdated version is refused, so a resubmission is never decided by mistake.

**Schemes**
- Upload a form PDF and an eligibility PDF to get a draft of questions, documents and rules.
- Edit the draft as a form or as JSON. It must be reviewed and published before citizens see it. Saving an
  edit returns a scheme to draft.

**Audit log**
- Extractions, interpretations, submissions and decisions, with identity numbers masked.

## Code

React, TypeScript and Vite, with no UI library.

```text
src/
  pages/           Login, Applications, Review, Schemes, SchemeEditor, Audit
  api.ts           Backend client
  hooks.ts         Loading, polling and actions
  components.tsx   Shared components
  format.ts        Labels and number formats
  types.ts         Backend models
  styles.css
```

## Check

```bash
npm run build
```

This type-checks and builds. There are no automated UI tests yet.

## Limits

- All officials share one demo access code, kept in the browser tab. There are no individual accounts.
- Without a Claude key on the backend, PDF extraction only recognises common pension-form words, and an
  official's typed note reaches the citizen in the language it was written in.

Use fictional data only.
