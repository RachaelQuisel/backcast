# backcast

Pick what you want your body to be capable of in old age. The app backcasts from that target through a compound decline curve and tells you what you need to be able to do **right now** to stay on track.

Built on [Peter Attia's Centenarian Decathlon](https://peterattiamd.com/training-for-the-centenarian-decathlon/) framework with Annie Duke's backcasting model. See `src/app/about.tsx` for the in-app explanation and `age-related-decline-research.md` for the research notes behind the math.

---

## Quick start

```bash
npm install
cp .env.example .env   # then fill in EXPO_PUBLIC_SUPABASE_URL + ANON_KEY
npx expo start         # press `w` for web, `i` for iOS sim, `a` for Android, or scan the QR
```

The app expects a Supabase project with the schema in `supabase-schema.sql` already applied (Supabase Dashboard → SQL editor → paste + run).

## Environment

| Variable | Purpose | Required |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL | yes |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (RLS-enforced) | yes |

Both are baked into the public bundle — anon key is designed to be public, but **RLS policies must be enabled** (they are, in `supabase-schema.sql`).

## Deploy

Auto-deploys to Vercel on every push to `main`:

```
GitHub: RachaelQuisel/backcast (private)
Vercel: xray-team-url/backcast
Build:  npx expo export -p web → dist/
```

Both env vars must be set in the Vercel project (Production scope) for the build to succeed — verify with `npx vercel env ls`.

## Tech stack

- **Expo SDK 55** + **expo-router 5** (file-based routing under `src/app/`)
- **Supabase** (anonymous auth + Postgres with RLS)
- **Zustand** for client state (`src/store/user-store.ts`)
- **TypeScript**, no `any`
- **expo-secure-store** on native, `localStorage` on web (see `src/lib/supabase.ts` for the storage adapter)

## Project layout

```
src/
  app/                 # expo-router routes
    _layout.tsx        # root layout + ErrorBoundary registration
    index.tsx          # auth gate → onboarding or dashboard
    onboarding.tsx     # 6-step intake (age, sex, weight, activity, target age)
    goals.tsx          # exercise selection
    dashboard.tsx      # main view: targets + decade roadmap
    log.tsx            # log a single workout entry
    about.tsx          # math + research + caveats
  components/
    error-boundary.tsx # wired via _layout export
  constants/
    exercises.ts       # Exercise list + backcast()/targetAtAge() math
  lib/
    supabase.ts        # client + cross-platform storage adapter
    auth.ts            # ensureSession (anonymous sign-in)
  store/
    user-store.ts      # Zustand store with optimistic Supabase sync
supabase-schema.sql    # tables, RLS policies, triggers, migrations
vercel.json            # build config for auto-deploy
```

## Math model

The full model and its sources live in `src/constants/exercises.ts` and `src/constants/vo2-norms.ts`.

**Goals.** Each exercise's goal is a value you commit to at your chosen goal age (70 to 100). You can override it per exercise; a custom goal is stamped with the goal age (and, for strength, the activity level) it was set under, and the dashboard flags it if those change.

**Strength exercises** backcast along a decline curve that speeds up with age, from per-decade loss rates for adults who don't train:

| Age | Strength loss per decade |
|---|---|
| Under 30 | 0% |
| 30–49 | 7.5% |
| 50–69 | 13.5% |
| 70+ | 30% |

Choosing "active" evaluates the same curve 15 years younger, the documented effect of strength training 2 to 3 times a week. Today's target is the goal divided by the strength you'd keep between now and your goal age (`backcast()`).

**VO2 max** doesn't use that curve. It keeps your percentile instead, using the FRIEND Registry's VO2 max percentiles by age and sex (Kaminsky et al. 2015):
- The default goal is the 75th percentile for your age and sex at your goal age.
- Today's target is the same percentile for your age and sex today.
- Values are interpolated between decades and limited to the 5th–95th percentile, so no target exceeds what people actually reach. A custom goal outside that range is capped, and the dashboard says so.
- The data covers ages 20 to 79. Younger and older ages use the nearest decade.
- Activity level doesn't affect VO2 max targets.

## Useful commands

```bash
npx expo start --web         # dev server (web)
npx expo export -p web       # build to dist/ (what Vercel runs)
npx tsc --noEmit             # type-check
npx vercel ls backcast       # list recent deployments
npx vercel inspect <url> --logs   # build logs for a specific deploy
```

## Privacy

Anonymous auth — no email, no PII. Each user gets a UUID tied to their device storage. Wiping app data only loses the device's key; the profile and logs stay on the server. To actually remove them, users tap **About → Delete my data**, which calls the `delete_my_account()` database function (section 5 of `supabase-schema.sql`). Run that section in the Supabase SQL editor before shipping a build with the button, or deletion will show an error. The public policy lives at `/privacy` (`src/app/privacy.tsx`); the contact email, effective date and minimum age are in `src/constants/legal.ts`.

The anonymous approach is by design for the MVP and intentionally limits long-term portability — see the `Outstanding` section of `session_handoff.md` for the upgrade-path discussion.
