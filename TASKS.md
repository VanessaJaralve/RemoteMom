# RemoteMom v2 — Revenue & Product Task List

> Living, lightweight checklist for turning **RemoteMom** into a revenue-generating app based on real validation responses (`Responses` tab: **56%** want Partner Sharing, **33%** want Multi-Child, **89%** have 2 kids, **56%** comfortable paying **$4.99/mo or $39/yr**).
>
> *Historical MVP & Launchpad records remain in [`docs/RemoteMom_Project_Checklist.md`](docs/RemoteMom_Project_Checklist.md).*

**Current Database Status:** Local on-device (`AsyncStorage` under `remotemom:appState:v1`, $0/mo). Cloud DB (Supabase or Firebase) is planned in Phase 3 for real two-phone Partner Sharing.

---

## Phase 1: Multi-Child + 1-Tap Voice Brain Dump (Local, $0 Cost)

- [ ] **Multi-Child State & Persistence** (`src/state/AppState.tsx`, `src/state/persistence.ts`)
  - [ ] Add `addChild`, `renameChild`, and safe `deleteChild` actions (preserving existing saved data)
  - [ ] Allow `addScheduleItem` / `updateScheduleItem` and `addMedicine` / `updateMedicine` to target any `childId`
- [ ] **Multi-Child UI** (`src/screens/KidScreen.tsx`, `src/screens/HealthScreen.tsx`, `src/screens/TodayScreen.tsx`)
  - [ ] Add child filter pills (`All kids`, per-child chips, `+ Add child`) and child selector in `KidScreen`
  - [ ] Dynamically populate `"Who this is for"` buttons in `HealthScreen` from `children`
  - [ ] Show child name tags on `TodayScreen` schedule cards when 2+ children exist
- [ ] **Partner-Tag Readiness** (`src/models/Task.ts`, `src/state/persistence.ts`)
  - [ ] Add backward-compatible optional `assignedTo?: string` field on tasks (e.g., `"For Mark"`)
- [ ] **1-Tap Voice Brain Dump** (`src/components/BrainDumpModal.tsx`, `src/utils/brainDumpParser.ts`, `api/brain-dump.js`)
  - [ ] Add prominent **"Brain Dump"** entry point on `TodayScreen`
  - [ ] Support voice capture / quick dictation input with editable preview cards routed to To-Dos, Groceries, Kid Schedule, and Medicine
  - [ ] Build offline smart parser fallback ($0 local testing) + optional Vercel Gemini endpoint (`api/brain-dump.js`)
  - [ ] Save all confirmed cards into `AppState` in one tap
- [ ] **Tests & QA**
  - [ ] Update existing single-child assertions and add unit/UI tests for Multi-Child & Voice Brain Dump
  - [ ] Verify full Jest suite passes (`npx jest`) and test on phone via Expo

---

## Phase 2: 15-Second Demo & Demand Push ($0 Cost)

- [ ] Record a 15-second screen demo: *speak a messy WFH mom ramble → auto-sorted into Today, Groceries, 2 Kids, and Partner task*
- [ ] Post the demo clip on Instagram Reels / TikTok / Facebook mom groups linking to your waitlist / beta signup
- [ ] Follow up with validation respondents who marked `yes` / `maybe` for interviews
- [ ] Confirm target launch price (**$4.99/mo** or **$39/yr** household plan)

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
