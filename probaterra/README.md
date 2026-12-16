# Probaterra — MVP

A B2B LegalTech tool that automates cross-border probate schedules, travel
timelines, and immigration overstay mitigation letters for estate lawyers.

This is a working MVP: real email/password authentication with per-lawyer
saved case history, a multi-step intake wizard, mock OCR flight-ticket
extraction, an automatic overstay calculator, a PDF generation engine with
a watermarked preview, and a mock Stripe paywall that unlocks a clean,
verification-stamped final document.

---

## Quick start

```bash
npm install
npm run dev
```

Open **http://localhost:3000**, click **"Start a Case,"** and register an
account (or log in if you already have one). A `data/` folder is created
automatically on first run to store users and cases — see "Authentication
& data storage" below.

> **Note on fonts:** the project uses `next/font/google` (Geist, Geist Mono,
> Source Serif 4). This needs outbound access to `fonts.googleapis.com` the
> first time you build/run — normal on any real machine or deployment
> (Vercel, etc.). If you're running inside a network-locked sandbox without
> that access, swap the three `next/font/google` imports in
> `src/app/layout.tsx` for system fonts to build offline.

> **Note on a console warning:** you may see `The "middleware" file
> convention is deprecated. Please use "proxy" instead.` This is a very
> recent Next.js 16 naming change; `middleware.ts` still works correctly
> (route protection is fully tested) and remains the documented convention
> as of this build. Safe to ignore, or rename to `proxy.ts` later if you'd
> like to track the new convention.

---

## Authentication & data storage

- **Auth:** real [Auth.js (NextAuth v5)](https://authjs.dev) with a
  Credentials provider (email + password), bcrypt-hashed passwords, and
  JWT sessions.
- **Protected routes:** `/wizard`, `/cases`, and the `/api/documents/*`,
  `/api/ocr/*`, `/api/checkout/*`, `/api/cases/*` API routes all require a
  session — enforced in `src/middleware.ts`. The landing page (`/`),
  `/login`, and `/register` stay public.
- **Data storage:** a lightweight **JSON file store**
  (`src/lib/db/store.ts`), writing to `data/users.json` and
  `data/cases.json`. This was a deliberate MVP choice — it needs zero
  native binaries and zero external database service, so `npm install &&
  npm run dev` just works anywhere. It is **not** safe for concurrent
  writers or multi-instance deployment; see "Upgrading to production"
  below for the swap to a real database.
- **Case history:** every case a lawyer starts is saved (`draft` →
  `previewed` → `finalized`) and scoped to their account — one user can
  never read another user's case, even by guessing the case id (enforced
  in `getCaseById`). Visit **/cases** to see saved cases and resume any of
  them back into the wizard at the Review step.

---

## What's real vs. mocked in this MVP

| Layer | Status | Where |
|---|---|---|
| Authentication | **Real** — Auth.js v5, bcrypt password hashing, JWT sessions | `src/lib/auth.ts`, `src/lib/auth.config.ts` |
| User & case storage | **Real, file-based** — JSON store, not a production database | `src/lib/db/store.ts` |
| Multi-step intake wizard | **Real** — full React state, validation | `src/components/wizard/` |
| Presence / overstay calculator | **Real logic** | `src/lib/presence.ts` |
| PDF generation (3 documents) | **Real** — pdf-lib, runs server-side | `src/lib/pdf/` |
| Diagonal watermark | **Real** — pdf-lib drawing, tiled + centered | `src/lib/pdf/watermark.ts` |
| Verification time-stamp | **Real artifact, mock trust model** — SHA-256 digest formatted as a stamp; not a legally binding signature | `src/lib/pdf/verification.ts` |
| OCR flight-ticket extraction | **Mocked** — deterministic fake data, same output shape a real OCR call would return | `src/lib/ocrMock.ts` |
| Stripe checkout | **Mocked** — in-memory session store mirroring real Stripe's shape | `src/lib/stripeMock.ts` |

Every mock is isolated in its own file behind the same interface a real
integration would use, so swapping it out later doesn't require touching
calling code. See "Upgrading to production" below.

---

## User flow

0. **Register / Log in** — a lawyer creates an account (name, optional
   firm, email, password) or logs in. `/wizard` and `/cases` are
   inaccessible without a session; visiting either while logged out
   redirects to `/login?callbackUrl=...` and returns you to where you were
   headed after a successful login.
1. **Estate Basics** — deceased's name, date of death, country of domicile,
   target jurisdiction, plus optional case reference and filing lawyer
   details (used on the generated documents).
2. **Flight Ticket Uploader** — drag-and-drop PDF/image tickets. Each
   upload is sent to `/api/ocr/extract`, which returns airline,
   departure/arrival dates, origin, and destination.
3. **Presence Calculator** — sums consecutive days present in the target
   jurisdiction from the flight data. At **90+ days**, an "Overstay
   Detected" flag appears and a mitigation letter is queued for
   generation.
4. **Review & Generate** —
   - **Generate Document Preview** calls `/api/documents/generate`,
     which returns a watermarked PDF packet (1–3 documents), and saves
     the case (status `previewed`) to the lawyer's account via
     `/api/cases`.
   - The preview opens in an in-browser modal with a heavy diagonal
     **"PREVIEW ONLY — PAY TOKEN TO REMOVE"** watermark on every page.
   - **Download Official Document (1 Token)** opens a mock Stripe
     checkout (`/api/checkout` → `/api/checkout/confirm`).
   - On simulated payment success, `/api/documents/finalize` re-generates
     the packet **without** the watermark, adds a verification stamp
     footer, the browser automatically downloads the PDF, and the case is
     saved again (status `finalized`).
5. **My Cases** (`/cases`) — every case the lawyer has touched is listed
   here with its status and overstay flag. Clicking **Open** resumes the
   case directly into the wizard's Review step via `/wizard?resume=<id>`.

---

## Document packet

Every packet always includes:

1. **Affidavit of Assets & Lineage** — standardized inheritance
   declaration, lightly adapted per target jurisdiction.
2. **Chronological Travel Timeline Schedule** — a table of every flight
   leg plus the presence-calculation summary box (total days, threshold,
   overstay flag).

Conditionally included:

3. **Overstay Penalty Mitigation Letter** — only generated when total
   presence ≥ 90 days. A formal petition to the immigration authority of
   the target jurisdiction, explaining the overstay was caused by the
   decedent's illness/passing and requesting a fine waiver.

---

## Directory structure

```
data/                             JSON file store (gitignored, created on first run)
  users.json
  cases.json

src/
  middleware.ts                   Route protection (Edge-safe — see auth.config.ts)

  app/
    page.tsx                      Landing page (public, auth-aware header)
    layout.tsx                    Root layout, fonts, metadata, SessionProvider
    providers.tsx                 Client-side SessionProvider wrapper
    globals.css                   Tailwind v4 entry + theme tokens
    login/page.tsx                Login form
    register/page.tsx             Registration form
    wizard/
      page.tsx                    Protected; supports ?resume=<caseId>
    cases/
      page.tsx                    Protected; lists the user's saved cases
    api/
      auth/
        [...nextauth]/route.ts    NextAuth handler (session, sign in/out)
        register/route.ts         POST — create a new user account
      cases/
        route.ts                  GET list / POST create-or-update a case
        [id]/route.ts             GET a single case (ownership-checked)
      ocr/extract/route.ts        POST — mock OCR extraction
      documents/generate/route.ts POST — watermarked preview packet
      documents/finalize/route.ts POST — clean + stamped packet (paid only)
      checkout/route.ts           POST — create mock Stripe session
      checkout/confirm/route.ts   POST — confirm mock payment

  components/
    AppHeader.tsx                  Authenticated header (user name, My Cases, log out)
    ui/                            Hand-rolled shadcn-style primitives
      button.tsx, card.tsx, input.tsx, label.tsx, select.tsx,
      badge.tsx, progress.tsx, dialog.tsx
    wizard/
      WizardShell.tsx              Renders the active step
      ProgressSteps.tsx            Step indicator bar
      StepEstateBasics.tsx         Step 1
      StepFlightUpload.tsx         Step 2 (dropzone + OCR calls)
      StepPresenceCalculator.tsx   Step 3 (overstay warning)
      StepReview.tsx               Step 4 (generate/preview/pay/download, saves case)
    documents/
      PdfPreviewModal.tsx          Watermarked PDF viewer + paywall CTA
      PaywallCard.tsx              Mock Stripe checkout form
    cases/
      CasesList.tsx                Saved-case cards with status + resume link

  lib/
    types.ts                       Shared domain types (incl. User, SavedCase)
    utils.ts                       cn(), formatters, id generator
    presence.ts                    Overstay calculation (pure functions)
    ocrMock.ts                     Mock OCR engine
    stripeMock.ts                  Mock Stripe session store
    auth.ts                        Full Auth.js config (Node runtime — Credentials provider)
    auth.config.ts                 Edge-safe Auth.js config (used by middleware)
    db/
      store.ts                     JSON file-based user & case persistence
    pdf/
      affidavit.ts                 Document 1 renderer
      travelTimeline.ts            Document 2 renderer
      mitigationLetter.ts          Document 3 renderer (conditional)
      watermark.ts                 Diagonal "PREVIEW ONLY" overlay
      verification.ts              SHA-256 verification stamp generator
      buildPacket.ts               Orchestrates the full packet build

  store/
    wizardStore.tsx                React context holding wizard state, supports resume

  types/
    next-auth.d.ts                 Session type augmentation (adds user.id)
```

---

## Key design decisions

- **Edge-safe vs. Node auth config split.** `src/middleware.ts` runs in
  the Edge runtime, which doesn't support Node built-ins (`fs`, `path`).
  Auth.js config is therefore split: `auth.config.ts` (Edge-safe, no
  database/bcrypt, used by middleware) and `auth.ts` (full config with
  the Credentials provider, used by the API route and server components).
  This is the documented Auth.js v5 pattern for any provider that needs
  Node APIs.
- **File-based data store, not a database engine.** Chosen specifically
  because this sandbox/environment's network policy blocks the binary
  downloads that Prisma and `better-sqlite3` need at install time — and
  more importantly, because it means `npm install && npm run dev` works
  immediately for *anyone*, with zero native build tooling, zero Docker,
  zero external service. It is explicitly not concurrency-safe; see
  "Upgrading to production."
- **Ownership-scoped reads, not just writes.** `getCaseById(caseId,
  userId)` checks ownership before returning anything — a malicious or
  buggy client can't read another lawyer's case by guessing or
  incrementing an id. Verified with a live cross-account test during
  development (second account always got a clean 404).
- **pdf-lib over Puppeteer.** No headless Chromium to manage, smaller
  deploy footprint, and precise control over watermark placement —
  important since the watermark has to survive cropping/printing attempts.
- **Server-side payment gate.** `/api/documents/finalize` checks the mock
  session's `status === "paid"` server-side before generating the clean
  PDF. The client never gets to just *claim* it paid — same pattern you'd
  use with a real Stripe webhook.
- **OCR/Stripe mocks return real-shaped data.** `FlightRecord` and
  `CheckoutSession` are the same types a production integration would
  populate, so the wizard, presence calculator, and PDF engine don't know
  or care that the data is mocked.

---

## Upgrading to production

### Real database (replace the JSON file store)
Replace `src/lib/db/store.ts` with a real database client — Postgres +
Prisma or Drizzle are natural fits, both pairing well with Auth.js's
official adapters. Every function in `store.ts`
(`getUserByEmail`, `createUser`, `listCasesForUser`, `getCaseById`,
`upsertCase`) has a 1:1 equivalent in a real ORM, so no caller code
should need to change — just the implementations. If you do move to
Prisma, also swap `src/lib/auth.ts` to use `@auth/prisma-adapter` instead
of the manual `authorize()` lookup. Note: this repo originally targeted
Prisma + SQLite, but Prisma's engine binaries and `better-sqlite3`'s
native build both need binary downloads that may be blocked in
network-locked environments (sandboxes, some CI runners, offline
machines) — the file-based store sidesteps that for local development,
but a real deployment should use a proper database regardless.

### Real OCR (Tesseract.js or Google Cloud Vision)
Replace the body of `extractFlightDataMock` in `src/lib/ocrMock.ts` (called
from `src/app/api/ocr/extract/route.ts`). For images, run the buffer
through Tesseract.js's `recognize()`; for PDFs, rasterize the first page
then run the same pipeline, or send straight to Vision's
`documentTextDetection`. Feed the recognized text into a small parser
(regex or a structured-output LLM call) to populate the same
`FlightRecord` fields — no caller code changes.

### Real Stripe
Replace `src/lib/stripeMock.ts`:
- `createMockCheckoutSession` → `stripe.checkout.sessions.create(...)`
  with a real `price` and `success_url`/`cancel_url`.
- `confirmMockPayment` → a `/api/webhooks/stripe` route that verifies the
  Stripe signature and listens for `checkout.session.completed`. **Never**
  trust a client-supplied "I paid" flag in production.
- Swap `PaywallCard.tsx`'s static card inputs for Stripe Elements.

### Real verification stamping
`src/lib/pdf/verification.ts` currently produces a SHA-256 digest
formatted as a stamp — useful for "this is the paid copy" signaling, but
not a legally binding signature. For real evidentiary weight, integrate
an actual signing flow (PKCS#7/CAdES detached signature, an RFC 3161
timestamping authority, or at minimum a server-only-secret HMAC) plus a
public verification endpoint a recipient (court clerk, immigration
office) could use to check authenticity.

### Adding a target jurisdiction
All selectable countries live in one file: `src/lib/jurisdictions.ts`.
Add one line with a `value` (lowercase, underscores), a plain-ASCII `label`,
and the country's IATA `airports` codes. The dropdown, the presence
calculator (which matches flights to a country by airport code), and the PDF
labels all pick it up automatically. For distance-based arrival times, also
add the airport's coordinates to `AIRPORTS` in `src/lib/flightDistance.ts`.
Never rename an existing `value`, because saved cases store it.

### Jurisdiction-specific legal templates
The current Affidavit and Mitigation Letter templates are structural MVP
placeholders, not reviewed legal language. Before any real filing, have
local counsel in each target jurisdiction review and adapt the templates
in `src/lib/pdf/affidavit.ts` and `src/lib/pdf/mitigationLetter.ts`.

---

## Tech stack

- **Frontend:** Next.js 16 (App Router), React 19, TailwindCSS v4
- **Auth:** Auth.js (NextAuth v5), bcryptjs for password hashing
- **Data:** file-based JSON store (see "Authentication & data storage")
- **UI:** hand-rolled shadcn/ui-style primitives (same conventions —
  drop in the real `shadcn` CLI components any time)
- **Backend:** Next.js API routes (Node runtime)
- **PDF generation:** pdf-lib
- **File upload:** react-dropzone
- **Icons:** lucide-react

---

## Scripts

```bash
npm run dev      # start dev server (Turbopack)
npm run build    # production build
npm run start    # run the production build
npm run lint     # ESLint
```
