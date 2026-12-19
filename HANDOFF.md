# RemoteMom — Project Handoff

*Last updated: 2026-12-20. Paste this file into a new Gemini/Claude conversation to continue where we left off.*

## 1. What RemoteMom Is
- **RemoteMom** is a local-first daily planning app for remote working moms (React Native + Expo). Promise: *"Manage the day without carrying it all in your head."*
- **RemoteMoms Launchpad** (`/launchpad/`) is the **separate** educational career/work-life resource. Keep the two distinct (Brand Guide p. 3 & 11).
- Owner: Vanessa (`VanessaJaralve`). Budget: **\$0 upfront** — stay on free tiers until revenue.

## 2. Key Links
| Item | URL / Path |
|---|---|
| GitHub repo | https://github.com/VanessaJaralve/RemoteMom |
| Local repo | `/Users/vanessad.jaralve/Documents/Mobile App/RemoteMom` |
| Live landing page | https://remote-mom.vercel.app/ |
| Live web app (PWA) | https://remote-mom.vercel.app/app/ (tab deep links: `/app/?tab=Kid`, `Grocery`, `To-Dos`, `Health`, `More`) |
| Launchpad | https://remote-mom.vercel.app/launchpad/ |
| Payhip checkout (Founding Family \$29/yr) | https://payhip.com/b/1r48K |
| Vercel project | `prj_PoEQk2NJENydrrdFakf3m2M8AweA` (team `team_qXEUZNsVysgOqoZsog3GV6Ht`) — auto-deploys on merge to `main` |
| Validation Google Sheet | `1-uWXiAuLlIsGZ5TZ6_SVR11Vwt7CNPbvOMbcmCNAr1s` |
| Brand Guide | RemoteMoms Launchpad Brand Guide v1.0 (PDF, 24 Oct 2026) |
| Task log | `TASKS.md` (add a row to the Progress Log for every change) |
| Launch copy kit | `marketing/brand-guide-followup-launch-kit.md` |

## 3. Brand Guide v1.0 Rules (apply everywhere)
- **Colors:** Warm Cream `#F6EBDD` (canvas ~60%), Forest Green `#173D32` (wordmark/headings/CTAs ~25%), Soft Sage `#A9C0A8` (panels/pills ~10%), Terracotta `#D56F51` (**decoration only, never text** ~5%), Charcoal `#17221D` (body), Deep Rust `#6E342A` (warm readable emphasis/eyebrows).
- **Fonts:** Allura (wordmark + short sentence-case hooks only; no tracking, shadows, all-caps), Josefin Sans (Light 300 for supporting copy; 400/600 for nav, labels, buttons, headings), Source Sans 3 (body, forms). Font files: `landing/launchpad/assets/`.
- **Wordmark:** `RemoteMom` in Allura + `DAILY APP` tracked Josefin label. No boxed "R", no hearts/rockets/baby icons.
- **Voice:** warm, grounded, capable, clear. Address reader as "you"; "I" only for founder statements. No hustle/guilt/urgency. Don't assume a partner — say "partner or caregiver".
- **Accessibility:** ≥4.5:1 text contrast; descriptive alt text; check at desktop **and 360px** width.

## 4. Where Things Live in Code
- **Landing page:** `landing/index.html` + `landing/editorial.css` (do NOT edit `landing/styles.css` — shared by `/beta/`, `/beta-feedback/`, `/black-friday/`; do NOT edit `landing/waitlist.js`).
- **App theme tokens:** `src/constants/colors.ts` (`BRAND_COLORS`, `LIFE_AREA_COLORS`, `SURFACE_COLORS`, `BRAND_FONTS`).
- **App screens:** `src/screens/*.tsx`, `src/components/BrainDumpModal.tsx`, shell in `App.tsx`.
- **Web app build:** `npm run build:web` → regenerates `landing/app/` (commit the output, including the new `_expo/static/js/web/AppEntry-*.js`).
- **Landing images:** `landing/remotemom-dashboard-mockup.png` (hero phone), `landing/screens/*.png` (4 app thumbnails), `landing/screens/founder-vanessa.jpg` (Our Story photo — use Vanessa's real photo only, never AI/stock).
- **Tests that guard exact landing strings:** `__tests__/LandingPage.test.ts`. Keep all required phrases intact (e.g. "A calm daily command center for remote working moms.", "Founding Family: \$29/year", "Lock in Founding Family (\$29/yr)", payhip link, `/app/` link, form `name=` fields, privacy + medicine disclaimers).

## 5. Standard Workflow
1. `git checkout main && git pull` → `git checkout -b feat/<short-name>`
2. Make changes.
3. Verify: `npx tsc --noEmit && npx jest --runInBand` (expect **37 suites / 459 tests** passing). If app code changed: `npm run build:web`.
4. Preview locally: `python3 -m http.server 4175 --directory landing` → check desktop 1280px and mobile 360px.
5. Update `TASKS.md`, commit, push. Git author isn't configured globally — commit with:
   `git -c user.name="$(git log -1 --format='%an')" -c user.email="$(git log -1 --format='%ae')" commit -m "..."`
6. Open PR → wait for 3 checks (`App checks`, `Vercel`, `Vercel Preview Comments`) → merge → confirm Vercel production deploy is READY → verify live.

## 6. Completed So Far (latest first)
- **Founder photo update** (branch `feat/update-founder-photo`): new photo copied to `landing/screens/founder-vanessa.jpg`. *If not yet merged, finish step 5–6 above.*
- **PR #63** — Refreshed hero mockup + 4 app thumbnails from the live Brand Guide app; `?tab=` deep links; launch kit markdown.
- **PR #62** — Mobile app + web PWA aligned to Brand Guide v1.0 (colors, fonts, wordmark, RM PWA icon).
- **PR #61** — Landing page aligned to Brand Guide v1.0.
- **PR #57–#60** — Live Expo Web PWA at `/app/`, Payhip checkout wired in, editorial landing redesign (nanascareteam.com/#pricing-style centered pricing card).
- Marketing: 7 personalized launch emails sent; 27s Brain Dump Reel posted on Instagram (`@vdjaralve`, collab `@theremotemomslaunchpad`) and Facebook.

## 7. Recommended Next Steps
1. **Update Payhip cover image** at https://payhip.com/b/1r48K with the new `landing/remotemom-dashboard-mockup.png` (still shows old Navy/Teal design).
2. **Create carousel + Story graphics** (4 slides at 1080×1350, 3 Stories at 1080×1920) from `marketing/brand-guide-followup-launch-kit.md`.
3. **Post & pin:** carousel + pinned comment on IG/FB. Always confirm the correct account (`@vdjaralve` / `@theremotemomslaunchpad`, not `@watchwhyitworked`) before publishing.
4. **Follow up** with the 7 launch-email leads and Reel commenters using the 48-hour templates.
5. **Revenue gate:** build Phase 3 (2-phone Partner/Caregiver Sync + cloud backup, e.g. Supabase free tier) and pay App Store fees only after 3–5 Founding Family sales.

## 8. Known Gotchas
- Instagram web player defaults to muted — the Reel does have audio.
- Gmail CLI can hit burst rate limits; sending via browser works.
- Untracked `.pnpm` icon assets in `landing/app/assets/` are expected (ignored; the app doesn't request them).
- Brain Dump sheet renders inline (not as an overlay) on web — minor UX polish candidate.
