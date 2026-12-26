# RemoteMom v2 — Revenue & Product Task List

> Living, lightweight checklist for turning **RemoteMom** into a revenue-generating app based on real validation responses (`Responses` tab: **56%** want Partner Sharing, **33%** want Multi-Child, **89%** have 2 kids, **56%** comfortable paying **$4.99/mo or $39/yr**).
>
> *Historical MVP & Launchpad records remain in [`docs/RemoteMom_Project_Checklist.md`](docs/RemoteMom_Project_Checklist.md).*

**Current Database Status:** Local on-device (`AsyncStorage` under `remotemom:appState:v1`, $0/mo). Cloud DB (Supabase or Firebase) is planned in Phase 3 for real two-phone Partner Sharing.

---

## Phase 1: Multi-Child + 1-Tap Voice Brain Dump (Local, $0 Cost)

- [x] **Multi-Child State & Persistence** (`src/state/AppState.tsx`, `src/state/persistence.ts`)
  - [x] Add `addChild`, `renameChild`, and safe `deleteChild` actions (preserving existing saved data)
  - [x] Allow `addScheduleItem` / `updateScheduleItem` and `addMedicine` / `updateMedicine` to target any `childId`
- [x] **Multi-Child UI** (`src/screens/KidScreen.tsx`, `src/screens/HealthScreen.tsx`, `src/screens/TodayScreen.tsx`)
  - [x] Add child filter pills (`All kids`, per-child chips, `+ Add child`) and child selector in `KidScreen`
  - [x] Dynamically populate `"Who this is for"` buttons in `HealthScreen` from `children`
  - [x] Show child name tags on `TodayScreen` schedule cards when 2+ children exist
- [x] **Partner-Tag Readiness** (`src/models/Task.ts`, `src/state/persistence.ts`)
  - [x] Add backward-compatible optional `assignedTo?: string` field on tasks (e.g., `"For Mark"`)
- [x] **1-Tap Voice Brain Dump** (`src/components/BrainDumpModal.tsx`, `src/utils/brainDumpParser.ts`, `api/brain-dump.js`)
  - [x] Add prominent **"Brain Dump"** entry point on `TodayScreen`
  - [x] Support voice capture / quick dictation input with editable preview cards routed to To-Dos, Groceries, Kid Schedule, and Medicine
  - [x] Build offline smart parser fallback ($0 local testing) + optional Vercel Gemini endpoint (`api/brain-dump.js`)
  - [x] Save all confirmed cards into `AppState` in one tap
- [x] **Tests & QA**
  - [x] Update existing single-child assertions and add unit/UI tests for Multi-Child & Voice Brain Dump
  - [x] Verify full Jest suite passes (`npx jest`) — 37/37 suites, 459/459 tests passing
  - [x] Test on phone via Expo (`npx expo start --offline`) — confirmed Brain Dump & date/tag editing working on device

---

## Phase 2: 15-Second Demo & Demand Push ($0 Cost)

- [x] Produce demo Reel (`remotemom-brain-dump-reel` in ContentSkills Collage style featuring founder portrait, 1-Tap Brain Dump, 2 Kids, and Partner Sync preview)
- [x] Update live landing page (`landing/index.html`) to match 1-Tap Brain Dump, Multi-Child (2+ kids), and Founding Family ($29/yr) waitlist positioning
- [x] Export RemoteMom as a live mobile Web App / PWA at `/app/` (`landing/app/`) linked from the landing page ($0 hosting on Vercel)
- [x] Publish Founding Family ($29/yr) Payhip checkout (`https://payhip.com/b/1r48K`) with branded Welcome Guide PDF and wire into `landing/index.html`
- [x] Post the demo clip on Instagram Reels / TikTok / Facebook mom groups linking to `https://remote-mom.vercel.app/` (Brain Dump Reel live on IG `@vdjaralve` + `@theremotemomslaunchpad` & FB; 4-slide Brand Guide carousel live on IG & FB; 3 Brand Guide Stories scheduled for Dec 27 9 AM)
- [x] Follow up with validation & waitlist leads (7 personalized launch emails + 7 gentle follow-up check-in emails sent; warm tester replies coming in)
- [x] Confirm target launch price (**$4.99/mo** or **$39/yr** household plan, with **$29/yr** Founding Family pass live at `https://payhip.com/b/1r48K`)

---

## Phase 3: Cloud Database & Real Partner Sharing (RemoteMom Pro)

- [ ] Choose cloud backend (**Supabase Postgres** or **Firebase Auth + Firestore** — see [`docs/Firebase_Auth_Firestore_Plan.md`](docs/Firebase_Auth_Firestore_Plan.md))
- [ ] Add user authentication + automatic migration of existing local `AsyncStorage` data to cloud
- [ ] Build 2-partner household pairing (invite link/code) with real-time task, grocery, and schedule sync
- [ ] Add automated **"No-Nag" push notifications** (morning digest + due-time reminders via Expo Push)
- [ ] Add **Weekly Mental Load Balance** summary (tasks captured, assigned, and completed per partner)

---

## Phase 4: Subscriptions & App Store Launch

- [ ] Integrate **RevenueCat** for iOS/Android subscriptions ($4.99/mo & $39/yr household plan, 7-day free trial)
- [ ] Enroll in **Apple Developer Program** ($99/yr) and **Google Play Console** ($25 one-time)
- [ ] Apply for Apple & Google Small Business Programs (15% store fee instead of 30%)
- [ ] Publish v2 to App Store & Google Play with a Founding Family launch offer

---

## Progress Log

| Date | Update |
| --- | --- |
| 2026-12-11 | Cloned `RemoteMom`, verified 34/34 test suites (448 tests) pass, reviewed validation responses, and created `TASKS.md` roadmap. |
| 2026-12-11 | Implemented Phase 1 on `feat/multi-child-voice-brain-dump`: Multi-Child support, optional task partner tags (`assignedTo`), 1-Tap Voice Brain Dump UI + local parser + Gemini Interactions API route (`api/brain-dump.js`). Verified `tsc --noEmit` and 37/37 Jest suites (457 tests) pass. |
| 2026-12-12 | Phone-tested in Expo Go (`async-storage@2.2.0`), fixed month/full-date parsing, added `Coming up later` section, explicit tab destination labels, and inline tag + due-date editing on Brain Dump cards (37/37 suites, 459/459 tests passing). Phase 1 complete! |
| 2026-12-19 | Produced `remotemom-brain-dump-reel` in ContentSkills and updated `landing/index.html` + `landing/styles.css` with 1-Tap Brain Dump, Multi-Child (2+ kids), and Founding Family ($29/yr) waitlist positioning. |
| 2026-12-19 | Exported RemoteMom as a live mobile Web App / PWA (`landing/app/` with `manifest.json`, `icon.svg`, `build:web` script) and linked `Try RemoteMom Live (Free)` from `landing/index.html`. |
| 2026-12-19 | Published RemoteMom Founding Family ($29/yr) checkout on Payhip (`https://payhip.com/b/1r48K`) with branded 1-page Welcome Guide PDF, wired checkout button into `landing/index.html`, and updated launch captions/DM scripts. |
| 2026-12-19 | Redesigned `landing/index.html` with a warm cream & organic sage editorial design (`landing/editorial.css`), real app screen strip, founder story section, 4-step How It Works, and a centered single-card `#pricing` Founding Family offer. |
| 2026-12-19 | Aligned `landing/index.html` and `landing/editorial.css` to the official RemoteMoms Launchpad Brand Guide v1.0 (Warm Cream `#F6EBDD`, Forest Green `#173D32`, Soft Sage `#A9C0A8`, decorative Terracotta `#D56F51`, Charcoal `#17221D`, Deep Rust `#6E342A`; local `Allura`, `Josefin Sans`, and `Source Sans 3` fonts; clean script wordmark; inclusive Brand Guide voice; desktop `1280px` and mobile `360px` QA verified). |
| 2026-12-19 | Aligned the shared React Native mobile app and Expo Web PWA (`/app/`) to the official RemoteMoms Launchpad Brand Guide v1.0 (`src/constants/colors.ts`, `App.tsx`, `app.json`, `scripts/build-web-app.js`, all 6 screens, and `BrainDumpModal`; rebuilt `landing/app/` with local `Allura`, `Josefin Sans`, and `Source Sans 3` fonts, Forest Green/Warm Cream `RM` PWA icon, and verified all 6 tabs + `360px` mobile view + 459 Jest tests). |
| 2026-12-19 | Refreshed `landing/remotemom-dashboard-mockup.png` and all 4 `landing/screens/*.png` thumbnails from the live Brand Guide v1.0 app (plus `?tab=` web deep-linking in `App.tsx`) and added `marketing/brand-guide-followup-launch-kit.md` with ready-to-post Brand Guide carousel, Story poll, bio/pinned comment, and 48-hour follow-up copy. |
| 2026-12-20 | Replaced the Our Story founder photo (`landing/screens/founder-vanessa.jpg`) with Vanessa's new portrait and added `HANDOFF.md` so work can continue in a new Gemini or Claude conversation. |
| 2026-12-26 | Closed out **Phase 2**: refreshed Payhip (`1r48K`) cover + Brand Guide Welcome PDF (`349KB`), generated 7 Brand Guide social PNGs (`marketing/social-assets/`), published 4-slide Brand Guide carousel live on Instagram (`@vdjaralve` + `@theremotemomslaunchpad`) and Facebook (`Vanessa Dayanan Jaralve`), scheduled 3 Brand Guide Stories for Dec 27 9 AM on Launchpad FB/IG (+ Drive folder & Calendar reminder for personal IG/FB), sent 7 follow-up emails (first warm reply received!), and saved `docs/RemoteMom-Product-Roadmap-2026.pdf` to Google Drive. |
